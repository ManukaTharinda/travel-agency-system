
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET: Retrieve customers belonging to the active agency.
export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized. Please log in." },
        { status: 401 }
      );
    }

    const membership = await prisma.agencyMember.findFirst({
      where: {
        userId: session.user.id,
        agency: {
          status: "ACTIVE",
        },
      },
      select: {
        agencyId: true,
        role: true,
      },
    });

    if (!membership) {
      return NextResponse.json(
        { error: "No active agency membership found." },
        { status: 403 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get("search")?.trim() || "";
    const status = searchParams.get("status");

    const customers = await prisma.customer.findMany({
      where: {
        agencyId: membership.agencyId,

        ...(status === "ACTIVE" || status === "ARCHIVED"
          ? { status }
          : {}),

        ...(search
          ? {
              OR: [
                {
                  firstName: {
                    contains: search,
                    mode: "insensitive",
                  },
                },
                {
                  lastName: {
                    contains: search,
                    mode: "insensitive",
                  },
                },
                {
                  email: {
                    contains: search,
                    mode: "insensitive",
                  },
                },
                {
                  phone: {
                    contains: search,
                    mode: "insensitive",
                  },
                },
                {
                  nationality: {
                    contains: search,
                    mode: "insensitive",
                  },
                },
              ],
            }
          : {}),
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 100,
    });

    return NextResponse.json({
      customers,
      currentUserRole: membership.role,
    });
  } catch (error) {
    console.error("Get customers error:", error);

    return NextResponse.json(
      { error: "Failed to load customers." },
      { status: 500 }
    );
  }
}

// POST: Create a new customer.
// OWNER, ADMIN and STAFF can create customers.
export async function POST(request: NextRequest) {
  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized. Please log in." },
        { status: 401 }
      );
    }

    const membership = await prisma.agencyMember.findFirst({
      where: {
        userId: session.user.id,
        agency: {
          status: "ACTIVE",
        },
      },
      select: {
        agencyId: true,
        role: true,
      },
    });

    if (!membership) {
      return NextResponse.json(
        { error: "No active agency membership found." },
        { status: 403 }
      );
    }

    // All three agency roles can create customers.
    if (
      membership.role !== "OWNER" &&
      membership.role !== "ADMIN" &&
      membership.role !== "STAFF"
    ) {
      return NextResponse.json(
        { error: "You do not have permission to create customers." },
        { status: 403 }
      );
    }

    // Safely parse request body.
    let body: Record<string, unknown>;

    try {
      const parsedBody: unknown = await request.json();

      if (
        !parsedBody ||
        typeof parsedBody !== "object" ||
        Array.isArray(parsedBody)
      ) {
        return NextResponse.json(
          { error: "Invalid request body." },
          { status: 400 }
        );
      }

      body = parsedBody as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    // Extract and sanitize fields.
    const firstName =
      typeof body.firstName === "string"
        ? body.firstName.trim()
        : "";

    const lastName =
      typeof body.lastName === "string"
        ? body.lastName.trim()
        : "";

    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    const phone =
      typeof body.phone === "string"
        ? body.phone.trim()
        : "";

    const nationality =
      typeof body.nationality === "string"
        ? body.nationality.trim()
        : "";

    const notes =
      typeof body.notes === "string"
        ? body.notes.trim()
        : "";

    // Required field validation.
    if (!firstName) {
      return NextResponse.json(
        { error: "Customer first name is required." },
        { status: 400 }
      );
    }

    // Name validation.
    if (firstName.length > 100 || lastName.length > 100) {
      return NextResponse.json(
        { error: "Customer name cannot exceed 100 characters." },
        { status: 400 }
      );
    }

    // Correct email validation.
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
        { error: "Email address cannot exceed 254 characters." },
        { status: 400 }
      );
    }

    // Phone validation.
    if (phone.length > 30) {
      return NextResponse.json(
        { error: "Phone number cannot exceed 30 characters." },
        { status: 400 }
      );
    }

    // Nationality validation.
    if (nationality.length > 100) {
      return NextResponse.json(
        { error: "Nationality cannot exceed 100 characters." },
        { status: 400 }
      );
    }

    // Notes validation.
    if (notes.length > 5000) {
      return NextResponse.json(
        { error: "Notes cannot exceed 5000 characters." },
        { status: 400 }
      );
    }

    // Create customer within the authenticated agency.
    const customer = await prisma.customer.create({
      data: {
        agencyId: membership.agencyId,
        firstName,
        lastName: lastName || null,
        email: email || null,
        phone: phone || null,
        nationality: nationality || null,
        notes: notes || null,
        status: "ACTIVE",
        createdById: session.user.id,
      },
    });

    return NextResponse.json(
      {
        message: "Customer created successfully.",
        customer,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create customer error:", error);

    return NextResponse.json(
      { error: "Failed to create customer." },
      { status: 500 }
    );
  }
}
