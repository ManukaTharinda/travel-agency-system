
import {
  connection,
  NextRequest,
  NextResponse,
} from "next/server";

import { randomBytes, createHash } from "crypto";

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
    const access = await getAgencyAccess({
      headers: request.headers,
    });

    if (!access.ok) {
      return NextResponse.json(
        { error: access.error },
        { status: access.status }
      );
    }

    const { membership, session } = access;

    if (!["OWNER", "ADMIN"].includes(membership.role)) {
      return NextResponse.json(
        {
          error: "You do not have permission to invite team members.",
        },
        { status: 403 }
      );
    }

    let body: Record<string, unknown>;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Invalid invitation data." },
        { status: 400 }
      );
    }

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
          error: "Only ADMIN and STAFF roles can be assigned through invitations.",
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

    // Prevent inviting an existing agency member.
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

    const now = new Date();

    // Prevent duplicate active invitations.
    const existingInvitation =
      await prisma.agencyInvitation.findFirst({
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
      return NextResponse.json(
        {
          error: "An active invitation already exists for this email address.",
        },
        { status: 409 }
      );
    }

    // Generate a secure, unpredictable invitation token.
    const token = randomBytes(32).toString("hex");
    const tokenHash = hashToken(token);

    const expiresAt = new Date(
      now.getTime() +
        INVITATION_EXPIRY_DAYS * 24 * 60 * 60 * 1000
    );

    const invitation = await prisma.agencyInvitation.create({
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

    const invitationUrl = new URL(
      "/invite/accept",
      request.nextUrl.origin
    );

    invitationUrl.searchParams.set("token", token);

    try {
      await sendAgencyInvitationEmail({
        to: email,
        url: invitationUrl.toString(),
        agencyName: membership.agency.name,
        inviterName: session.user.name || "Agency Administrator",
        role: requestedRole as "ADMIN" | "STAFF",
      });
    } catch (emailError) {
      console.error("Send agency invitation email error:", emailError);

      // Revoke the invitation if the email could not be sent.
      await prisma.agencyInvitation.update({
        where: {
          id: invitation.id,
        },
        data: {
          status: "REVOKED",
          revokedAt: new Date(),
        },
      });

      return NextResponse.json(
        {
          error: "The invitation was created but the email could not be sent. Please try again.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json(
      {
        message: "Agency invitation sent successfully.",
        invitation,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create agency invitation error:", error);

    return NextResponse.json(
      { error: "Unable to create agency invitation." },
      { status: 500 }
    );
  }
}
