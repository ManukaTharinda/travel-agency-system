
import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getAgencyAccess } from "@/lib/agency-access";

const ITEM_TYPES = [
  "ACCOMMODATION",
  "ACTIVITY",
  "TRANSPORT",
  "MEAL",
  "OTHER",
] as const;

function parseDate(value: unknown): Date | null {
  if (typeof value !== "string" || !value.trim()) return null;

  const date = new Date(`${value}T00:00:00.000Z`);

  if (Number.isNaN(date.getTime())) return null;

  return date;
}

function optionalString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  return value.trim() || null;
}

// Generate a unique itinerary reference code.
function generateReferenceCode(): string {
  const year = new Date().getFullYear();

  const uniquePart = randomUUID()
    .replace(/-/g, "")
    .slice(0, 12)
    .toUpperCase();

  return `IT-${year}-${uniquePart}`;
}

// GET: List itineraries belonging to the selected agency.
export async function GET(request: NextRequest) {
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

    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get("search")?.trim();
    const status = searchParams.get("status");

    const validStatuses = [
      "DRAFT",
      "READY",
      "SENT",
      "CONFIRMED",
      "CANCELLED",
    ] as const;

    const itineraries = await prisma.itinerary.findMany({
      where: {
        agencyId: membership.agencyId,
        deletedAt: null,

        ...(status &&
        validStatuses.includes(
          status as (typeof validStatuses)[number]
        )
          ? {
              status: status as (typeof validStatuses)[number],
            }
          : {}),

        ...(search
          ? {
              OR: [
                {
                  title: {
                    contains: search,
                    mode: "insensitive" as const,
                  },
                },
                {
                  destination: {
                    contains: search,
                    mode: "insensitive" as const,
                  },
                },
                {
                  referenceCode: {
                    contains: search,
                    mode: "insensitive" as const,
                  },
                },
                {
                  customer: {
                    firstName: {
                      contains: search,
                      mode: "insensitive" as const,
                    },
                  },
                },
                {
                  customer: {
                    lastName: {
                      contains: search,
                      mode: "insensitive" as const,
                    },
                  },
                },
              ],
            }
          : {}),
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

        days: {
          orderBy: {
            dayNumber: "asc",
          },
          include: {
            items: {
              orderBy: {
                sortOrder: "asc",
              },
            },
          },
        },

        priceItems: true,

        _count: {
          select: {
            days: true,
          },
        },
      },

      orderBy: {
        updatedAt: "desc",
      },

      take: 100,
    });

    return NextResponse.json(
      {
        itineraries,
        currentUserRole: membership.role,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Get itineraries error:", error);

    return NextResponse.json(
      { error: "Failed to load itineraries." },
      { status: 500 }
    );
  }
}

// POST: Create a new itinerary with its daily activities.
export async function POST(request: NextRequest) {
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

    // OWNER, ADMIN and STAFF can create itineraries.
    if (!["OWNER", "ADMIN", "STAFF"].includes(membership.role)) {
      return NextResponse.json(
        {
          error: "You do not have permission to create itineraries.",
        },
        { status: 403 }
      );
    }

    let body: any;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 }
      );
    }

    const {
      customerId,
      title,
      destination,
      startDate,
      endDate,
      adults,
      children,
      infants,
      description,
      inclusions,
      exclusions,
      notes,
      days,
    } = body;

    // Validate required information.
    if (
      typeof customerId !== "string" ||
      !customerId.trim() ||
      typeof title !== "string" ||
      !title.trim()
    ) {
      return NextResponse.json(
        { error: "Customer and itinerary title are required." },
        { status: 400 }
      );
    }

    if (title.trim().length > 200) {
      return NextResponse.json(
        { error: "Itinerary title is too long." },
        { status: 400 }
      );
    }

    const parsedStartDate = parseDate(startDate);
    const parsedEndDate = parseDate(endDate);

    if (!parsedStartDate || !parsedEndDate) {
      return NextResponse.json(
        { error: "Please provide valid travel dates." },
        { status: 400 }
      );
    }

    if (parsedEndDate < parsedStartDate) {
      return NextResponse.json(
        { error: "End date cannot be before start date." },
        { status: 400 }
      );
    }

    const guestCounts = {
      adults: adults ?? 1,
      children: children ?? 0,
      infants: infants ?? 0,
    };

    if (
      !Number.isInteger(guestCounts.adults) ||
      !Number.isInteger(guestCounts.children) ||
      !Number.isInteger(guestCounts.infants) ||
      guestCounts.adults < 1 ||
      guestCounts.children < 0 ||
      guestCounts.infants < 0
    ) {
      return NextResponse.json(
        { error: "Please provide valid guest numbers." },
        { status: 400 }
      );
    }

    // Verify that the customer belongs to the selected agency.
    const customer = await prisma.customer.findFirst({
      where: {
        id: customerId.trim(),
        agencyId: membership.agencyId,
        status: "ACTIVE",
      },
      select: {
        id: true,
      },
    });

    if (!customer) {
      return NextResponse.json(
        { error: "The selected customer was not found." },
        { status: 404 }
      );
    }

    // Validate daily itinerary information.
    if (days !== undefined && !Array.isArray(days)) {
      return NextResponse.json(
        { error: "Invalid itinerary days." },
        { status: 400 }
      );
    }

    const itineraryDays = days ?? [];

    if (itineraryDays.length > 100) {
      return NextResponse.json(
        { error: "An itinerary cannot contain more than 100 days." },
        { status: 400 }
      );
    }

    const usedDayNumbers = new Set<number>();

    for (const day of itineraryDays) {
      if (!day || typeof day !== "object" || Array.isArray(day)) {
        return NextResponse.json(
          { error: "Invalid itinerary day information." },
          { status: 400 }
        );
      }

      if (
        !Number.isInteger(day.dayNumber) ||
        day.dayNumber < 1 ||
        usedDayNumbers.has(day.dayNumber)
      ) {
        return NextResponse.json(
          {
            error:
              "Each itinerary day must have a unique positive day number.",
          },
          { status: 400 }
        );
      }

      usedDayNumbers.add(day.dayNumber);

      if (day.items !== undefined && !Array.isArray(day.items)) {
        return NextResponse.json(
          { error: `Invalid activities for day ${day.dayNumber}.` },
          { status: 400 }
        );
      }

      if ((day.items ?? []).length > 100) {
        return NextResponse.json(
          {
            error: `Too many activities for day ${day.dayNumber}.`,
          },
          { status: 400 }
        );
      }

      for (const item of day.items ?? []) {
        if (
          !item ||
          typeof item !== "object" ||
          Array.isArray(item) ||
          typeof item.title !== "string" ||
          !item.title.trim() ||
          !ITEM_TYPES.includes(item.type)
        ) {
          return NextResponse.json(
            {
              error: `Each activity on day ${day.dayNumber} needs a title and valid type.`,
            },
            { status: 400 }
          );
        }
      }
    }

    // Generate the reference code on the server.
    // The client cannot choose or override this value.
    const referenceCode = generateReferenceCode();

    // Create the itinerary and all its days and activities together.
    const itinerary = await prisma.itinerary.create({
      data: {
        agencyId: membership.agencyId,
        customerId: customer.id,

        referenceCode,
        title: title.trim(),
        destination: optionalString(destination),

        startDate: parsedStartDate,
        endDate: parsedEndDate,

        adults: guestCounts.adults,
        children: guestCounts.children,
        infants: guestCounts.infants,

        description: optionalString(description),
        inclusions: optionalString(inclusions),
        exclusions: optionalString(exclusions),
        notes: optionalString(notes),

        status: "DRAFT",

        days: {
          create: itineraryDays.map((day: {
            dayNumber: number;
            date?: string;
            title?: string;
            description?: string;
            accommodation?: string;
            items?: Array<{
              type: string;
              title: string;
              description?: string;
              location?: string;
              startTime?: string;
              endTime?: string;
              supplierName?: string;
            }>;
          }) => {
            const dayDate =
              parseDate(day.date) ??
              new Date(
                parsedStartDate.getTime() +
                  (day.dayNumber - 1) * 24 * 60 * 60 * 1000
              );

            return {
              dayNumber: day.dayNumber,
              date: dayDate,
              title: optionalString(day.title),
              description: optionalString(day.description),
              accommodation: optionalString(day.accommodation),

              items: {
                create: (day.items ?? []).map((item, index) => ({
                  type: item.type as
                    | "ACCOMMODATION"
                    | "ACTIVITY"
                    | "TRANSPORT"
                    | "MEAL"
                    | "OTHER",
                  title: item.title.trim(),
                  description: optionalString(item.description),
                  location: optionalString(item.location),
                  startTime: optionalString(item.startTime),
                  endTime: optionalString(item.endTime),
                  supplierName: optionalString(item.supplierName),
                  sortOrder: index,
                })),
              },
            };
          }),
        },
      },

      include: {
        customer: true,
        days: {
          orderBy: {
            dayNumber: "asc",
          },
          include: {
            items: {
              orderBy: {
                sortOrder: "asc",
              },
            },
          },
        },
      },
    });

    return NextResponse.json(
      {
        message: "Itinerary created successfully.",
        itinerary,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create itinerary error:", error);

    return NextResponse.json(
      { error: "Failed to create itinerary." },
      { status: 500 }
    );
  }
}
