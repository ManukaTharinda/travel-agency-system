
import { NextResponse } from "next/server";

import { getAgencyAccess } from "@/lib/agency-access";
import { prisma } from "@/lib/prisma";

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

type QuotationAction =
  | "SEND"
  | "CONFIRM"
  | "REJECT"
  | "CANCEL"
  | "SET_STATUS"
  | "MOVE_TO_BIN";
  
type QuotationStatus =
  | "DRAFT"
  | "SENT"
  | "CONFIRMED"
  | "REJECTED"
  | "EXPIRED"
  | "CANCELLED";

function parseDate(value: unknown): Date | null {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return null;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    return null;
  }

  return date;
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function optionalText(value: unknown): string | null {
  if (typeof value !== "string") return null;

  const trimmed = value.trim();
  return trimmed || null;
}

function isManager(role: string): boolean {
  return role === "OWNER" || role === "ADMIN";
}

// GET QUOTATION DETAILS
export async function GET(
  request: Request,
  context: RouteContext
) {
  try {
    // 1. Authenticate user and verify the selected agency membership.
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

    // 3. Get quotation ID
    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        { error: "Quotation ID is required." },
        { status: 400 }
      );
    }

    // 4. Retrieve quotation belonging to this agency
    const quotation = await prisma.quotation.findFirst({
      where: {
        id,
        agencyId: membership.agencyId,
        deletedAt: null,
      },
      include: {
        items: {
          orderBy: {
            sortOrder: "asc",
          },
        },
        invoice: {
          select: {
            id: true,
            invoiceNumber: true,
            status: true,
          },
        },
      },
    });

    if (!quotation) {
      return NextResponse.json(
        { error: "Quotation not found." },
        { status: 404 }
      );
    }

    // 5. Return quotation details and user role
    return NextResponse.json(
      {
        quotation,
        alreadyConverted: Boolean(quotation.invoice),
        existingInvoice: quotation.invoice,
        currentUserRole: membership.role,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Quotation detail retrieval error:", error);

    return NextResponse.json(
      { error: "Failed to retrieve quotation details." },
      { status: 500 }
    );
  }
}

// UPDATE QUOTATION STATUS
export async function PATCH(
  request: Request,
  context: RouteContext
) {
  try {
    // 1. Authenticate user and verify the selected agency membership.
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

    // 3. Enforce role permissions
    if (!isManager(membership.role)) {
      return NextResponse.json(
        {
          error: "Only an OWNER or ADMIN can manage quotation statuses.",
        },
        { status: 403 }
      );
    }

    // 4. Get quotation ID
    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        { error: "Quotation ID is required." },
        { status: 400 }
      );
    }

    // 5. Read request body
    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Invalid request data." },
        { status: 400 }
      );
    }

    const action = body.action as QuotationAction | undefined;

    const allowedActions: QuotationAction[] = [
      "SEND",
      "CONFIRM",
      "REJECT",
      "CANCEL",
      "SET_STATUS",
      "MOVE_TO_BIN",
    ];

    if (!action || !allowedActions.includes(action)) {
      return NextResponse.json(
        { error: "Invalid quotation action." },
        { status: 400 }
      );
    }

    // 6. Retrieve quotation belonging to this agency
    const quotation = await prisma.quotation.findFirst({
      where: {
        id,
        agencyId: membership.agencyId,
        deletedAt: null,
      },
      include: {
        invoice: {
          select: {
            id: true,
            invoiceNumber: true,
          },
        },
      },
    });

    if (!quotation) {
      return NextResponse.json(
        { error: "Quotation not found." },
        { status: 404 }
      );
    }
