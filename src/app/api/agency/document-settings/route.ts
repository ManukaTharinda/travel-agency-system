
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAgencyAccess } from "@/lib/agency-access";

// Validate optional URL fields
function isValidUrl(value: unknown): boolean {
  if (value === null || value === "") return true;
  if (typeof value !== "string") return false;

  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

// Validate optional text fields
function isValidOptionalText(
  value: unknown,
  maxLength: number
): boolean {
  return (
    value === undefined ||
    value === null ||
    (typeof value === "string" && value.length <= maxLength)
  );
}

// Validate optional integer fields
function isValidOptionalInteger(
  value: unknown,
  min: number,
  max: number
): boolean {
  return (
    value === undefined ||
    (typeof value === "number" &&
      Number.isInteger(value) &&
      value >= min &&
      value <= max)
  );
}

// GET: Retrieve agency document settings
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

    const settings = await prisma.agencyDocumentSettings.upsert({
      where: {
        agencyId: access.membership.agencyId,
      },
      update: {},
      create: {
        agencyId: access.membership.agencyId,
      },
    });

    return NextResponse.json({ settings });
  } catch (error) {
    console.error("Get document settings error:", error);

    return NextResponse.json(
      { error: "Failed to retrieve document settings" },
      { status: 500 }
    );
  }
}

