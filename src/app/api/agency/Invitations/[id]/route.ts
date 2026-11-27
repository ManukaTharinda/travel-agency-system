
import {
  connection,
  NextRequest,
  NextResponse,
} from "next/server";

import { prisma } from "@/lib/prisma";
import { getAgencyAccess } from "@/lib/agency-access";

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

// DELETE: Revoke a pending agency invitation
export async function DELETE(
  request: NextRequest,
  context: RouteContext
) {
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

    const { membership } = access;

    if (!["OWNER", "ADMIN"].includes(membership.role)) {
      return NextResponse.json(
        {
          error: "You do not have permission to revoke invitations.",
        },
        { status: 403 }
      );
    }

    const { id } = await context.params;

    if (!id || typeof id !== "string") {
      return NextResponse.json(
        { error: "A valid invitation ID is required." },
        { status: 400 }
      );
    }

    const invitation = await prisma.agencyInvitation.findFirst({
      where: {
        id,
        agencyId: membership.agencyId,
      },
      select: {
        id: true,
        role: true,
        status: true,
        expiresAt: true,
      },
    });

    if (!invitation) {
      return NextResponse.json(
        { error: "Invitation not found." },
        { status: 404 }
      );
    }

    if (invitation.status !== "PENDING") {
      return NextResponse.json(
        {
          error: "Only pending invitations can be revoked.",
        },
        { status: 400 }
      );
    }

    if (invitation.expiresAt <= new Date()) {
      return NextResponse.json(
        {
          error: "This invitation has already expired.",
        },
        { status: 400 }
      );
    }

    const updated = await prisma.agencyInvitation.updateMany({
      where: {
        id: invitation.id,
        agencyId: membership.agencyId,
        status: "PENDING",
        expiresAt: {
          gt: new Date(),
        },
      },
      data: {
        status: "REVOKED",
        revokedAt: new Date(),
      },
    });

    if (updated.count === 0) {
      return NextResponse.json(
        {
          error: "The invitation could not be revoked. It may have already been used or revoked.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json({
      message: "Invitation revoked successfully.",
    });
  } catch (error) {
    console.error("Revoke agency invitation error:", error);

    return NextResponse.json(
      { error: "Unable to revoke the invitation." },
      { status: 500 }
    );
  }
}
