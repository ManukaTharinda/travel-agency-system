import {
  connection,
  NextRequest,
  NextResponse,
} from "next/server";

import { prisma } from "@/lib/prisma";
import { getAgencyAccess } from "@/lib/agency-access";

// Safely parse JSON request bodies
async function parseRequestBody(request: Request) {
  try {
    const body: unknown = await request.json();

    if (
      !body ||
      typeof body !== "object" ||
      body === null ||
      Array.isArray(body)
    ) {
      return {
        error: "Invalid request body.",
      };
    }

    return {
      body: body as Record<string, unknown>,
    };
  } catch {
    return {
      error: "Invalid JSON request body.",
    };
  }
}

// GET: Retrieve agency team members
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

    const { membership } = access;

    const members = await prisma.agencyMember.findMany({
      where: {
        agencyId: membership.agencyId,
      },
      select: {
        id: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            isActive: true,
          },
        },
      },
      orderBy: [
        { role: "asc" },
        { createdAt: "asc" },
      ],
    });

    return NextResponse.json({
      agency: membership.agency,
      currentUserRole: membership.role,
      members,
      total: members.length,
    });
  } catch (error) {
    console.error("Get agency members error:", error);

    return NextResponse.json(
      { error: "Unable to retrieve agency team members." },
      { status: 500 }
    );
  }
}

// POST: Add an existing registered user to the agency
export async function POST(request: NextRequest) {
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

    const { membership, session } = access;

    const parsed = await parseRequestBody(request);

    if ("error" in parsed) {
      return NextResponse.json(
        { error: parsed.error },
        { status: 400 }
      );
    }

    const body = parsed.body;

    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    const requestedRole =
      typeof body.role === "string"
        ? body.role.trim().toUpperCase()
        : "STAFF";

    if (
      !email ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return NextResponse.json(
        { error: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    if (!["ADMIN", "STAFF"].includes(requestedRole)) {
      return NextResponse.json(
        { error: "Only ADMIN and STAFF roles can be assigned." },
        { status: 400 }
      );
    }

    // ADMIN members can only add STAFF members.
    if (
      membership.role === "ADMIN" &&
      requestedRole !== "STAFF"
    ) {
      return NextResponse.json(
        { error: "Administrators can only add STAFF members." },
        { status: 403 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        {
          error:
            "No registered account found with this email. The user must register first.",
        },
        { status: 404 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: "This user account is inactive." },
        { status: 400 }
      );
    }

    if (user.id === session.user.id) {
      return NextResponse.json(
        { error: "You are already a member of this agency." },
        { status: 400 }
      );
    }

    const existingMembership =
      await prisma.agencyMember.findUnique({
        where: {
          agencyId_userId: {
            agencyId: membership.agencyId,
            userId: user.id,
          },
        },
      });

    if (existingMembership) {
      return NextResponse.json(
        { error: "This user is already a member of your agency." },
        { status: 409 }
      );
    }

    const newMember = await prisma.agencyMember.create({
      data: {
        agencyId: membership.agencyId,
        userId: user.id,
        role: requestedRole as "ADMIN" | "STAFF",
      },
      select: {
        id: true,
        role: true,
        createdAt: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            isActive: true,
          },
        },
      },
    });

    return NextResponse.json(
      {
        message: "Team member added successfully.",
        member: newMember,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Add agency member error:", error);

    return NextResponse.json(
      { error: "Unable to add team member." },
      { status: 500 }
    );
  }
}

// PATCH: Update an agency member's role
export async function PATCH(request: NextRequest) {
  await connection();

  try {
    const access = await getAgencyAccess({
      headers: request.headers,
      allowedRoles: ["OWNER"],
    });

    if (!access.ok) {
      return NextResponse.json(
        { error: access.error },
        { status: access.status }
      );
    }

    const { membership } = access;

    const parsed = await parseRequestBody(request);

    if ("error" in parsed) {
      return NextResponse.json(
        { error: parsed.error },
        { status: 400 }
      );
    }

    const body = parsed.body;

    const memberId =
      typeof body.memberId === "string"
        ? body.memberId.trim()
        : "";

    const newRole =
      typeof body.role === "string"
        ? body.role.trim().toUpperCase()
        : "";

    if (!memberId) {
      return NextResponse.json(
        { error: "Member ID is required." },
        { status: 400 }
      );
    }

    if (!["ADMIN", "STAFF"].includes(newRole)) {
      return NextResponse.json(
        { error: "Role must be ADMIN or STAFF." },
        { status: 400 }
      );
    }

    const targetMember = await prisma.agencyMember.findFirst({
      where: {
        id: memberId,
        agencyId: membership.agencyId,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!targetMember) {
      return NextResponse.json(
        { error: "Team member not found in your agency." },
        { status: 404 }
      );
    }

    if (targetMember.role === "OWNER") {
      return NextResponse.json(
        { error: "The OWNER role cannot be changed." },
        { status: 403 }
      );
    }

    const updatedMember = await prisma.agencyMember.update({
      where: {
        id: targetMember.id,
      },
      data: {
        role: newRole as "ADMIN" | "STAFF",
      },
      select: {
        id: true,
        role: true,
        updatedAt: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return NextResponse.json({
      message: "Team member role updated successfully.",
      member: updatedMember,
    });
  } catch (error) {
    console.error("Update team member role error:", error);

    return NextResponse.json(
      { error: "Unable to update team member role." },
      { status: 500 }
    );
  }
}

// DELETE: Remove a member from the agency
export async function DELETE(request: NextRequest) {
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

    const { membership, session } = access;

    const parsed = await parseRequestBody(request);

    if ("error" in parsed) {
      return NextResponse.json(
        { error: parsed.error },
        { status: 400 }
      );
    }

    const body = parsed.body;

    const memberId =
      typeof body.memberId === "string"
        ? body.memberId.trim()
        : "";

    if (!memberId) {
      return NextResponse.json(
        { error: "Member ID is required." },
        { status: 400 }
      );
    }

    const targetMember = await prisma.agencyMember.findFirst({
      where: {
        id: memberId,
        agencyId: membership.agencyId,
      },
      select: {
        id: true,
        userId: true,
        role: true,
      },
    });

    if (!targetMember) {
      return NextResponse.json(
        { error: "Team member not found in your agency." },
        { status: 404 }
      );
    }

    if (targetMember.userId === session.user.id) {
      return NextResponse.json(
        { error: "You cannot remove yourself from the agency." },
        { status: 403 }
      );
    }

    if (targetMember.role === "OWNER") {
      return NextResponse.json(
        { error: "The agency OWNER cannot be removed." },
        { status: 403 }
      );
    }

    // ADMIN members can only remove STAFF members.
    if (
      membership.role === "ADMIN" &&
      targetMember.role !== "STAFF"
    ) {
      return NextResponse.json(
        { error: "Administrators can only remove STAFF members." },
        { status: 403 }
      );
    }

    const deletionResult = await prisma.agencyMember.deleteMany({
      where: {
        id: targetMember.id,
        agencyId: membership.agencyId,
        userId: {
          not: session.user.id,
        },
        role:
          membership.role === "ADMIN"
            ? "STAFF"
            : {
                in: ["ADMIN", "STAFF"],
              },
      },
    });

    if (deletionResult.count !== 1) {
      return NextResponse.json(
        {
          error:
            "This member could not be removed. Their role or membership may have changed. Please refresh and try again.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json({
      message: "Team member removed successfully.",
    });
  } catch (error) {
    console.error("Remove agency member error:", error);

    return NextResponse.json(
      { error: "Unable to remove team member." },
      { status: 500 }
    );
  }
}
