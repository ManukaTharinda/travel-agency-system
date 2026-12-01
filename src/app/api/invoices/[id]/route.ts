
import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getAgencyAccess } from "@/lib/agency-access";

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

export async function GET(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    // 1. Verify authentication and selected agency membership.
    const access = await getAgencyAccess({
      headers: request.headers,
    });

    if (!access.ok) {
      return NextResponse.json(
        { error: access.error },
        {
          status: access.status,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    const { membership } = access;

    // 2. Get and validate invoice ID.
    const { id } = await params;

    if (!id || !id.trim()) {
      return NextResponse.json(
        { error: "Invoice ID is required." },
        {
          status: 400,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    // 3. Retrieve invoice belonging only to the selected agency.
    const invoice = await prisma.invoice.findFirst({
      where: {
        id,
        agencyId: membership.agencyId,
      },
      include: {
        customer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            nationality: true,
          },
        },

        items: {
          orderBy: {
            sortOrder: "asc",
          },
        },

        payments: {
          orderBy: {
            paymentDate: "desc",
          },
        },

        sourceItinerary: {
          select: {
            id: true,
            referenceCode: true,
            title: true,
            destination: true,
            startDate: true,
            endDate: true,
          },
        },

        sourceQuotation: {
          select: {
            id: true,
            quotationNumber: true,
            status: true,
          },
        },
      },
    });

    if (!invoice) {
      return NextResponse.json(
        { error: "Invoice not found." },
        {
          status: 404,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    // 4. Return invoice details and current user's role.
    return NextResponse.json(
      {
        invoice,
        currentUserRole: membership.role,
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    console.error("Invoice details retrieval error:", error);

    return NextResponse.json(
      {
        error: "Something went wrong while retrieving invoice details.",
      },
      {
        status: 500,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }
}
