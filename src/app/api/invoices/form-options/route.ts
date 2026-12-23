
import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";

import { prisma } from "@/lib/prisma";
import { getAgencyAccess } from "@/lib/agency-access";

const noStoreHeaders = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

export async function GET(request: NextRequest) {
  await connection();

  try {
    // 1. Get the currently selected and verified agency.
    const access = await getAgencyAccess({
      headers: request.headers,
    });

    if (!access.ok) {
      return NextResponse.json(
        { error: access.error },
        { status: access.status, headers: noStoreHeaders }
      );
    }

    const { membership } = access;
    const agencyId = membership.agencyId;

    // 2. Load the selected agency and its billing/document settings.
    const agency = await prisma.agency.findFirst({
      where: {
        id: agencyId,
        status: "ACTIVE",
      },
      include: {
        billingSettings: true,
        documentSettings: true,
      },
    });

    if (!agency) {
      return NextResponse.json(
        { error: "Selected agency could not be found." },
        { status: 404, headers: noStoreHeaders }
      );
    }

    // 3. Load active customers belonging to this agency.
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

    // 4. Load itineraries belonging to this agency.
    const itineraries = await prisma.itinerary.findMany({
      where: {
        agencyId,
        deletedAt: null,
      },
      select: {
        id: true,
        title: true,
        referenceCode: true,
        destination: true,
        customerId: true,
        startDate: true,
        endDate: true,
        customer: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 200,
    });

    // 5. Prepare the agency address.
    const agencyAddress = [
      agency.addressLine1,
      agency.addressLine2,
      agency.city,
      agency.postalCode,
      agency.country,
    ]
      .filter(Boolean)
      .join(", ");

    const billingSettings = agency.billingSettings;

    // 6. Return invoice form options.
    return NextResponse.json(
      {
        customers,
        itineraries,

        agency: {
          id: agency.id,
          name: agency.name,
          legalName: agency.legalName,
          email: agency.email,
          phone: agency.phone,
          website: agency.website,
          address: agencyAddress,
          logoUrl:
            agency.documentSettings?.logoUrl || agency.logoUrl,
          currencyCode: agency.currencyCode,
          invoicePrefix: agency.invoicePrefix,
          nextInvoiceNumber: agency.nextInvoiceNumber,
        },

        billingSettings: billingSettings
          ? {
              bankName: billingSettings.bankName,
              bankBranch: billingSettings.bankBranch,
              accountName: billingSettings.accountName,
              accountNumber: billingSettings.accountNumber,
              swiftCode: billingSettings.swiftCode,
              paymentInstructions:
                billingSettings.paymentInstructions,
              defaultPaymentTerms:
                billingSettings.defaultPaymentTerms,
              defaultTaxRate: Number(
                billingSettings.defaultTaxRate
              ),
              taxRegistrationNumber:
                billingSettings.taxRegistrationNumber,
            }
          : {
              bankName: null,
              bankBranch: null,
              accountName: null,
              accountNumber: null,
              swiftCode: null,
              paymentInstructions: null,
              defaultPaymentTerms: null,
              defaultTaxRate: 0,
              taxRegistrationNumber: null,
            },
      },
      {
        status: 200,
        headers: noStoreHeaders,
      }
    );
  } catch (error) {
    console.error("Invoice form options error:", error);

    return NextResponse.json(
      { error: "Failed to load invoice form information." },
      { status: 500, headers: noStoreHeaders }
    );
  }
}
