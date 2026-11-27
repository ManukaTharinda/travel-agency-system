
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAgencyAccess } from "@/lib/agency-access";

type BillingSettingsUpdate = {
  bankName?: string | null;
  bankBranch?: string | null;
  accountName?: string | null;
  accountNumber?: string | null;
  swiftCode?: string | null;
  paymentInstructions?: string | null;
  defaultPaymentTerms?: string | null;
  defaultTaxRate?: number;
  taxRegistrationNumber?: string | null;
  quotationValidityDays?: number;
  quotationTerms?: string | null;
};

const STRING_FIELDS = [
  "bankName",
  "bankBranch",
  "accountName",
  "accountNumber",
  "swiftCode",
  "paymentInstructions",
  "defaultPaymentTerms",
  "taxRegistrationNumber",
  "quotationTerms",
] as const;

const FIELD_MAX_LENGTHS: Record<
  (typeof STRING_FIELDS)[number],
  number
> = {
  bankName: 150,
  bankBranch: 150,
  accountName: 150,
  accountNumber: 100,
  swiftCode: 20,
  paymentInstructions: 5000,
  defaultPaymentTerms: 5000,
  taxRegistrationNumber: 100,
  quotationTerms: 10000,
};

const ALLOWED_FIELDS = new Set<string>([
  ...STRING_FIELDS,
  "defaultTaxRate",
  "quotationValidityDays",
]);

// Consistent API responses without caching sensitive billing data.
function jsonResponse(
  body: Record<string, unknown>,
  status = 200
) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
    },
  });
}

// Safely parse JSON request body.
async function parseRequestBody(request: Request) {
  try {
    const body: unknown = await request.json();

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      body === null
    ) {
      return {
        error: "Invalid request body.",
      };
    }

    const parsedBody = body as Record<string, unknown>;

    // Reject unknown or unsupported fields.
    const unknownFields = Object.keys(parsedBody).filter(
      (field) => !ALLOWED_FIELDS.has(field)
    );

    if (unknownFields.length > 0) {
      return {
        error: `Unsupported billing fields: ${unknownFields.join(", ")}.`,
      };
    }

    return {
      body: parsedBody,
    };
  } catch {
    return {
      error: "Invalid JSON request body.",
    };
  }
}

// Validate decimal values supplied as numbers or numeric strings.
function parseNumericValue(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }

  if (
    typeof value !== "string" ||
    value.trim() === "" ||
    !/^(?:\d+\.?\d*|\.\d+)$/.test(value.trim())
  ) {
    return null;
  }

  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : null;
}

// GET: Retrieve agency billing settings.
export async function GET(request: Request) {
  try {
    const access = await getAgencyAccess({
      headers: request.headers,
    });

    if (!access.ok) {
      return jsonResponse(
        { error: access.error },
        access.status
      );
    }

    const { membership } = access;

    // Agency-scoped settings retrieval.
    const settings = await prisma.agencyBillingSettings.upsert({
      where: {
        agencyId: membership.agencyId,
      },
      update: {},
      create: {
        agencyId: membership.agencyId,
      },
    });

    return jsonResponse({
      settings: {
        ...settings,
        defaultTaxRate: settings.defaultTaxRate.toString(),
      },
      currentUserRole: membership.role,
    });
  } catch (error) {
    console.error("GET billing settings error:", error);

    return jsonResponse(
      { error: "Failed to load billing settings." },
      500
    );
  }
}

// PUT: Update agency billing settings.
// Only OWNER and ADMIN can update these settings.
export async function PUT(request: Request) {
  try {
    const access = await getAgencyAccess({
      headers: request.headers,
      allowedRoles: ["OWNER", "ADMIN"],
    });

    if (!access.ok) {
      return jsonResponse(
        { error: access.error },
        access.status
      );
    }

    const { membership } = access;

    // Parse and validate request body.
    const parsed = await parseRequestBody(request);

    if ("error" in parsed) {
      return jsonResponse(
        { error: parsed.error },
        400
      );
    }

    const body = parsed.body;

    const data: BillingSettingsUpdate = {};

    // Validate string fields.
    for (const field of STRING_FIELDS) {
      if (body[field] === undefined) {
        continue;
      }

      const value = body[field];

      if (value !== null && typeof value !== "string") {
        return jsonResponse(
          { error: `Invalid value for ${field}.` },
          400
        );
      }

      const normalizedValue =
        typeof value === "string" ? value.trim() : "";

      if (
        normalizedValue.length >
        FIELD_MAX_LENGTHS[field]
      ) {
        return jsonResponse(
          {
            error: `${field} cannot exceed ${FIELD_MAX_LENGTHS[field]} characters.`,
          },
          400
        );
      }

      data[field] = normalizedValue || null;
    }

    // Validate tax rate.
    if (body.defaultTaxRate !== undefined) {
      const taxRate = parseNumericValue(
        body.defaultTaxRate
      );

      if (
        taxRate === null ||
        taxRate < 0 ||
        taxRate > 100
      ) {
        return jsonResponse(
          {
            error: "Tax rate must be between 0 and 100.",
          },
          400
        );
      }

      data.defaultTaxRate = taxRate;
    }

    // Validate quotation validity.
    if (body.quotationValidityDays !== undefined) {
      const validityDays = parseNumericValue(
        body.quotationValidityDays
      );

      if (
        validityDays === null ||
        !Number.isInteger(validityDays) ||
        validityDays < 1 ||
        validityDays > 365
      ) {
        return jsonResponse(
          {
            error:
              "Quotation validity must be between 1 and 365 whole days.",
          },
          400
        );
      }

      data.quotationValidityDays = validityDays;
    }

    // Prevent empty updates.
    if (Object.keys(data).length === 0) {
      return jsonResponse(
        {
          error:
            "No valid billing settings were provided to update.",
        },
        400
      );
    }

    // Agency-scoped database update.
    const settings = await prisma.agencyBillingSettings.upsert({
      where: {
        agencyId: membership.agencyId,
      },
      update: data,
      create: {
        agencyId: membership.agencyId,
        ...data,
      },
    });

    return jsonResponse({
      message: "Billing settings saved successfully.",
      settings: {
        ...settings,
        defaultTaxRate: settings.defaultTaxRate.toString(),
      },
      currentUserRole: membership.role,
    });
  } catch (error) {
    console.error("PUT billing settings error:", error);

    return jsonResponse(
      { error: "Failed to save billing settings." },
      500
    );
  }
}
