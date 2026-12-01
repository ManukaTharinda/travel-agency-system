
import {
  connection,
  NextRequest,
  NextResponse,
} from "next/server";

import { createHash } from "node:crypto";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const ACTIVE_AGENCY_COOKIE = "active-agency-id";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

// POST: Accept an agency invitation
export async function POST(request: NextRequest) {
  await connection();

  try {
    // 1. Authenticate the recipient
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session?.user?.id) {
      return NextResponse.json(
        {
          error: "Please log in before accepting this invitation.",
        },
        { status: 401 }
      );
    }

    if (!session.user.emailVerified) {
      return NextResponse.json(
        {
          error: "Please verify your email address before accepting this invitation.",
        },
        { status: 403 }
      );
    }

    // 2. Read and validate the invitation token
    let body: Record<string, unknown>;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 }
      );
    }

    const token =
      typeof body.token === "string"
        ? body.token.trim()
        : "";

    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return NextResponse.json(
        { error: "Invalid invitation token." },
        { status: 400 }
      );
    }

    const tokenHash = hashToken(token);
    const now = new Date();

    // 3. Find the invitation
    const invitation = await prisma.agencyInvitation.findUnique({
      where: {
        tokenHash,
      },
      select: {
        id: true,
        agencyId: true,
        email: true,
        role: true,
        status: true,
        expiresAt: true,
        agency: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
      },
    });

    if (!invitation) {
      return NextResponse.json(
        { error: "Invitation not found or invalid." },
        { status: 404 }
      );
    }

    if (invitation.status === "REVOKED") {
      return NextResponse.json(
        { error: "This invitation has been revoked." },
        { status: 410 }
      );
    }

    if (invitation.status === "ACCEPTED") {
      return NextResponse.json(
        { error: "This invitation has already been accepted." },
        { status: 409 }
      );
    }

    if (invitation.expiresAt <= now) {
      return NextResponse.json(
        { error: "This invitation has expired." },
        { status: 410 }
      );
    }

    if (invitation.agency.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "This agency is currently inactive." },
        { status: 403 }
      );
    }

    // 4. Verify the signed-in account matches the invited email
    const accountEmail = session.user.email.trim().toLowerCase();
    const invitedEmail = invitation.email.trim().toLowerCase();

    if (accountEmail !== invitedEmail) {
      return NextResponse.json(
        {
          error: `This invitation was sent to ${invitation.email}. Please log in using that email address.`,
        },
        { status: 403 }
      );
    }

    // 5. Confirm the account is active
    const user = await prisma.user.findUnique({
      where: {
        id: session.user.id,
      },
      select: {
        id: true,
        email: true,
        emailVerified: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive || !user.emailVerified) {
      return NextResponse.json(
        {
          error: "Your account must be active and email-verified to join this agency.",
        },
        { status: 403 }
      );
    }

    if (user.email.trim().toLowerCase() !== invitedEmail) {
      return NextResponse.json(
        { error: "Your account email does not match the invitation." },
        { status: 403 }
      );
    }

    // 6. Accept atomically to prevent token reuse.
    const result = await prisma.$transaction(async (tx) => {
      const existingMembership = await tx.agencyMember.findUnique({
        where: {
          agencyId_userId: {
            agencyId: invitation.agencyId,
            userId: user.id,
          },
        },
      });

      if (existingMembership) {
        throw new Error("ALREADY_MEMBER");
      }

      const acceptedAt = new Date();

      const claimedInvitation = await tx.agencyInvitation.updateMany({
        where: {
          id: invitation.id,
          tokenHash,
          status: "PENDING",
          expiresAt: {
            gt: acceptedAt,
          },
          agency: {
            status: "ACTIVE",
          },
        },
        data: {
          status: "ACCEPTED",
          acceptedAt,
        },
      });

      if (claimedInvitation.count !== 1) {
        throw new Error("INVITATION_UNAVAILABLE");
      }

      const membership = await tx.agencyMember.create({
        data: {
          agencyId: invitation.agencyId,
          userId: user.id,
          role: invitation.role,
        },
        select: {
          id: true,
          agencyId: true,
          role: true,
          createdAt: true,
        },
      });

      return membership;
    });

    // 7. Return success and select the newly joined agency.
    const response = NextResponse.json(
      {
        message: `You have successfully joined ${invitation.agency.name}.`,
        membership: result,
        agency: invitation.agency,
        activeAgencyId: invitation.agencyId,
      },
      { status: 200 }
    );

    response.cookies.set(
      ACTIVE_AGENCY_COOKIE,
      invitation.agencyId,
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: COOKIE_MAX_AGE,
      }
    );

    return response;
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "ALREADY_MEMBER") {
        return NextResponse.json(
          { error: "You are already a member of this agency." },
          { status: 409 }
        );
      }

      if (error.message === "INVITATION_UNAVAILABLE") {
        return NextResponse.json(
          {
            error: "This invitation is no longer available. It may have expired or already been used.",
          },
          { status: 409 }
        );
      }
    }

    console.error("Accept agency invitation error:", error);

    return NextResponse.json(
      { error: "Unable to accept this agency invitation." },
      { status: 500 }
    );
  }
}
