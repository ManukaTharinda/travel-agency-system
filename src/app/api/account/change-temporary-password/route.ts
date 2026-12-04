
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    // 1. Authenticate the current user.
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized. Please log in." },
        { status: 401 }
      );
    }

    // 2. Check whether a password change is required.
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        mustChangePassword: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "User account not found." },
        { status: 404 }
      );
    }

    if (!user.mustChangePassword) {
      return NextResponse.json(
        { error: "A temporary password change is not required." },
        { status: 409 }
      );
    }

    // 3. Read and validate the request body.
    let body: {
      currentPassword?: string;
      newPassword?: string;
    };

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 }
      );
    }

    const { currentPassword, newPassword } = body;

    if (
      typeof currentPassword !== "string" ||
      typeof newPassword !== "string"
    ) {
      return NextResponse.json(
        { error: "Current password and new password are required." },
        { status: 400 }
      );
    }

    if (newPassword.length < 8 || newPassword.length > 128) {
      return NextResponse.json(
        { error: "New password must contain between 8 and 128 characters." },
        { status: 400 }
      );
    }

    if (currentPassword === newPassword) {
      return NextResponse.json(
        { error: "Your new password must be different from the temporary password." },
        { status: 400 }
      );
    }

    // 4. Change the password through Better Auth.
    await auth.api.changePassword({
      headers: request.headers,
      body: {
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      },
    });

    // 5. Remove the temporary-password requirement.
    await prisma.user.update({
      where: { id: user.id },
      data: {
        mustChangePassword: false,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Password changed successfully.",
    });
  } catch {
    // Do not expose internal authentication or database errors.
    return NextResponse.json(
      { error: "Unable to change password. Check your current password and try again." },
      { status: 400 }
    );
  }
}
