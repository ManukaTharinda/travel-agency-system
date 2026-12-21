
import { NextResponse } from "next/server";

import { getAgencyAccess } from "@/lib/agency-access";
import { prisma } from "@/lib/prisma";

type DocumentType = "ITINERARY" | "QUOTATION";
type RecycleBinAction = "RESTORE" | "PERMANENT_DELETE";

function isManager(role: string): boolean {
  return role === "OWNER" || role === "ADMIN";
}

const RETENTION_DAYS = 30;

function getDaysRemaining(deletedAt: Date): number {
  const deletionDeadline =
    deletedAt.getTime() + RETENTION_DAYS * 24 * 60 * 60 * 1000;

  return Math.max(
    0,
    Math.ceil((deletionDeadline - Date.now()) / (24 * 60 * 60 * 1000))
  );
}

// GET — Retrieve deleted itineraries and quotations.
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

    const { membership } = access;

    if (!isManager(membership.role)) {
      return NextResponse.json(
        { error: "Only an OWNER or ADMIN can access the Recycle Bin." },
        { status: 403 }
      );
    }

    const agencyId = membership.agencyId;

    const [itineraries, quotations] = await Promise.all([
      prisma.itinerary.findMany({
        where: {
          agencyId,
          deletedAt: {
            not: null,
          },
        },
        select: {
          id: true,
          title: true,
          destination: true,
          status: true,
          deletedAt: true,
          createdAt: true,
          customer: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
          invoices: {
            select: {
              id: true,
              invoiceNumber: true,
            },
          },
        },
        orderBy: {
          deletedAt: "desc",
        },
      }),

      prisma.quotation.findMany({
        where: {
          agencyId,
          deletedAt: {
            not: null,
          },
        },
        select: {
          id: true,
          quotationNumber: true,
          status: true,
          totalAmount: true,
          currencyCode: true,
          deletedAt: true,
          createdAt: true,
          customer: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
          invoice: {
            select: {
              id: true,
              invoiceNumber: true,
            },
          },
        },
        orderBy: {
          deletedAt: "desc",
        },
      }),
    ]);

    const deletedDocuments = [
      ...itineraries.map((item) => ({
        id: item.id,
        documentType: "ITINERARY" as const,
        title: item.title,
        reference: item.title,
        destination: item.destination,
        status: item.status,
        customerName: [
          item.customer.firstName,
          item.customer.lastName,
        ]
          .filter(Boolean)
          .join(" "),
        deletedAt: item.deletedAt,
        createdAt: item.createdAt,
        daysRemaining: getDaysRemaining(item.deletedAt!),
        hasLinkedInvoice: item.invoices.length > 0,
        linkedInvoiceNumbers: item.invoices.map(
          (invoice) => invoice.invoiceNumber
        ),
      })),

      ...quotations.map((item) => ({
        id: item.id,
        documentType: "QUOTATION" as const,
        title: item.quotationNumber,
        reference: item.quotationNumber,
        destination: null,
        status: item.status,
        customerName: [
          item.customer.firstName,
          item.customer.lastName,
        ]
          .filter(Boolean)
          .join(" "),
        deletedAt: item.deletedAt,
        createdAt: item.createdAt,
        daysRemaining: getDaysRemaining(item.deletedAt!),
        hasLinkedInvoice: Boolean(item.invoice),
        linkedInvoiceNumbers: item.invoice
          ? [item.invoice.invoiceNumber]
          : [],
        totalAmount: item.totalAmount,
        currencyCode: item.currencyCode,
      })),
    ].sort(
      (a, b) =>
        new Date(b.deletedAt!).getTime() -
        new Date(a.deletedAt!).getTime()
    );

    return NextResponse.json(
      {
        documents: deletedDocuments,
        total: deletedDocuments.length,
        retentionDays: RETENTION_DAYS,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Recycle Bin retrieval error:", error);

    return NextResponse.json(
      { error: "Failed to retrieve Recycle Bin documents." },
      { status: 500 }
    );
  }
}