// Move quotation to Recycle Bin.
// Only OWNER and ADMIN can perform this action.
// This is a soft delete; linked invoice records remain untouched.
if (action === "MOVE_TO_BIN") {
  const result = await prisma.quotation.updateMany({
    where: {
      id,
      agencyId: membership.agencyId,
      deletedAt: null,
    },
    data: {
      deletedAt: new Date(),
    },
  });

  if (result.count === 0) {
    return NextResponse.json(
      { error: "Active quotation not found." },
      { status: 404 }
    );
  }

  return NextResponse.json(
    {
      message: "Quotation moved to Recycle Bin.",
      deletedAt: new Date().toISOString(),
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
    // Prevent all status modifications after invoice conversion
    if (quotation.invoice) {
      return NextResponse.json(
        {
          error: `This quotation has already been converted into invoice ${quotation.invoice.invoiceNumber}. Its status cannot be changed.`,
        },
        { status: 409 }
      );
    }

    // 7. Determine the next status
    let nextStatus: QuotationStatus;

    if (action === "SET_STATUS") {
      const allowedStatuses: QuotationStatus[] = [
        "DRAFT",
        "SENT",
        "CONFIRMED",
        "REJECTED",
        "EXPIRED",
        "CANCELLED",
      ];

      const requestedStatus = body.status as
        | QuotationStatus
        | undefined;

      if (
        !requestedStatus ||
        !allowedStatuses.includes(requestedStatus)
      ) {
        return NextResponse.json(
          { error: "Please select a valid quotation status." },
          { status: 400 }
        );
      }

      nextStatus = requestedStatus;
    } else {
      // Preserve the existing action-based workflow
      switch (action) {
        case "SEND":
          if (quotation.status !== "DRAFT") {
            return NextResponse.json(
              { error: "Only draft quotations can be sent." },
              { status: 400 }
            );
          }

          nextStatus = "SENT";
          break;

        case "CONFIRM":
          if (
            quotation.status !== "DRAFT" &&
            quotation.status !== "SENT"
          ) {
            return NextResponse.json(
              {
                error: "Only draft or sent quotations can be confirmed.",
              },
              { status: 400 }
            );
          }

          nextStatus = "CONFIRMED";
          break;

        case "REJECT":
          if (
            quotation.status !== "DRAFT" &&
            quotation.status !== "SENT"
          ) {
            return NextResponse.json(
              {
                error: "Only draft or sent quotations can be rejected.",
              },
              { status: 400 }
            );
          }

          nextStatus = "REJECTED";
          break;

        case "CANCEL":
          if (
            quotation.status !== "DRAFT" &&
            quotation.status !== "SENT" &&
            quotation.status !== "CONFIRMED"
          ) {
            return NextResponse.json(
              { error: "This quotation cannot be cancelled." },
              { status: 400 }
            );
          }

          nextStatus = "CANCELLED";
          break;

        default:
          return NextResponse.json(
            { error: "Invalid quotation action." },
            { status: 400 }
          );
      }
    }

    // 8. Validate rejection reason
    let rejectionReason: string | null = null;

    if (nextStatus === "REJECTED") {
      if (
        typeof body.reason !== "string" ||
        !body.reason.trim()
      ) {
        return NextResponse.json(
          { error: "Please provide a rejection reason." },
          { status: 400 }
        );
      }

      const reason = body.reason.trim();

      if (reason.length > 1000) {
        return NextResponse.json(
          {
            error: "Rejection reason cannot exceed 1000 characters.",
          },
          { status: 400 }
        );
      }

      rejectionReason = reason;
    }

    // 9. Update quotation status
    const isDirectStatusChange = action === "SET_STATUS";

    const updated = await prisma.quotation.updateMany({
      where: {
        id,
        agencyId: membership.agencyId,
        status: quotation.status,
        deletedAt: null,  
      },
      data: {
        status: nextStatus,

        confirmedAt: isDirectStatusChange
          ? nextStatus === "CONFIRMED"
            ? quotation.confirmedAt ?? new Date()
            : null
          : action === "CONFIRM"
            ? new Date()
            : undefined,

        rejectedAt: isDirectStatusChange
          ? nextStatus === "REJECTED"
            ? quotation.rejectedAt ?? new Date()
            : null
          : action === "REJECT"
            ? new Date()
            : undefined,

        rejectionReason: isDirectStatusChange
          ? nextStatus === "REJECTED"
            ? rejectionReason
            : null
          : action === "REJECT"
            ? rejectionReason
            : undefined,
      },
    });

    if (updated.count === 0) {
      return NextResponse.json(
        {
          error:
            "The quotation was changed by another request. Refresh and try again.",
        },
        { status: 409 }
      );
    }

    // 10. Retrieve updated quotation
    const updatedQuotation = await prisma.quotation.findFirst({
      where: {
        id,
        agencyId: membership.agencyId,
      },
      include: {
        items: {
          orderBy: {
            sortOrder: "asc",
          },
        },
        invoice: {
          select: {
            id: true,
            invoiceNumber: true,
            status: true,
          },
        },
      },
    });

    return NextResponse.json(
      {
        message: `Quotation status changed to ${nextStatus.toLowerCase()} successfully.`,
        quotation: updatedQuotation,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Quotation status update error:", error);

    return NextResponse.json(
      { error: "Failed to update quotation status." },
      { status: 500 }
    );
  }
}

// UPDATE QUOTATION DETAILS
export async function PUT(
  request: Request,
  context: RouteContext
) {
  try {
    // 1. Authenticate user and verify the selected agency membership.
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

    // 3. Enforce role permissions
    if (!isManager(membership.role)) {
      return NextResponse.json(
        {
          error: "Only an OWNER or ADMIN can edit quotations.",
        },
        { status: 403 }
      );
    }

    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        { error: "Quotation ID is required." },
        { status: 400 }
      );
    }

    // 4. Read request body
    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Invalid request data." },
        { status: 400 }
      );
    }

    const {
      customerId,
      itineraryId,
      issueDate,
      validUntil,
      currencyCode,
      items,
      discount,
      taxRate,
      notes,
      terms,
    } = body;

    // 5. Retrieve quotation
    const quotation = await prisma.quotation.findFirst({
      where: {
        id,
        agencyId: membership.agencyId,
        deletedAt: null,
      },
      include: {
        invoice: {
          select: {
            id: true,
            invoiceNumber: true,
          },
        },
      },
    });

    if (!quotation) {
      return NextResponse.json(
        { error: "Quotation not found." },
        { status: 404 }
      );
    }

    // 6. Only DRAFT quotations can be edited
    if (quotation.status !== "DRAFT") {
      return NextResponse.json(
        { error: "Only draft quotations can be edited." },
        { status: 400 }
      );
    }

    if (quotation.invoice) {
      return NextResponse.json(
        {
          error: `This quotation has already been converted into invoice ${quotation.invoice.invoiceNumber}.`,
        },
        { status: 409 }
      );
    }

    // 7. Validate customer and items
    if (
      typeof customerId !== "string" ||
      !customerId.trim() ||
      !Array.isArray(items) ||
      items.length === 0 ||
      items.length > 100
    ) {
      return NextResponse.json(
        {
          error: "Please select a customer and add at least one item.",
        },
        { status: 400 }
      );
    }

    // 8. Validate dates
    const parsedIssueDate = parseDate(issueDate);
    const parsedValidUntil = parseDate(validUntil);

    if (
      !parsedIssueDate ||
      !parsedValidUntil ||
      parsedValidUntil < parsedIssueDate
    ) {
      return NextResponse.json(
        { error: "Please provide valid quotation dates." },
        { status: 400 }
      );
    }

    // 9. Validate currency
    const currency =
      typeof currencyCode === "string"
        ? currencyCode.trim().toUpperCase()
        : "";

    if (!/^[A-Z]{3}$/.test(currency)) {
      return NextResponse.json(
        { error: "Please provide a valid three-letter currency code." },
        { status: 400 }
      );
    }

    // 10. Validate discount and tax
    const requestedDiscount = Number(discount ?? 0);
    const requestedTaxRate = Number(taxRate ?? 0);

    if (
      !Number.isFinite(requestedDiscount) ||
      !Number.isFinite(requestedTaxRate) ||
      requestedDiscount < 0 ||
      requestedTaxRate < 0 ||
      requestedTaxRate > 100
    ) {
      return NextResponse.json(
        { error: "Invalid discount or tax rate." },
        { status: 400 }
      );
    }

    // 11. Validate quotation items
    const validatedItems: Array<{
      category: string | null;
      name: string;
      description: string | null;
      quantity: number;
      unitPrice: number;
      lineTotal: number;
    }> = [];

    for (const item of items) {
      const name = optionalText(item?.name);
      const quantity = Number(item?.quantity);
      const unitPrice = Number(item?.unitPrice);

      if (
        !name ||
        name.length > 200 ||
        !Number.isFinite(quantity) ||
        !Number.isFinite(unitPrice) ||
        quantity <= 0 ||
        quantity > 1000000 ||
        unitPrice < 0 ||
        unitPrice > 1000000000
      ) {
        return NextResponse.json(
          {
            error: "One or more quotation items contain invalid values.",
          },
          { status: 400 }
        );
      }

      validatedItems.push({
        category: optionalText(item?.category),
        name,
        description: optionalText(item?.description),
        quantity,
        unitPrice,
        lineTotal: roundMoney(quantity * unitPrice),
      });
    }

    // 12. Verify customer belongs to this agency
    const customer = await prisma.customer.findFirst({
      where: {
        id: customerId,
        agencyId: membership.agencyId,
        status: "ACTIVE",
      },
    });

    if (!customer) {
      return NextResponse.json(
        { error: "Customer not found in your agency." },
        { status: 404 }
      );
    }

    // 13. Verify optional itinerary
    let itinerary = null;

    if (itineraryId) {
      if (typeof itineraryId !== "string") {
        return NextResponse.json(
          { error: "Invalid itinerary selection." },
          { status: 400 }
        );
      }

      itinerary = await prisma.itinerary.findFirst({
        where: {
          id: itineraryId,
          agencyId: membership.agencyId,
          customerId: customer.id,
          deletedAt: null,
        },
      });

      if (!itinerary) {
        return NextResponse.json(
          {
            error:
              "The selected itinerary does not belong to this customer.",
          },
          { status: 400 }
        );
      }
    }

    // 14. Calculate financial values on the server
    const subtotal = roundMoney(
      validatedItems.reduce(
        (sum, item) => sum + item.lineTotal,
        0
      )
    );

    if (requestedDiscount > subtotal) {
      return NextResponse.json(
        { error: "Discount cannot exceed the subtotal." },
        { status: 400 }
      );
    }

    const finalDiscount = roundMoney(requestedDiscount);

    const taxableAmount = roundMoney(
      subtotal - finalDiscount
    );

    const taxAmount = roundMoney(
      (taxableAmount * requestedTaxRate) / 100
    );

    const totalAmount = roundMoney(
      taxableAmount + taxAmount
    );

    // 15. Prepare the complete agency snapshot for the quotation.
    // The selected agency ID comes from the verified membership, not the request body.
    const agency = await prisma.agency.findFirst({
      where: {
        id: membership.agencyId,
        status: "ACTIVE",
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        logoUrl: true,
        addressLine1: true,
        addressLine2: true,
        city: true,
        postalCode: true,
        country: true,
      },
    });

    if (!agency) {
      return NextResponse.json(
        { error: "Selected agency not found or inactive." },
        { status: 404 }
      );
    }

    const agencyAddress = [
      agency.addressLine1,
      agency.addressLine2,
      agency.city,
      agency.postalCode,
      agency.country,
    ]
      .filter(Boolean)
      .join(", ");

    const customerName = [
      customer.firstName,
      customer.lastName,
    ]
      .filter(Boolean)
      .join(" ");

    // 16. Update quotation and replace items atomically
    await prisma.$transaction(
      async (tx) => {
        // Recheck status inside the transaction
        const currentQuotation = await tx.quotation.findFirst({
          where: {
            id,
            agencyId: membership.agencyId,
            deletedAt: null,
          },
          include: {
            invoice: {
              select: {
                id: true,
              },
            },
          },
        });

        if (
          !currentQuotation ||
          currentQuotation.status !== "DRAFT" ||
          currentQuotation.invoice
        ) {
          throw new Error("QUOTATION_NOT_EDITABLE");
        }

        // Update only while this quotation still belongs to the selected agency
        // and remains a draft. This guards against concurrent status changes.
        const updateResult = await tx.quotation.updateMany({
          where: {
            id,
            agencyId: membership.agencyId,
            status: "DRAFT",
            deletedAt: null,
          },
          data: {
            customerId: customer.id,
            sourceItineraryId: itinerary?.id ?? null,

            issueDate: parsedIssueDate,
            validUntil: parsedValidUntil,

            // Customer snapshot
            customerName,
            customerEmail: customer.email,
            customerPhone: customer.phone,
            customerAddress: null,

            // Agency snapshot
            agencyName: agency.name,
            agencyEmail: agency.email,
            agencyPhone: agency.phone,
            agencyAddress: agencyAddress || null,
            agencyLogoUrl: agency.logoUrl,

            // Financial information
            currencyCode: currency,
            subtotal,
            discount: finalDiscount,
            tax: taxAmount,
            totalAmount,

            notes: optionalText(notes),
            termsAndConditions: optionalText(terms),
          },
        });

        if (updateResult.count !== 1) {
          throw new Error("QUOTATION_NOT_EDITABLE");
        }

        // Delete previous quotation items
        await tx.quotationItem.deleteMany({
          where: {
            quotationId: id,
          },
        });

        // Create updated quotation items
        await tx.quotationItem.createMany({
          data: validatedItems.map((item, index) => ({
            quotationId: id,
            category: item.category,
            name: item.name,
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            lineTotal: item.lineTotal,
            sortOrder: index,
          })),
        });

        return true;
      }
    );

    // 17. Return updated quotation
    const result = await prisma.quotation.findFirst({
      where: {
        id,
        agencyId: membership.agencyId,
        deletedAt: null,
      },
      include: {
        items: {
          orderBy: {
            sortOrder: "asc",
          },
        },
        invoice: {
          select: {
            id: true,
            invoiceNumber: true,
            status: true,
          },
        },
      },
    });

    return NextResponse.json(
      {
        message: "Quotation updated successfully.",
        quotation: result,
      },
      { status: 200 }
    );
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "QUOTATION_NOT_EDITABLE"
    ) {
      return NextResponse.json(
        {
          error:
            "This quotation can no longer be edited. Refresh and try again.",
        },
        { status: 409 }
      );
    }

    console.error("Quotation update error:", error);

    return NextResponse.json(
      { error: "Failed to update quotation." },
      { status: 500 }
    );
  }
}
