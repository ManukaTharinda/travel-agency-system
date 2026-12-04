
import { randomBytes } from "crypto";
import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAgencyAccess } from "@/lib/agency-access";

export async function POST(request: Request) {
  let createdUserId: string | null = null;

  try {
    // 1. Verify agency access and account-creation permissions.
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

    // 2. Validate the submitted data.
    const body = await request.json();

    const name =
      typeof body.name === "string" ? body.name.trim() : "";

    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    const role = body.role;

    if (!name || name.length > 100) {
      return NextResponse.json(
        { error: "Please provide a valid full name." },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email) || email.length > 254) {
      return NextResponse.json(
        { error: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    if (role !== "ADMIN" && role !== "STAFF") {
      return NextResponse.json(
        { error: "Invalid agency role." },
        { status: 400 }
      );
    }

    // 3. ADMIN users can create STAFF accounts only.
    if (access.membership.role === "ADMIN" && role !== "STAFF") {
      return NextResponse.json(
        { error: "Administrators can only create staff accounts." },
        { status: 403 }
      );
    }

    // 4. Prevent duplicate user accounts.
    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      return NextResponse.json(
        {
          error:
            "An account with this email already exists. Use Add Existing User instead.",
        },
        { status: 409 }
      );
    }

    // 5. Generate a temporary password.
    const temporaryPassword = randomBytes(24).toString("base64url");

    // 6. Create the account using Better Auth.
    const result = await auth.api.signUpEmail({
      body: {
        name,
        email,
        password: temporaryPassword,
      },
    });

    if (!result?.user?.id) {
      throw new Error("Better Auth did not return a valid user account.");
    }

    createdUserId = result.user.id;

    // 7. Set the temporary-password requirement and create
    //    the agency membership together.
    await prisma.$transaction([
      prisma.user.update({
        where: { id: createdUserId },
        data: { mustChangePassword: true },
      }),

      prisma.agencyMember.create({
        data: {
          agencyId: access.membership.agencyId,
          userId: createdUserId,
          role,
        },
      }),
    ]);

    // 8. Return the temporary password once to the creator.
    return NextResponse.json(
      {
        success: true,
        message: "Team member account created successfully.",
        user: {
          id: createdUserId,
          name,
          email,
          role,
        },
        temporaryPassword,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create team member account error:", error);

    // Remove the newly created account if membership setup failed.
    if (createdUserId) {
      try {
        await prisma.user.delete({
          where: { id: createdUserId },
        });
      } catch (cleanupError) {
        console.error(
          "Failed to clean up newly created account:",
          cleanupError
        );
      }
    }

    return NextResponse.json(
      {
        error:
          "Unable to create the account. Please check the details and try again.",
      },
      { status: 500 }
    );
  }
}
