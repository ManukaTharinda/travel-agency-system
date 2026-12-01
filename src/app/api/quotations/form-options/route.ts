
import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";

import { prisma } from "@/lib/prisma";
import { getAgencyAccess } from "@/lib/agency-access";

export async function GET(request: NextRequest) {
  // Prevent static prerendering before accessing request-specific data.
  await connection();

  try {
    // 1. Authenticate user and verify selected agency membership.
    const access = await getAgencyAccess({
      headers: request.headers,
    });

    if (!access.ok) {
      return NextResponse.json(
        { error: access.error },
        {
          status: access.status,
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    const { membership } = access;
    const agencyId = membership.agencyId;

    // 2. Retrieve active customers belonging to the selected agency.
    const customers = await prisma.customer.findMany({
      where: {
        agencyId,
        status: "ACTIVE",
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        nationality: true,
      },
      orderBy: {
        firstName: "asc",
      },
    });

    // 3. Retrieve itineraries belonging to the selected agency.
    const itineraries = await prisma.itinerary.findMany({
      where: {
        agencyId,
      },
      select: {
        id: true,
        customerId: true,
        referenceCode: true,
        title: true,
        destination: true,
        startDate: true,
        endDate: true,
        adults: true,
        children: true,
        infants: true,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 200,
    });

    // 4. Return form options without caching agency-specific data.
    return NextResponse.json(
      {
        customers,
        itineraries,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Quotation form options error:", error);

    return NextResponse.json(
      {
        error:
          "Something went wrong while loading quotation form options.",
      },
      {
        status: 500,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  }
}