// PUT: Save agency document settings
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

    let body: Record<string, any>;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body" },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Invalid settings data" },
        { status: 400 }
      );
    }

    // Validate brand colours
    const colorPattern = /^#[0-9A-Fa-f]{6}$/;

    const colors = [
      body.primaryColor,
      body.secondaryColor,
      body.accentColor,
    ];

    if (
      colors.some(
        (color) =>
          typeof color !== "string" ||
          !colorPattern.test(color)
      )
    ) {
      return NextResponse.json(
        { error: "Please provide valid HEX colours" },
        { status: 400 }
      );
    }

    // Validate font
    if (
      typeof body.fontFamily !== "string" ||
      body.fontFamily.trim().length === 0 ||
      body.fontFamily.length > 100
    ) {
      return NextResponse.json(
        { error: "Invalid font family" },
        { status: 400 }
      );
    }

    // Validate image URLs
    const imageUrlFields = [
      "logoUrl",
      "headerImageUrl",
      "footerImageUrl",
    ] as const;

    for (const field of imageUrlFields) {
      if (
        body[field] !== undefined &&
        !isValidUrl(body[field])
      ) {
        return NextResponse.json(
          { error: `Invalid ${field}` },
          { status: 400 }
        );
      }
    }

    // Validate document templates and footer text
    if (
      !isValidOptionalText(body.itineraryTemplateId, 100) ||
      !isValidOptionalText(body.invoiceTemplateId, 100) ||
      !isValidOptionalText(body.quotationTemplateId, 100) ||
      !isValidOptionalText(body.footerText, 2000)
    ) {
      return NextResponse.json(
        { error: "Invalid template or footer settings" },
        { status: 400 }
      );
    }

    // Validate document display options
    const booleanFields = [
      "itineraryShowLogo",
      "itineraryShowFooter",
      "invoiceShowLogo",
      "invoiceShowFooter",
      "quotationShowLogo",
      "quotationShowFooter",
      "letterheadShowAgencyDetails",
    ] as const;

    for (const field of booleanFields) {
      if (
        body[field] !== undefined &&
        typeof body[field] !== "boolean"
      ) {
        return NextResponse.json(
          { error: `Invalid ${field} value` },
          { status: 400 }
        );
      }
    }

    // Validate shared letterhead logo position
    if (
      body.letterheadLogoPosition !== undefined &&
      !["left", "center", "right"].includes(
        body.letterheadLogoPosition
      )
    ) {
      return NextResponse.json(
        { error: "Invalid letterhead logo position" },
        { status: 400 }
      );
    }

    // Validate shared letterhead logo size
    if (
      body.letterheadLogoSize !== undefined &&
      !["small", "medium", "large"].includes(
        body.letterheadLogoSize
      )
    ) {
      return NextResponse.json(
        { error: "Invalid letterhead logo size" },
        { status: 400 }
      );
    }

    // Validate shared letterhead dimensions
    const dimensionFields = [
      "letterheadHeaderHeight",
      "letterheadFooterHeight",
      "letterheadMarginTop",
      "letterheadMarginRight",
      "letterheadMarginBottom",
      "letterheadMarginLeft",
    ] as const;

    for (const field of dimensionFields) {
      if (!isValidOptionalInteger(body[field], 0, 500)) {
        return NextResponse.json(
          {
            error: `Invalid ${field} value. Use a number between 0 and 500.`,
          },
          { status: 400 }
        );
      }
    }

    // Build update object.
    // Omitted optional fields are preserved in the database.
    const updateData = {
      primaryColor: body.primaryColor,
      secondaryColor: body.secondaryColor,
      accentColor: body.accentColor,
      fontFamily: body.fontFamily.trim(),

      ...(body.logoUrl !== undefined && {
        logoUrl: body.logoUrl || null,
      }),

      ...(body.headerImageUrl !== undefined && {
        headerImageUrl: body.headerImageUrl || null,
      }),

      ...(body.footerImageUrl !== undefined && {
        footerImageUrl: body.footerImageUrl || null,
      }),

      ...(body.itineraryTemplateId !== undefined && {
        itineraryTemplateId: body.itineraryTemplateId || null,
      }),

      ...(body.invoiceTemplateId !== undefined && {
        invoiceTemplateId: body.invoiceTemplateId || null,
      }),

      ...(body.quotationTemplateId !== undefined && {
        quotationTemplateId: body.quotationTemplateId || null,
      }),

      ...(body.itineraryShowLogo !== undefined && {
        itineraryShowLogo: body.itineraryShowLogo,
      }),

      ...(body.itineraryShowFooter !== undefined && {
        itineraryShowFooter: body.itineraryShowFooter,
      }),

      ...(body.invoiceShowLogo !== undefined && {
        invoiceShowLogo: body.invoiceShowLogo,
      }),

      ...(body.invoiceShowFooter !== undefined && {
        invoiceShowFooter: body.invoiceShowFooter,
      }),

      ...(body.quotationShowLogo !== undefined && {
        quotationShowLogo: body.quotationShowLogo,
      }),

      ...(body.quotationShowFooter !== undefined && {
        quotationShowFooter: body.quotationShowFooter,
      }),

      ...(body.footerText !== undefined && {
        footerText: body.footerText,
      }),

      // Shared letterhead settings
      ...(body.letterheadLogoPosition !== undefined && {
        letterheadLogoPosition: body.letterheadLogoPosition,
      }),

      ...(body.letterheadLogoSize !== undefined && {
        letterheadLogoSize: body.letterheadLogoSize,
      }),

      ...(body.letterheadHeaderHeight !== undefined && {
        letterheadHeaderHeight: body.letterheadHeaderHeight,
      }),

      ...(body.letterheadFooterHeight !== undefined && {
        letterheadFooterHeight: body.letterheadFooterHeight,
      }),

      ...(body.letterheadMarginTop !== undefined && {
        letterheadMarginTop: body.letterheadMarginTop,
      }),

      ...(body.letterheadMarginRight !== undefined && {
        letterheadMarginRight: body.letterheadMarginRight,
      }),

      ...(body.letterheadMarginBottom !== undefined && {
        letterheadMarginBottom: body.letterheadMarginBottom,
      }),

      ...(body.letterheadMarginLeft !== undefined && {
        letterheadMarginLeft: body.letterheadMarginLeft,
      }),

      ...(body.letterheadShowAgencyDetails !== undefined && {
        letterheadShowAgencyDetails:
          body.letterheadShowAgencyDetails,
      }),
    };

    const settings = await prisma.agencyDocumentSettings.upsert({
      where: {
        agencyId: access.membership.agencyId,
      },
      update: updateData,
      create: {
        agencyId: access.membership.agencyId,
        ...updateData,
      },
    });

    return NextResponse.json({
      message: "Document settings saved successfully",
      settings,
    });
  } catch (error) {
    console.error("Save document settings error:", error);

    return NextResponse.json(
      { error: "Failed to save document settings" },
      { status: 500 }
    );
  }
}
