
import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { getAgencyAccess } from "@/lib/agency-access";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  await connection();

  try {
    // Authenticate the user and resolve the selected agency.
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
    const agencyId = membership.agencyId;

    // Load active customers and selected agency settings.
    const [customers, agency] = await Promise.all([
      prisma.customer.findMany({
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
      }),

      prisma.agency.findUnique({
        where: {
          id: agencyId,
        },
        select: {
          id: true,
          name: true,
          legalName: true,
          email: true,
          phone: true,
          website: true,
          logoUrl: true,
          addressLine1: true,
          addressLine2: true,
          city: true,
          postalCode: true,
          country: true,
          currencyCode: true,
          documentSettings: {
            select: {
              primaryColor: true,
              secondaryColor: true,
              accentColor: true,
              fontFamily: true,
              logoUrl: true,
              headerImageUrl: true,
              footerImageUrl: true,
              itineraryTemplateId: true,
              itineraryShowLogo: true,
              itineraryShowFooter: true,
              footerText: true,
            },
          },
        },
      }),
    ]);

    if (!agency) {
      return NextResponse.json(
        { error: "Agency information not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        customers,
        agency,
        currentUserRole: membership.role,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Itinerary form options error:", error);

    return NextResponse.json(
      { error: "Failed to load itinerary form options." },
      { status: 500 }
    );
  }
}
