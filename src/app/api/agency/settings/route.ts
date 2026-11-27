
import { NextResponse } from "next/server";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const editableFields = [
  "name",
  "legalName",
  "businessRegistrationNumber",
  "email",
  "phone",
  "website",
  "logoUrl",
  "description",
  "addressLine1",
  "addressLine2",
  "city",
  "postalCode",
  "country",
  "facebookUrl",
  "instagramUrl",
  "tiktokUrl",
  "linkedinUrl",
] as const;

type EditableField = (typeof editableFields)[number];

function cleanText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  return value.trim() || null;
}

function isValidUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

async function getActiveMembership() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user?.id) {
    return {
      error: "Unauthorized. Please log in.",
      status: 401 as const,
    };
  }

  const membership = await prisma.agencyMember.findFirst({
    where: {
      userId: session.user.id,
      agency: {
        status: "ACTIVE",
      },
    },
    include: {
      agency: true,
    },
    orderBy: {
      createdAt: "asc",
    },
  });

  if (!membership) {
    return {
      error: "No active agency membership found.",
      status: 403 as const,
    };
  }

  return { membership };
}

// GET: Retrieve the current agency profile.
export async function GET() {
  try {
    const result = await getActiveMembership();

    if ("error" in result) {
      return NextResponse.json(
        { message: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json({
      agency: result.membership.agency,
      role: result.membership.role,
    });
  } catch (error) {
    console.error("Agency settings GET error:", error);

    return NextResponse.json(
      { message: "Failed to load agency settings." },
      { status: 500 }
    );
  }
}

// PATCH: Update the agency profile.
export async function PATCH(request: Request) {
  try {
    const result = await getActiveMembership();

    if ("error" in result) {
      return NextResponse.json(
        { message: result.error },
        { status: result.status }
      );
    }

    const { membership } = result;

    if (!["OWNER", "ADMIN"].includes(membership.role)) {
      return NextResponse.json(
        { message: "You do not have permission to update agency settings." },
        { status: 403 }
      );
    }

    const body: unknown = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { message: "Invalid request data." },
        { status: 400 }
      );
    }

    const input = body as Record<string, unknown>;
    const name = cleanText(input.name);

    if (!name) {
      return NextResponse.json(
        { message: "Agency name is required." },
        { status: 400 }
      );
    }

    const email = cleanText(input.email);

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { message: "Please enter a valid business email." },
        { status: 400 }
      );
    }

    const urlFields: EditableField[] = [
      "website",
      "logoUrl",
      "facebookUrl",
      "instagramUrl",
      "tiktokUrl",
      "linkedinUrl",
    ];

    for (const field of urlFields) {
      const value = cleanText(input[field]);

      if (value && !isValidUrl(value)) {
        return NextResponse.json(
          { message: `Please enter a valid URL for ${field}.` },
          { status: 400 }
        );
      }
    }

    const updateData: Record<string, string | null> = {
      name,
    };

    for (const field of editableFields) {
      if (field === "name") continue;
      updateData[field] = cleanText(input[field]);
    }

    const agency = await prisma.agency.update({
      where: {
        id: membership.agencyId,
      },
      data: updateData,
    });

    return NextResponse.json({
      message: "Agency profile updated successfully.",
      agency,
    });
  } catch (error) {
    console.error("Agency settings PATCH error:", error);

    return NextResponse.json(
      { message: "Failed to update agency settings." },
      { status: 500 }
    );
  }
}
