
import { NextRequest, NextResponse, connection } from "next/server";

import { prisma } from "@/lib/prisma";
import { getAgencyAccess } from "@/lib/agency-access";

// Prevent caching of authenticated document data.
function jsonNoStore(
  data: unknown,
  init?: ResponseInit
) {
  const headers = new Headers(init?.headers);

  headers.set("Cache-Control", "no-store");

  // Important: call NextResponse.json here, not jsonNoStore.
  return NextResponse.json(data, {
    ...init,
    headers,
  });
}

export const instant = false;

const ITINERARY_STATUSES = [
  "DRAFT",
  "READY",
  "SENT",
  "CONFIRMED",
  "CANCELLED",
] as const;

const QUOTATION_STATUSES = [
  "DRAFT",
  "SENT",
  "CONFIRMED",
  "REJECTED",
  "EXPIRED",
  "CANCELLED",
] as const;

const INVOICE_STATUSES = [
  "DRAFT",
  "SENT",
  "PARTIALLY_PAID",
  "PAID",
  "OVERDUE",
  "CANCELLED",
] as const;

const DOCUMENT_TYPES = [
  "ALL",
  "ITINERARY",
  "QUOTATION",
  "INVOICE",
] as const;

const SORT_OPTIONS = ["NEWEST", "OLDEST"] as const;

const PAGE_SIZES = [10, 20, 50] as const;

function parseDate(value: string | null): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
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

function isValidStatus(value: string): boolean {
  return (
    ITINERARY_STATUSES.includes(
      value as (typeof ITINERARY_STATUSES)[number]
    ) ||
    QUOTATION_STATUSES.includes(
      value as (typeof QUOTATION_STATUSES)[number]
    ) ||
    INVOICE_STATUSES.includes(
      value as (typeof INVOICE_STATUSES)[number]
    )
  );
}

function isManager(role: string): boolean {
  return role === "OWNER" || role === "ADMIN";
}

