
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const noStoreHeaders = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

export async function POST(request: Request) {
  try {
    // 1. Authenticate the current user.
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized. Please log in." },
        {
          status: 401,
          headers: noStoreHeaders,
        }
      );
    }

    // 2. Check whether a temporary password change is required.
    const user = await prisma.user.findUnique({
      where: {
        id: session.user.id,
      },
      select: {
        id: true,
        mustChangePassword: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "User account not found." },
        {
          status: 404,
          headers: noStoreHeaders,
        }
      );
    }

    if (!user.mustChangePassword) {
      return NextResponse.json(
        { error: "A temporary password change is not required." },
        {
          status: 409,
          headers: noStoreHeaders,
        }
      );
    }

    // 3. Read and validate the request body.
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request body." },
        {
          status: 400,
          headers: noStoreHeaders,
        }
      );
    }

    // Ensure the request body is a valid object.
    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return NextResponse.json(
        { error: "Invalid request body." },
        {
          status: 400,
          headers: noStoreHeaders,
        }
      );
    }

    const { currentPassword, newPassword } = body as {
      currentPassword?: unknown;
      newPassword?: unknown;
    };

    // Validate password types.
    if (
      typeof currentPassword !== "string" ||
      typeof newPassword !== "string" ||
      !currentPassword ||
      !newPassword
    ) {
      return NextResponse.json(
        {
          error: "Current password and new password are required.",
        },
        {
          status: 400,
          headers: noStoreHeaders,
        }
      );
    }

    // Validate new password length.
    if (
      newPassword.length < 8 ||
      newPassword.length > 128
    ) {
      return NextResponse.json(
        {
          error: "New password must contain between 8 and 128 characters.",
        },
        {
          status: 400,
          headers: noStoreHeaders,
        }
      );
    }

    // Prevent reusing the temporary password.
    if (currentPassword === newPassword) {
      return NextResponse.json(
        {
          error:
            "Your new password must be different from the temporary password.",
        },
        {
          status: 400,
          headers: noStoreHeaders,
        }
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
      where: {
        id: user.id,
      },
      data: {
        mustChangePassword: false,
      },
    });

    // 6. Return success without caching the response.
    return NextResponse.json(
      {
        success: true,
        message: "Password changed successfully.",
      },
      {
        status: 200,
        headers: noStoreHeaders,
      }
    );
  } catch (error) {
    // Do not expose internal authentication or database errors.
    console.error("Temporary password change error:", error);

    return NextResponse.json(
      {
        error:
          "Unable to change password. Check your current password and try again.",
      },
      {
        status: 400,
        headers: noStoreHeaders,
      }
    );
  }
}
