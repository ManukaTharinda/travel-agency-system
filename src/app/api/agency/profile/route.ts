
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAgencyAccess } from "@/lib/agency-access";

// Validate required strings
function isValidRequiredString(
  value: unknown,
  maxLength: number
): boolean {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.trim().length <= maxLength
  );
}

// Validate optional strings
function isValidOptionalString(
  value: unknown,
  maxLength: number
): boolean {
  return (
    value === undefined ||
    value === null ||
    (typeof value === "string" &&
      value.trim().length <= maxLength)
  );
}

// Validate optional URL fields
function isValidOptionalUrl(value: unknown): boolean {
  if (value === undefined || value === null || value === "") {
    return true;
  }

  if (typeof value !== "string") {
    return false;
  }

  try {
    const url = new URL(value.trim());

    return (
      (url.protocol === "https:" || url.protocol === "http:") &&
      Boolean(url.hostname)
    );
  } catch {
    return false;
  }
}

// GET: Retrieve agency profile
export async function GET(request: Request) {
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

    const agency = await prisma.agency.findUnique({
      where: {
        id: access.membership.agencyId,
      },
    });

    if (!agency) {
      return NextResponse.json(
        { error: "Agency not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      agency,
      currentUserRole: access.membership.role,
    });
  } catch (error) {
    console.error("Get agency profile error:", error);

    return NextResponse.json(
      { error: "Failed to retrieve agency profile." },
      { status: 500 }
    );
  }
}

// PUT: Update agency profile
export async function PUT(request: Request) {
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

    // Parse and validate request body
    let body: Record<string, unknown>;

    try {
      const parsedBody: unknown = await request.json();

      if (
        !parsedBody ||
        typeof parsedBody !== "object" ||
        Array.isArray(parsedBody)
      ) {
        return NextResponse.json(
          { error: "Invalid agency profile data." },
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

    // Validate company name
    if (!isValidRequiredString(body.name, 150)) {
      return NextResponse.json(
        {
          error:
            "Company name is required and must not exceed 150 characters.",
        },
        { status: 400 }
      );
    }

    // Validate optional text fields
    const optionalTextLimits: Record<string, number> = {
      legalName: 200,
      description: 2000,
      email: 254,
      phone: 30,
      addressLine1: 200,
      addressLine2: 200,
      city: 100,
      postalCode: 20,
      country: 100,
    };

    for (const [field, maxLength] of Object.entries(
      optionalTextLimits
    )) {
      if (!isValidOptionalString(body[field], maxLength)) {
        return NextResponse.json(
          { error: `Invalid value for ${field}.` },
          { status: 400 }
        );
      }
    }

    // Validate URL fields
    const urlFields = [
      "website",
      "logoUrl",
      "facebookUrl",
      "instagramUrl",
      "tiktokUrl",
      "linkedinUrl",
    ] as const;

    for (const field of urlFields) {
      if (!isValidOptionalUrl(body[field])) {
        return NextResponse.json(
          { error: `Please provide a valid URL for ${field}.` },
          { status: 400 }
        );
      }
    }

    // Validate email address if provided
    if (
      typeof body.email === "string" &&
      body.email.trim() !== "" &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())
    ) {
      return NextResponse.json(
        { error: "Please provide a valid agency email address." },
        { status: 400 }
      );
    }

    // Prepare update data.
    // Omitted fields are preserved; null or empty strings clear optional fields.
    const agencyData = {
      name: (body.name as string).trim(),

      ...(body.legalName !== undefined && {
        legalName:
          typeof body.legalName === "string"
            ? body.legalName.trim() || null
            : null,
      }),

      ...(body.description !== undefined && {
        description:
          typeof body.description === "string"
            ? body.description.trim() || null
            : null,
      }),

      ...(body.email !== undefined && {
        email:
          typeof body.email === "string"
            ? body.email.trim() || null
            : null,
      }),

      ...(body.phone !== undefined && {
        phone:
          typeof body.phone === "string"
            ? body.phone.trim() || null
            : null,
      }),

      ...(body.website !== undefined && {
        website:
          typeof body.website === "string"
            ? body.website.trim() || null
            : null,
      }),

      ...(body.logoUrl !== undefined && {
        logoUrl:
          typeof body.logoUrl === "string"
            ? body.logoUrl.trim() || null
            : null,
      }),

      ...(body.facebookUrl !== undefined && {
        facebookUrl:
          typeof body.facebookUrl === "string"
            ? body.facebookUrl.trim() || null
            : null,
      }),

      ...(body.instagramUrl !== undefined && {
        instagramUrl:
          typeof body.instagramUrl === "string"
            ? body.instagramUrl.trim() || null
            : null,
      }),

      ...(body.tiktokUrl !== undefined && {
        tiktokUrl:
          typeof body.tiktokUrl === "string"
            ? body.tiktokUrl.trim() || null
            : null,
      }),

      ...(body.linkedinUrl !== undefined && {
        linkedinUrl:
          typeof body.linkedinUrl === "string"
            ? body.linkedinUrl.trim() || null
            : null,
      }),

      ...(body.addressLine1 !== undefined && {
        addressLine1:
          typeof body.addressLine1 === "string"
            ? body.addressLine1.trim() || null
            : null,
      }),

      ...(body.addressLine2 !== undefined && {
        addressLine2:
          typeof body.addressLine2 === "string"
            ? body.addressLine2.trim() || null
            : null,
      }),

      ...(body.city !== undefined && {
        city:
          typeof body.city === "string"
            ? body.city.trim() || null
            : null,
      }),

      ...(body.postalCode !== undefined && {
        postalCode:
          typeof body.postalCode === "string"
            ? body.postalCode.trim() || null
            : null,
      }),

      ...(body.country !== undefined && {
        country:
          typeof body.country === "string"
            ? body.country.trim() || null
            : null,
      }),
    };

    const agency = await prisma.agency.update({
      where: {
        id: access.membership.agencyId,
      },
      data: agencyData,
    });

    return NextResponse.json({
      message: "Agency profile updated successfully.",
      agency,
      currentUserRole: access.membership.role,
    });
  } catch (error) {
    console.error("Update agency profile error:", error);

    return NextResponse.json(
      { error: "Failed to update agency profile." },
      { status: 500 }
    );
  }
}
