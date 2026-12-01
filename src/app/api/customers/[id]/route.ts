
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAgencyAccess } from "@/lib/agency-access";

type RouteContext = {
  params: Promise<{ id: string }>;
};

type CustomerUpdateData = {
  firstName?: string;
  lastName?: string | null;
  email?: string | null;
  phone?: string | null;
  nationality?: string | null;
  notes?: string | null;
  status?: "ACTIVE" | "ARCHIVED";
};

// Get the authenticated user's selected agency membership.
async function getMembership(request: NextRequest) {
  const access = await getAgencyAccess({
    headers: request.headers,
  });

  if (!access.ok) {
    return {
      error: NextResponse.json(
        { error: access.error },
        { status: access.status }
      ),
    };
  }

  return {
    session: access.session,
    membership: access.membership,
  };
}

// Safely parse request JSON.
async function parseRequestBody(request: NextRequest) {
  try {
    const body: unknown = await request.json();

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return {
        error: "Invalid request body.",
      };
    }

    return {
      body: body as Record<string, unknown>,
    };
  } catch {
    return {
      error: "Invalid JSON request body.",
    };
  }
}

// GET: Retrieve one customer and their related records.
export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const result = await getMembership(request);

    if ("error" in result) {
      return result.error;
    }

    const { membership } = result;
    const { id } = await context.params;

    const customer = await prisma.customer.findFirst({
      where: {
        id,
        agencyId: membership.agencyId,
      },
      include: {
        itineraries: {
          select: {
            id: true,
            referenceCode: true,
            title: true,
            destination: true,
            startDate: true,
            endDate: true,
            status: true,
          },
          orderBy: {
            createdAt: "desc",
          },
        },

        invoices: {
          select: {
            id: true,
            invoiceNumber: true,
            status: true,
            issueDate: true,
            dueDate: true,
            currencyCode: true,
            totalAmount: true,
            amountPaid: true,
            balanceDue: true,
          },
          orderBy: {
            createdAt: "desc",
          },
        },

        quotations: {
          select: {
            id: true,
            quotationNumber: true,
            status: true,
            issueDate: true,
            validUntil: true,
            currencyCode: true,
            totalAmount: true,
          },
          orderBy: {
            createdAt: "desc",
          },
        },
      },
    });

    if (!customer) {
      return NextResponse.json(
        { error: "Customer not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        customer,
        currentUserRole: membership.role,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Get customer details error:", error);

    return NextResponse.json(
      { error: "Failed to load customer details." },
      { status: 500 }
    );
  }
}

// PATCH: Update customer information or restore an archived customer.
// OWNER and ADMIN only.
export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const result = await getMembership(request);

    if ("error" in result) {
      return result.error;
    }

    const { membership } = result;

    if (
      membership.role !== "OWNER" &&
      membership.role !== "ADMIN"
    ) {
      return NextResponse.json(
        {
          error: "You do not have permission to update customers.",
        },
        { status: 403 }
      );
    }

    const { id } = await context.params;

    // Verify the customer belongs to the selected agency.
    const existingCustomer = await prisma.customer.findFirst({
      where: {
        id,
        agencyId: membership.agencyId,
      },
      select: {
        id: true,
      },
    });

    if (!existingCustomer) {
      return NextResponse.json(
        { error: "Customer not found." },
        { status: 404 }
      );
    }

    const parsed = await parseRequestBody(request);

    if ("error" in parsed) {
      return NextResponse.json(
        { error: parsed.error },
        { status: 400 }
      );
    }

    const body = parsed.body;
    const data: CustomerUpdateData = {};

    // First name
    if (body.firstName !== undefined) {
      if (
        typeof body.firstName !== "string" ||
        !body.firstName.trim()
      ) {
        return NextResponse.json(
          { error: "Customer first name is required." },
          { status: 400 }
        );
      }

      const firstName = body.firstName.trim();

      if (firstName.length > 100) {
        return NextResponse.json(
          { error: "Customer first name is too long." },
          { status: 400 }
        );
      }

      data.firstName = firstName;
    }

    // Last name
    if (body.lastName !== undefined) {
      if (
        body.lastName !== null &&
        typeof body.lastName !== "string"
      ) {
        return NextResponse.json(
          { error: "Invalid last name." },
          { status: 400 }
        );
      }

      const lastName =
        typeof body.lastName === "string"
          ? body.lastName.trim()
          : "";

      if (lastName.length > 100) {
        return NextResponse.json(
          { error: "Customer last name is too long." },
          { status: 400 }
        );
      }

      data.lastName = lastName || null;
    }

    // Email
    if (body.email !== undefined) {
      if (
        body.email !== null &&
        typeof body.email !== "string"
      ) {
        return NextResponse.json(
          { error: "Invalid email address." },
          { status: 400 }
        );
      }

      const email =
        typeof body.email === "string"
          ? body.email.trim().toLowerCase()
          : "";

      if (
        email &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      ) {
        return NextResponse.json(
          { error: "Please provide a valid email address." },
          { status: 400 }
        );
      }

      if (email.length > 254) {
        return NextResponse.json(
          { error: "Email address is too long." },
          { status: 400 }
        );
      }

      data.email = email || null;
    }

    // Phone
    if (body.phone !== undefined) {
      if (
        body.phone !== null &&
        typeof body.phone !== "string"
      ) {
        return NextResponse.json(
          { error: "Invalid phone number." },
          { status: 400 }
        );
      }

      const phone =
        typeof body.phone === "string"
          ? body.phone.trim()
          : "";

      if (phone.length > 30) {
        return NextResponse.json(
          { error: "Phone number is too long." },
          { status: 400 }
        );
      }

      data.phone = phone || null;
    }

    // Nationality
    if (body.nationality !== undefined) {
      if (
        body.nationality !== null &&
        typeof body.nationality !== "string"
      ) {
        return NextResponse.json(
          { error: "Invalid nationality." },
          { status: 400 }
        );
      }

      const nationality =
        typeof body.nationality === "string"
          ? body.nationality.trim()
          : "";

      if (nationality.length > 100) {
        return NextResponse.json(
          { error: "Nationality is too long." },
          { status: 400 }
        );
      }

      data.nationality = nationality || null;
    }

    // Notes
    if (body.notes !== undefined) {
      if (
        body.notes !== null &&
        typeof body.notes !== "string"
      ) {
        return NextResponse.json(
          { error: "Invalid customer notes." },
          { status: 400 }
        );
      }

      const notes =
        typeof body.notes === "string"
          ? body.notes.trim()
          : "";

      if (notes.length > 5000) {
        return NextResponse.json(
          { error: "Customer notes are too long." },
          { status: 400 }
        );
      }

      data.notes = notes || null;
    }

    // Customer status: ACTIVE or ARCHIVED.
    if (body.status !== undefined) {
      if (
        body.status !== "ACTIVE" &&
        body.status !== "ARCHIVED"
      ) {
        return NextResponse.json(
          { error: "Invalid customer status." },
          { status: 400 }
        );
      }

      data.status = body.status;
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { error: "No valid customer changes provided." },
        { status: 400 }
      );
    }

    // Enforce agency ownership in the actual update query.
    const updateResult = await prisma.customer.updateMany({
      where: {
        id,
        agencyId: membership.agencyId,
      },
      data,
    });

    if (updateResult.count === 0) {
      return NextResponse.json(
        { error: "Customer not found." },
        { status: 404 }
      );
    }

    const customer = await prisma.customer.findFirst({
      where: {
        id,
        agencyId: membership.agencyId,
      },
    });

    return NextResponse.json(
      {
        message:
          data.status === "ACTIVE"
            ? "Customer restored successfully."
            : data.status === "ARCHIVED"
              ? "Customer archived successfully."
              : "Customer updated successfully.",
        customer,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Update customer error:", error);

    return NextResponse.json(
      { error: "Failed to update customer." },
      { status: 500 }
    );
  }
}

// DELETE: Archive a customer instead of permanently deleting records.
// OWNER and ADMIN only.
export async function DELETE(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const result = await getMembership(request);

    if ("error" in result) {
      return result.error;
    }

    const { membership } = result;

    if (
      membership.role !== "OWNER" &&
      membership.role !== "ADMIN"
    ) {
      return NextResponse.json(
        {
          error: "You do not have permission to archive customers.",
        },
        { status: 403 }
      );
    }

    const { id } = await context.params;

    // Agency-scoped soft archive.
    const updateResult = await prisma.customer.updateMany({
      where: {
        id,
        agencyId: membership.agencyId,
      },
      data: {
        status: "ARCHIVED",
      },
    });

    if (updateResult.count === 0) {
      return NextResponse.json(
        { error: "Customer not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        message: "Customer archived successfully.",
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Archive customer error:", error);

    return NextResponse.json(
      { error: "Failed to archive customer." },
      { status: 500 }
    );
  }
}