// PATCH — Restore or permanently delete a document.
export async function PATCH(request: Request) {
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

    const { membership } = access;

    if (!isManager(membership.role)) {
      return NextResponse.json(
        {
          error:
            "Only an OWNER or ADMIN can restore or permanently delete documents.",
        },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Invalid request data." },
        { status: 400 }
      );
    }

    const { action, documentType, documentId } = body as {
      action?: RecycleBinAction;
      documentType?: DocumentType;
      documentId?: string;
    };

    if (
      action !== "RESTORE" &&
      action !== "PERMANENT_DELETE"
    ) {
      return NextResponse.json(
        { error: "Invalid Recycle Bin action." },
        { status: 400 }
      );
    }

    if (
      documentType !== "ITINERARY" &&
      documentType !== "QUOTATION"
    ) {
      return NextResponse.json(
        { error: "Invalid document type." },
        { status: 400 }
      );
    }

    if (
      typeof documentId !== "string" ||
      !documentId.trim()
    ) {
      return NextResponse.json(
        { error: "A valid document ID is required." },
        { status: 400 }
      );
    }

    const id = documentId.trim();
    const agencyId = membership.agencyId;

    // RESTORE — Return the document to its normal location.
    if (action === "RESTORE") {
      if (documentType === "ITINERARY") {
        const result = await prisma.itinerary.updateMany({
          where: {
            id,
            agencyId,
            deletedAt: {
              not: null,
            },
          },
          data: {
            deletedAt: null,
          },
        });

        if (result.count === 0) {
          return NextResponse.json(
            { error: "Deleted itinerary not found." },
            { status: 404 }
          );
        }
      } else {
        const result = await prisma.quotation.updateMany({
          where: {
            id,
            agencyId,
            deletedAt: {
              not: null,
            },
          },
          data: {
            deletedAt: null,
          },
        });

        if (result.count === 0) {
          return NextResponse.json(
            { error: "Deleted quotation not found." },
            { status: 404 }
          );
        }
      }

      return NextResponse.json(
        {
          message: "Document restored successfully.",
          documentType,
          documentId: id,
        },
        { status: 200 }
      );
    }

    // PERMANENT DELETE — Protect all linked invoice records.
    const result = await prisma.$transaction(async (tx) => {
      if (documentType === "ITINERARY") {
        const itinerary = await tx.itinerary.findFirst({
          where: {
            id,
            agencyId,
            deletedAt: {
              not: null,
            },
          },
          select: {
            id: true,
            invoices: {
              select: {
                id: true,
                invoiceNumber: true,
              },
            },
          },
        });

        if (!itinerary) {
          return {
            success: false as const,
            reason: "NOT_FOUND" as const,
          };
        }

        if (itinerary.invoices.length > 0) {
          return {
            success: false as const,
            reason: "LINKED_INVOICE" as const,
            invoiceNumbers: itinerary.invoices.map(
              (invoice) => invoice.invoiceNumber
            ),
          };
        }

        await tx.itinerary.delete({
          where: {
            id: itinerary.id,
          },
        });

        return {
          success: true as const,
        };
      }

      const quotation = await tx.quotation.findFirst({
        where: {
          id,
          agencyId,
          deletedAt: {
            not: null,
          },
        },
        select: {
          id: true,
          invoice: {
            select: {
              id: true,
              invoiceNumber: true,
            },
          },
        },
      });

      if (!quotation) {
        return {
          success: false as const,
          reason: "NOT_FOUND" as const,
        };
      }

      if (quotation.invoice) {
        return {
          success: false as const,
          reason: "LINKED_INVOICE" as const,
          invoiceNumbers: [quotation.invoice.invoiceNumber],
        };
      }

      await tx.quotation.delete({
        where: {
          id: quotation.id,
        },
      });

      return {
        success: true as const,
      };
    });

    if (!result.success) {
      if (result.reason === "NOT_FOUND") {
        return NextResponse.json(
          { error: "Deleted document not found." },
          { status: 404 }
        );
      }

      return NextResponse.json(
        {
          error:
            "This document cannot be permanently deleted because it is linked to an invoice. The invoice and its payment records must be preserved.",
          linkedInvoiceNumbers: result.invoiceNumbers,
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        message: "Document permanently deleted.",
        documentType,
        documentId: id,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Recycle Bin action error:", error);

    return NextResponse.json(
      { error: "Failed to process the Recycle Bin action." },
      { status: 500 }
    );
  }
}