export async function GET(request: NextRequest) {
  // This endpoint depends on request-specific authentication and query data.
  await connection();

  try {
    // 1. Authenticate user and verify active agency membership.
    const access = await getAgencyAccess({
      headers: request.headers,
    });

    if (!access.ok) {
      return jsonNoStore(
        { error: access.error },
        { status: access.status }
      );
    }

    const { membership } = access;
    const agencyId = membership.agencyId;

    // 2. Read and validate query parameters.
    const searchParams = request.nextUrl.searchParams;

    const search = searchParams.get("search")?.trim() ?? "";

    const type = (
      searchParams.get("type") ?? "ALL"
    ).toUpperCase();

    const status = (
      searchParams.get("status") ?? ""
    ).toUpperCase();

    const sort = (
      searchParams.get("sort") ?? "NEWEST"
    ).toUpperCase();

    const page = Number(searchParams.get("page") ?? "1");

    const pageSize = Number(
      searchParams.get("pageSize") ?? "10"
    );

    const dateFromValue = searchParams.get("dateFrom");
    const dateToValue = searchParams.get("dateTo");

    if (search.length > 100) {
      return jsonNoStore(
        { error: "Search query cannot exceed 100 characters." },
        { status: 400 }
      );
    }

    if (
      !DOCUMENT_TYPES.includes(
        type as (typeof DOCUMENT_TYPES)[number]
      )
    ) {
      return jsonNoStore(
        { error: "Invalid document type." },
        { status: 400 }
      );
    }

    if (status && !isValidStatus(status)) {
      return jsonNoStore(
        { error: "Invalid document status." },
        { status: 400 }
      );
    }

    if (
      !SORT_OPTIONS.includes(
        sort as (typeof SORT_OPTIONS)[number]
      )
    ) {
      return jsonNoStore(
        { error: "Invalid sorting option." },
        { status: 400 }
      );
    }

    if (
      !Number.isInteger(page) ||
      page < 1 ||
      page > 1000
    ) {
      return jsonNoStore(
        { error: "Invalid page number." },
        { status: 400 }
      );
    }

    if (
      !PAGE_SIZES.includes(
        pageSize as (typeof PAGE_SIZES)[number]
      )
    ) {
      return jsonNoStore(
        { error: "Invalid page size." },
        { status: 400 }
      );
    }

    const dateFrom = parseDate(dateFromValue);
    const dateTo = parseDate(dateToValue);

    if (dateFromValue && !dateFrom) {
      return jsonNoStore(
        { error: "Invalid start date. Use YYYY-MM-DD." },
        { status: 400 }
      );
    }

    if (dateToValue && !dateTo) {
      return jsonNoStore(
        { error: "Invalid end date. Use YYYY-MM-DD." },
        { status: 400 }
      );
    }

    if (dateFrom && dateTo && dateFrom > dateTo) {
      return jsonNoStore(
        { error: "Start date cannot be after end date." },
        { status: 400 }
      );
    }

    const direction = sort === "OLDEST" ? "asc" : "desc";

    // Fetch enough records from each model to calculate
    // the correct page after combining and sorting them.
    const take = page * pageSize;

    // 3. Build agency-scoped Prisma filters.

    const itineraryWhere: any = {
      agencyId,
      deletedAt: null,

      ...(status &&
      ITINERARY_STATUSES.includes(
        status as (typeof ITINERARY_STATUSES)[number]
      )
        ? { status }
        : {}),

      ...(dateFrom || dateTo
        ? {
            startDate: {
              ...(dateFrom ? { gte: dateFrom } : {}),
              ...(dateTo
                ? {
                    lte: new Date(
                      dateTo.getTime() +
                        24 * 60 * 60 * 1000 -
                        1
                    ),
                  }
                : {}),
            },
          }
        : {}),

      ...(search
        ? {
            OR: [
              {
                referenceCode: {
                  contains: search,
                  mode: "insensitive",
                },
              },
              {
                title: {
                  contains: search,
                  mode: "insensitive",
                },
              },
              {
                destination: {
                  contains: search,
                  mode: "insensitive",
                },
              },
              {
                customer: {
                  firstName: {
                    contains: search,
                    mode: "insensitive",
                  },
                },
              },
              {
                customer: {
                  lastName: {
                    contains: search,
                    mode: "insensitive",
                  },
                },
              },
            ],
          }
        : {}),
    };

    const quotationWhere: any = {
      agencyId,
      deletedAt: null,

      ...(status &&
      QUOTATION_STATUSES.includes(
        status as (typeof QUOTATION_STATUSES)[number]
      )
        ? { status }
        : {}),

      ...(dateFrom || dateTo
        ? {
            issueDate: {
              ...(dateFrom ? { gte: dateFrom } : {}),
              ...(dateTo
                ? {
                    lte: new Date(
                      dateTo.getTime() +
                        24 * 60 * 60 * 1000 -
                        1
                    ),
                  }
                : {}),
            },
          }
        : {}),

      ...(search
        ? {
            OR: [
              {
                quotationNumber: {
                  contains: search,
                  mode: "insensitive",
                },
              },
              {
                customerName: {
                  contains: search,
                  mode: "insensitive",
                },
              },
              {
                customerEmail: {
                  contains: search,
                  mode: "insensitive",
                },
              },
            ],
          }
        : {}),
    };

    const invoiceWhere: any = {
      agencyId,

      ...(status &&
      INVOICE_STATUSES.includes(
        status as (typeof INVOICE_STATUSES)[number]
      )
        ? { status }
        : {}),

      ...(dateFrom || dateTo
        ? {
            issueDate: {
              ...(dateFrom ? { gte: dateFrom } : {}),
              ...(dateTo
                ? {
                    lte: new Date(
                      dateTo.getTime() +
                        24 * 60 * 60 * 1000 -
                        1
                    ),
                  }
                : {}),
            },
          }
        : {}),

      ...(search
        ? {
            OR: [
              {
                invoiceNumber: {
                  contains: search,
                  mode: "insensitive",
                },
              },
              {
                customerName: {
                  contains: search,
                  mode: "insensitive",
                },
              },
              {
                customerEmail: {
                  contains: search,
                  mode: "insensitive",
                },
              },
            ],
          }
        : {}),
    };

    // 4. Determine which models should be queried.

    const includeItineraries =
      type === "ALL" || type === "ITINERARY";

    const includeQuotations =
      type === "ALL" || type === "QUOTATION";

    const includeInvoices =
      type === "ALL" || type === "INVOICE";

    // 5. Fetch all document types and their total counts.

    const [
      itineraries,
      quotations,
      invoices,
      itineraryCount,
      quotationCount,
      invoiceCount,
    ] = await Promise.all([
      includeItineraries
        ? prisma.itinerary.findMany({
            where: itineraryWhere,

            select: {
              id: true,
              referenceCode: true,
              title: true,
              destination: true,
              startDate: true,
              endDate: true,
              status: true,
              createdAt: true,
              updatedAt: true,

              customer: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                  phone: true,
                },
              },

              priceItems: {
                select: {
                  quantity: true,
                  unitSellingPrice: true,
                  currencyCode: true,
                },
              },
            },

            orderBy: [
              { updatedAt: direction },
              { id: direction },
            ],

            take,
          })
        : Promise.resolve([]),

      includeQuotations
        ? prisma.quotation.findMany({
            where: quotationWhere,

            select: {
              id: true,
              quotationNumber: true,
              status: true,
              customerName: true,
              customerEmail: true,
              customerPhone: true,
              issueDate: true,
              validUntil: true,
              currencyCode: true,
              totalAmount: true,
              createdAt: true,
              updatedAt: true,

              invoice: {
                select: {
                  id: true,
                  invoiceNumber: true,
                  status: true,
                },
              },
            },

            orderBy: [
              { updatedAt: direction },
              { id: direction },
            ],

            take,
          })
        : Promise.resolve([]),

      includeInvoices
        ? prisma.invoice.findMany({
            where: invoiceWhere,

            select: {
              id: true,
              invoiceNumber: true,
              status: true,
              customerName: true,
              customerEmail: true,
              customerPhone: true,
              issueDate: true,
              dueDate: true,
              currencyCode: true,
              totalAmount: true,
              amountPaid: true,
              balanceDue: true,
              createdAt: true,
              updatedAt: true,
            },

            orderBy: [
              { updatedAt: direction },
              { id: direction },
            ],

            take,
          })
        : Promise.resolve([]),

      includeItineraries
        ? prisma.itinerary.count({
            where: itineraryWhere,
          })
        : Promise.resolve(0),

      includeQuotations
        ? prisma.quotation.count({
            where: quotationWhere,
          })
        : Promise.resolve(0),

      includeInvoices
        ? prisma.invoice.count({
            where: invoiceWhere,
          })
        : Promise.resolve(0),
    ]);

    // 6. Format itinerary records.
    // Itinerary prices can contain different currencies.
    // Therefore, each currency is calculated separately.

    const itineraryDocuments = itineraries.map((itinerary) => {
      const currencyTotals = new Map<string, number>();

      for (const item of itinerary.priceItems) {
        const currency = item.currencyCode || "LKR";

        const lineTotal =
          Number(item.quantity) *
          Number(item.unitSellingPrice);

        currencyTotals.set(
          currency,
          (currencyTotals.get(currency) ?? 0) + lineTotal
        );
      }

      const amounts = Array.from(currencyTotals.entries()).map(
        ([currencyCode, amount]) => ({
          currencyCode,
          amount:
            Math.round(
              (amount + Number.EPSILON) * 100
            ) / 100,
        })
      );

      const customerName = [
        itinerary.customer.firstName,
        itinerary.customer.lastName,
      ]
        .filter(Boolean)
        .join(" ");

      return {
        id: itinerary.id,
        type: "ITINERARY" as const,

        reference:
          itinerary.referenceCode || itinerary.id,

        title: itinerary.title,
        destination: itinerary.destination,

        customer: {
          id: itinerary.customer.id,
          name: customerName,
          email: itinerary.customer.email,
          phone: itinerary.customer.phone,
        },

        documentDate: itinerary.startDate,
        endDate: itinerary.endDate,

        status: itinerary.status,

        amounts,

        createdAt: itinerary.createdAt,
        updatedAt: itinerary.updatedAt,

        linkedInvoice: null,
      };
    });

    // 7. Format quotation records.

    const quotationDocuments = quotations.map((quotation) => ({
      id: quotation.id,
      type: "QUOTATION" as const,

      reference: quotation.quotationNumber,

      title: `Quotation ${quotation.quotationNumber}`,
      destination: null,

      customer: {
        id: null,
        name: quotation.customerName,
        email: quotation.customerEmail,
        phone: quotation.customerPhone,
      },

      documentDate: quotation.issueDate,
      endDate: quotation.validUntil,

      status: quotation.status,

      amounts: [
        {
          currencyCode: quotation.currencyCode,
          amount: Number(quotation.totalAmount),
        },
      ],

      createdAt: quotation.createdAt,
      updatedAt: quotation.updatedAt,

      linkedInvoice: quotation.invoice,
    }));

    // 8. Format invoice records.

    const invoiceDocuments = invoices.map((invoice) => ({
      id: invoice.id,
      type: "INVOICE" as const,

      reference: invoice.invoiceNumber,

      title: `Invoice ${invoice.invoiceNumber}`,
      destination: null,

      customer: {
        id: null,
        name: invoice.customerName,
        email: invoice.customerEmail,
        phone: invoice.customerPhone,
      },

      documentDate: invoice.issueDate,
      endDate: invoice.dueDate,

      status: invoice.status,

      amounts: [
        {
          currencyCode: invoice.currencyCode,
          amount: Number(invoice.totalAmount),
        },
      ],

      totalAmount: Number(invoice.totalAmount),
      amountPaid: Number(invoice.amountPaid),
      balanceDue: Number(invoice.balanceDue),

      createdAt: invoice.createdAt,
      updatedAt: invoice.updatedAt,

      linkedInvoice: null,
    }));

    // 9. Combine and globally sort all document records.

    const combinedDocuments = [
      ...itineraryDocuments,
      ...quotationDocuments,
      ...invoiceDocuments,
    ];

    combinedDocuments.sort((a, b) => {
      const dateDifference =
        new Date(a.updatedAt).getTime() -
        new Date(b.updatedAt).getTime();

      if (dateDifference !== 0) {
        return direction === "asc"
          ? dateDifference
          : -dateDifference;
      }

      const idComparison = a.id.localeCompare(b.id);

      if (idComparison !== 0) {
        return direction === "asc"
          ? idComparison
          : -idComparison;
      }

      return a.type.localeCompare(b.type);
    });

    // 10. Apply global pagination after merging.

    const total =
      itineraryCount + quotationCount + invoiceCount;

    const totalPages = Math.ceil(total / pageSize);

    const startIndex = (page - 1) * pageSize;

    const documents = combinedDocuments.slice(
      startIndex,
      startIndex + pageSize
    );

    // 11. Return the unified document list.

    return jsonNoStore({
      documents,

      pagination: {
        page,
        pageSize,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },

      filters: {
        search,
        type,
        status,
        dateFrom: dateFromValue,
        dateTo: dateToValue,
        sort,
      },

      summary: {
        itineraries: itineraryCount,
        quotations: quotationCount,
        invoices: invoiceCount,
        total,
      },

      currentUserRole: membership.role,
      canManage: isManager(membership.role),
    });
  } catch (error) {
    console.error(
      "Dashboard documents retrieval error:",
      error
    );

    return jsonNoStore(
      {
        error: "Failed to retrieve dashboard documents.",
      },
      { status: 500 }
    );
  }
}
