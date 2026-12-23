
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";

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
        { message: "You must be logged in." },
        { status: 401, headers: noStoreHeaders }
      );
    }

    // 2. Safely read request body.
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { message: "Invalid request body." },
        { status: 400, headers: noStoreHeaders }
      );
    }

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return NextResponse.json(
        { message: "Invalid request data." },
        { status: 400, headers: noStoreHeaders }
      );
    }

    const data = body as Record<string, unknown>;

    const agencyName =
      typeof data.agencyName === "string"
        ? data.agencyName.trim()
        : "";

    const businessEmail =
      typeof data.businessEmail === "string"
        ? data.businessEmail.trim().toLowerCase()
        : "";

    const phone =
      typeof data.phone === "string"
        ? data.phone.trim()
        : "";

    // 3. Validate agency information.
    if (
      agencyName.length < 2 ||
      agencyName.length > 100
    ) {
      return NextResponse.json(
        {
          message:
            "Agency name must be between 2 and 100 characters.",
        },
        { status: 400, headers: noStoreHeaders }
      );
    }

    if (
      businessEmail.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(businessEmail)
    ) {
      return NextResponse.json(
        { message: "Please enter a valid business email." },
        { status: 400, headers: noStoreHeaders }
      );
    }

    if (phone.length > 30) {
      return NextResponse.json(
        { message: "Phone number is too long." },
        { status: 400, headers: noStoreHeaders }
      );
    }

    // 4. Generate a unique agency slug.
    const baseSlug =
      agencyName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "agency";

    const slug = `${baseSlug}-${randomUUID().slice(0, 8)}`;

    // 5. Create agency and OWNER membership atomically.
    // Check existing membership inside the transaction to reduce
    // the possibility of concurrent duplicate agency registrations.
    const agency = await prisma.$transaction(
      async (tx) => {
        const existingMembership =
          await tx.agencyMember.findFirst({
            where: {
              userId: session.user.id,
            },
            select: {
              id: true,
            },
          });

        if (existingMembership) {
          throw new Error("USER_ALREADY_BELONGS_TO_AGENCY");
        }

        const newAgency = await tx.agency.create({
          data: {
            name: agencyName,
            slug,
            email: businessEmail,
            phone: phone || null,
          },
        });

        await tx.agencyMember.create({
          data: {
            agencyId: newAgency.id,
            userId: session.user.id,
            role: "OWNER",
          },
        });

        return newAgency;
      },
      {
        isolationLevel: "Serializable",
      }
    );

    // 6. Return successful response.
    return NextResponse.json(
      {
        message: "Agency created successfully.",
        agency: {
          id: agency.id,
          name: agency.name,
          slug: agency.slug,
        },
      },
      {
        status: 201,
        headers: noStoreHeaders,
      }
    );
  } catch (error) {
    // User already belongs to an agency.
    if (
      error instanceof Error &&
      error.message === "USER_ALREADY_BELONGS_TO_AGENCY"
    ) {
      return NextResponse.json(
        { message: "You already belong to an agency." },
        { status: 409, headers: noStoreHeaders }
      );
    }

    // Handle concurrent transaction conflicts.
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2034"
    ) {
      return NextResponse.json(
        {
          message:
            "Another agency registration request is being processed. Please refresh and try again.",
        },
        { status: 409, headers: noStoreHeaders }
      );
    }

    console.error("Agency registration error:", error);

    return NextResponse.json(
      { message: "Unable to create agency." },
      { status: 500, headers: noStoreHeaders }
    );
  }
}
