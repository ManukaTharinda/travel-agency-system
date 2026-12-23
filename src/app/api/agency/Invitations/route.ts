
import {
  connection,
  NextRequest,
  NextResponse,
} from "next/server";

import { randomBytes, createHash } from "node:crypto";

import { prisma } from "@/lib/prisma";
import { getAgencyAccess } from "@/lib/agency-access";
import { sendAgencyInvitationEmail } from "@/lib/email";

const INVITATION_EXPIRY_DAYS = 7;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// GET: Retrieve agency invitations
export async function GET(request: NextRequest) {
  await connection();

  try {
    const access = await getAgencyAccess({
      headers: request.headers,
      allowedRoles: ["OWNER", "ADMIN"],
    });

    if (!access.ok) {
      return NextResponse.json(
        { error: access.error },
        { status: access.status }
      );
    }

    const invitations = await prisma.agencyInvitation.findMany({
      where: {
        agencyId: access.membership.agencyId,
      },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        expiresAt: true,
        acceptedAt: true,
        revokedAt: true,
        createdAt: true,
        invitedBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const now = new Date();

    const formattedInvitations = invitations.map((invitation) => ({
      ...invitation,
      status:
        invitation.status === "PENDING" &&
        invitation.expiresAt <= now
          ? "EXPIRED"
          : invitation.status,
    }));

    return NextResponse.json(
      {
        invitations: formattedInvitations,
        total: formattedInvitations.length,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Get agency invitations error:", error);

    return NextResponse.json(
      { error: "Unable to retrieve agency invitations." },
      { status: 500 }
    );
  }
}

// POST: Create and send an agency invitation
export async function POST(request: NextRequest) {
  await connection();

  try {
    // 1. Authenticate and authorize the requester
    const access = await getAgencyAccess({
      headers: request.headers,
      allowedRoles: ["OWNER", "ADMIN"],
    });

    if (!access.ok) {
      return NextResponse.json(
        { error: access.error },
        { status: access.status }
      );
    }

    const { membership, session } = access;

    // 2. Validate the trusted application URL
    const appBaseUrl = process.env.BETTER_AUTH_URL;

    if (!appBaseUrl) {
      console.error("BETTER_AUTH_URL is not configured.");

      return NextResponse.json(
        { error: "Invitation service is not configured." },
        { status: 500 }
      );
    }

    let invitationUrl: URL;

    try {
      invitationUrl = new URL("/invite/accept", appBaseUrl);

      if (
        invitationUrl.protocol !== "https:" &&
        invitationUrl.hostname !== "localhost"
      ) {
        throw new Error("BETTER_AUTH_URL must use HTTPS.");
      }
    } catch (error) {
      console.error("Invalid BETTER_AUTH_URL:", error);

      return NextResponse.json(
        { error: "Invitation service URL is invalid." },
        { status: 500 }
      );
    }

    // 3. Parse request body
    let body: Record<string, unknown>;

    try {
      const parsedBody: unknown = await request.json();

      if (
        !parsedBody ||
        typeof parsedBody !== "object" ||
        Array.isArray(parsedBody)
      ) {
        return NextResponse.json(
          { error: "Invalid invitation data." },
          { status: 400 }
        );
      }

      body = parsedBody as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    // 4. Validate email and requested role
    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    const requestedRole =
      typeof body.role === "string"
        ? body.role.trim().toUpperCase()
        : "STAFF";

    if (!isValidEmail(email) || email.length > 254) {
      return NextResponse.json(
        { error: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    if (!["ADMIN", "STAFF"].includes(requestedRole)) {
      return NextResponse.json(
        {
          error:
            "Only ADMIN and STAFF roles can be assigned through invitations.",
        },
        { status: 400 }
      );
    }

    if (
      membership.role === "ADMIN" &&
      requestedRole !== "STAFF"
    ) {
      return NextResponse.json(
        {
          error: "Administrators can only invite STAFF members.",
        },
        { status: 403 }
      );
    }

    if (email === session.user.email.trim().toLowerCase()) {
      return NextResponse.json(
        {
          error: "You cannot invite yourself to your own agency.",
        },
        { status: 400 }
      );
    }

    // 5. Prevent inviting an existing agency member
    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        isActive: true,
      },
    });

    if (existingUser) {
      if (!existingUser.isActive) {
        return NextResponse.json(
          { error: "This user account is inactive." },
          { status: 400 }
        );
      }

      const existingMembership =
        await prisma.agencyMember.findUnique({
          where: {
            agencyId_userId: {
              agencyId: membership.agencyId,
              userId: existingUser.id,
            },
          },
        });

      if (existingMembership) {
        return NextResponse.json(
          {
            error: "This user is already a member of your agency.",
          },
          { status: 409 }
        );
      }
    }

    // 6. Generate secure invitation token
    const token = randomBytes(32).toString("hex");
    const tokenHash = hashToken(token);

    const now = new Date();

    const expiresAt = new Date(
      now.getTime() +
        INVITATION_EXPIRY_DAYS * 24 * 60 * 60 * 1000
    );

    // 7. Create invitation using a Serializable transaction
    // This protects against simultaneous duplicate requests.
    const invitation = await prisma.$transaction(
      async (tx) => {
        const existingInvitation =
          await tx.agencyInvitation.findFirst({
            where: {
              agencyId: membership.agencyId,
              email,
              status: "PENDING",
              expiresAt: {
                gt: now,
              },
            },
            select: {
              id: true,
            },
          });

        if (existingInvitation) {
          throw new Error("DUPLICATE_INVITATION");
        }

        return tx.agencyInvitation.create({
          data: {
            agencyId: membership.agencyId,
            email,
            role: requestedRole as "ADMIN" | "STAFF",
            tokenHash,
            invitedById: session.user.id,
            expiresAt,
          },
          select: {
            id: true,
            email: true,
            role: true,
            expiresAt: true,
            createdAt: true,
          },
        });
      },
      {
        isolationLevel: "Serializable",
      }
    );

    // 8. Add token to the trusted invitation URL
    invitationUrl.searchParams.set("token", token);

    // 9. Send invitation email
    try {
      await sendAgencyInvitationEmail({
        to: email,
        url: invitationUrl.toString(),
        agencyName: membership.agency.name,
        inviterName: session.user.name || "Agency Administrator",
        role: requestedRole as "ADMIN" | "STAFF",
      });
    } catch (emailError) {
      console.error(
        "Send agency invitation email error:",
        emailError
      );

      // Revoke the invitation if email delivery fails.
      try {
        await prisma.agencyInvitation.updateMany({
          where: {
            id: invitation.id,
            status: "PENDING",
          },
          data: {
            status: "REVOKED",
            revokedAt: new Date(),
          },
        });
      } catch (revokeError) {
        console.error(
          "Failed to revoke invitation after email failure:",
          revokeError
        );
      }

      return NextResponse.json(
        {
          error:
            "The invitation could not be sent. Please check your email service and try again.",
        },
        { status: 502 }
      );
    }

    // 10. Return successful response
    return NextResponse.json(
      {
        message: "Agency invitation sent successfully.",
        invitation,
      },
      { status: 201 }
    );
  } catch (error) {
    // Duplicate invitation
    if (
      error instanceof Error &&
      error.message === "DUPLICATE_INVITATION"
    ) {
      return NextResponse.json(
        {
          error:
            "An active invitation already exists for this email address.",
        },
        { status: 409 }
      );
    }

    // Prisma transaction conflict
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2034"
    ) {
      return NextResponse.json(
        {
          error:
            "Another invitation request is being processed. Please try again.",
        },
        { status: 409 }
      );
    }

    console.error("Create agency invitation error:", error);

    return NextResponse.json(
      { error: "Unable to create agency invitation." },
      { status: 500 }
    );
  }
}
