
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAgencyAccess } from "@/lib/agency-access";

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

const ITEM_TYPES = [
  "ACCOMMODATION",
  "ACTIVITY",
  "TRANSPORT",
  "MEAL",
  "OTHER",
] as const;

function optionalString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  return value.trim() || null;
}

function parseDate(value: unknown): Date | null {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date;
}

async function parseRequestBody(request: NextRequest) {
  try {
    const body: unknown = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return { error: "Invalid request data." };
    }

    return { body: body as Record<string, any> };
  } catch {
    return { error: "Invalid JSON request body." };
  }
}

// GET: View an individual itinerary.
export async function GET(
  request: NextRequest,
  context: RouteContext
) {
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
    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        { error: "Itinerary ID is required." },
        { status: 400 }
      );
    }

    const itinerary = await prisma.itinerary.findFirst({
      where: {
        id,
        agencyId: membership.agencyId,
        deletedAt: null,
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
      },
    });

    if (!itinerary) {
      return NextResponse.json(
        { error: "Itinerary not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        itinerary,
        currentUserRole: membership.role,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Get itinerary details error:", error);

    return NextResponse.json(
      { error: "Failed to load itinerary details." },
      { status: 500 }
    );
  }
}

// PATCH: Update an itinerary.
// Only OWNER and ADMIN can update itineraries.
export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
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

    if (!["OWNER", "ADMIN"].includes(membership.role)) {
      return NextResponse.json(
        { error: "You do not have permission to edit itineraries." },
        { status: 403 }
      );
    }

    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        { error: "Itinerary ID is required." },
        { status: 400 }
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

    // Verify that the itinerary belongs to the selected agency.
    const existingItinerary = await prisma.itinerary.findFirst({
      where: {
        id,
        agencyId: membership.agencyId,
        deletedAt: null,
      },
      select: {
        id: true,
        startDate: true,
        endDate: true,
      },
    });

    if (!existingItinerary) {
      return NextResponse.json(
        { error: "Itinerary not found." },
        { status: 404 }
      );
    }
// Move itinerary to Recycle Bin.
// Only OWNER and ADMIN can perform this action.
if (body.action === "MOVE_TO_BIN") {
  const result = await prisma.itinerary.updateMany({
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
      { error: "Active itinerary not found." },
      { status: 404 }
    );
  }

  return NextResponse.json(
    {
      message: "Itinerary moved to Recycle Bin.",
      deletedAt: new Date().toISOString(),
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
        // Handle itinerary status updates separately from itinerary editing.
    if (body.action === "SET_STATUS") {
      const allowedStatuses = [
        "DRAFT",
        "READY",
        "SENT",
        "CONFIRMED",
        "CANCELLED",
      ] as const;

      if (
        typeof body.status !== "string" ||
        !allowedStatuses.includes(
          body.status as (typeof allowedStatuses)[number]
        )
      ) {
        return NextResponse.json(
          { error: "Please provide a valid itinerary status." },
          { status: 400 }
        );
      }

      const updatedItinerary = await prisma.itinerary.updateMany({
        where: {
          id,
          agencyId: membership.agencyId,
          deletedAt: null,
        },
        data: {
          status: body.status as (typeof allowedStatuses)[number],
        },
      });

      if (updatedItinerary.count === 0) {
        return NextResponse.json(
          { error: "Itinerary not found." },
          { status: 404 }
        );
      }

      return NextResponse.json(
        {
          message: "Itinerary status updated successfully.",
          status: body.status,
        },
        {
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    // Validate title.
    if (
      body.title !== undefined &&
      (
        typeof body.title !== "string" ||
        !body.title.trim() ||
        body.title.trim().length > 200
      )
    ) {
      return NextResponse.json(
        { error: "Please provide a valid itinerary title." },
        { status: 400 }
      );
    }

    // Validate customer.
    if (
      body.customerId !== undefined &&
      (
        typeof body.customerId !== "string" ||
        !body.customerId.trim()
      )
    ) {
      return NextResponse.json(
        { error: "A valid customer is required." },
        { status: 400 }
      );
    }

    if (body.customerId !== undefined) {
      const customer = await prisma.customer.findFirst({
        where: {
          id: body.customerId.trim(),
          agencyId: membership.agencyId,
          status: "ACTIVE",
        },
        select: {
          id: true,
        },
      });

      if (!customer) {
        return NextResponse.json(
          {
            error: "Selected customer was not found or is inactive.",
          },
          { status: 400 }
        );
      }
    }

    // Validate dates when supplied.
    let startDate: Date | undefined;
    let endDate: Date | undefined;

    if (body.startDate !== undefined) {
      startDate = parseDate(body.startDate) ?? undefined;

      if (!startDate) {
        return NextResponse.json(
          { error: "Please provide a valid start date." },
          { status: 400 }
        );
      }
    }

    if (body.endDate !== undefined) {
      endDate = parseDate(body.endDate) ?? undefined;

      if (!endDate) {
        return NextResponse.json(
          { error: "Please provide a valid end date." },
          { status: 400 }
        );
      }
    }

    const effectiveStartDate =
      startDate ?? existingItinerary.startDate;

    const effectiveEndDate =
      endDate ?? existingItinerary.endDate;

    if (effectiveEndDate < effectiveStartDate) {
      return NextResponse.json(
        { error: "End date cannot be before start date." },
        { status: 400 }
      );
    }

    const updateData: Record<string, any> = {};

    if (body.customerId !== undefined) {
      updateData.customerId = body.customerId.trim();
    }

    if (body.referenceCode !== undefined) {
      if (
        body.referenceCode !== null &&
        typeof body.referenceCode !== "string"
      ) {
        return NextResponse.json(
          { error: "Invalid reference code." },
          { status: 400 }
        );
      }

      updateData.referenceCode = optionalString(body.referenceCode);
    }

    if (body.title !== undefined) {
      updateData.title = body.title.trim();
    }

    if (body.destination !== undefined) {
      if (
        body.destination !== null &&
        typeof body.destination !== "string"
      ) {
        return NextResponse.json(
          { error: "Invalid destination." },
          { status: 400 }
        );
      }

      updateData.destination = optionalString(body.destination);
    }

    if (startDate) {
      updateData.startDate = startDate;
    }

    if (endDate) {
      updateData.endDate = endDate;
    }

    // Validate guest numbers.
    for (const field of ["adults", "children", "infants"] as const) {
      if (body[field] !== undefined) {
        const value = body[field];

        if (
          !Number.isInteger(value) ||
          (field === "adults" ? value < 1 : value < 0)
        ) {
          return NextResponse.json(
            { error: `Invalid ${field} guest count.` },
            { status: 400 }
          );
        }

        updateData[field] = value;
      }
    }

    // Validate optional text fields.
    const textFields = [
      "description",
      "inclusions",
      "exclusions",
      "notes",
    ] as const;

    for (const field of textFields) {
      if (body[field] !== undefined) {
        if (
          body[field] !== null &&
          typeof body[field] !== "string"
        ) {
          return NextResponse.json(
            { error: `Invalid ${field} value.` },
            { status: 400 }
          );
        }

        if (
          typeof body[field] === "string" &&
          body[field].length > 10000
        ) {
          return NextResponse.json(
            { error: `${field} is too long.` },
            { status: 400 }
          );
        }

        updateData[field] = optionalString(body[field]);
      }
    }

    // Validate daily itinerary information before starting the transaction.
    if (body.days !== undefined) {
      if (!Array.isArray(body.days) || body.days.length > 100) {
        return NextResponse.json(
          { error: "Invalid daily itinerary data." },
          { status: 400 }
        );
      }

      const usedDayNumbers = new Set<number>();

      for (const day of body.days) {
        if (!day || typeof day !== "object" || Array.isArray(day)) {
          return NextResponse.json(
            { error: "Invalid daily itinerary data." },
            { status: 400 }
          );
        }

        const dayNumber = day.dayNumber;

        if (
          !Number.isInteger(dayNumber) ||
          dayNumber < 1 ||
          usedDayNumbers.has(dayNumber)
        ) {
          return NextResponse.json(
            {
              error:
                "Each itinerary day must have a unique positive day number.",
            },
            { status: 400 }
          );
        }

        usedDayNumbers.add(dayNumber);

        if (
          day.items !== undefined &&
          (
            !Array.isArray(day.items) ||
            day.items.length > 100
          )
        ) {
          return NextResponse.json(
            { error: `Invalid activities for day ${dayNumber}.` },
            { status: 400 }
          );
        }

        if (day.date !== undefined && day.date !== null && day.date !== "") {
          if (!parseDate(day.date)) {
            return NextResponse.json(
              { error: `Invalid date for day ${dayNumber}.` },
              { status: 400 }
            );
          }
        }

        for (const item of day.items ?? []) {
          if (
            !item ||
            typeof item !== "object" ||
            Array.isArray(item) ||
            typeof item.title !== "string" ||
            !item.title.trim() ||
            item.title.trim().length > 200 ||
            !ITEM_TYPES.includes(item.type)
          ) {
            return NextResponse.json(
              {
                error: `Invalid activity information for day ${dayNumber}.`,
              },
              { status: 400 }
            );
          }
        }
      }
    }

    // Update itinerary and daily schedule in one transaction.
    const updatedItinerary = await prisma.$transaction(async (tx) => {
      // Recheck agency ownership inside the transaction.
      const itineraryExists = await tx.itinerary.findFirst({
        where: {
          id,
          agencyId: membership.agencyId,
          deletedAt: null,
        },
        select: {
          id: true,
        },
      });

      if (!itineraryExists) {
        throw new Error("ITINERARY_NOT_FOUND");
      }

      if (body.days !== undefined) {
        const existingDays = await tx.itineraryDay.findMany({
          where: {
            itineraryId: id,
          },
          select: {
            id: true,
          },
        });

        if (existingDays.length > 0) {
          await tx.itineraryItem.deleteMany({
            where: {
              itineraryDayId: {
                in: existingDays.map((day) => day.id),
              },
            },
          });
        }

        await tx.itineraryDay.deleteMany({
          where: {
            itineraryId: id,
          },
        });

        updateData.days = {
          create: body.days.map((day: any) => ({
            dayNumber: day.dayNumber,
            date: day.date
              ? parseDate(day.date)
              : new Date(
                  effectiveStartDate.getTime() +
                    (day.dayNumber - 1) * 24 * 60 * 60 * 1000
                ),
            title: optionalString(day.title),
            description: optionalString(day.description),
            accommodation: optionalString(day.accommodation),
            items: {
              create: (day.items ?? []).map(
                (item: any, itemIndex: number) => ({
                  type: item.type,
                  title: item.title.trim(),
                  description: optionalString(item.description),
                  location: optionalString(item.location),
                  startTime: optionalString(item.startTime),
                  endTime: optionalString(item.endTime),
                  supplierName: optionalString(item.supplierName),
                  sortOrder: item.sortOrder ?? itemIndex,
                })
              ),
            },
          })),
        };
      }

      return tx.itinerary.update({
        where: {
          id,
        },
        data: updateData,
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
          priceItems: true,
        },
      });
    });

    return NextResponse.json(
      {
        message: "Itinerary updated successfully.",
        itinerary: updatedItinerary,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "ITINERARY_NOT_FOUND") {
        return NextResponse.json(
          { error: "Itinerary not found." },
          { status: 404 }
        );
      }
    }

    console.error("Update itinerary error:", error);

    return NextResponse.json(
      { error: "Failed to update itinerary." },
      { status: 500 }
    );
  }
}

// DELETE: Cancel an itinerary instead of permanently deleting it.
// Only OWNER and ADMIN can cancel itineraries.
export async function DELETE(
  request: NextRequest,
  context: RouteContext
) {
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

    if (!["OWNER", "ADMIN"].includes(membership.role)) {
      return NextResponse.json(
        {
          error: "You do not have permission to cancel itineraries.",
        },
        { status: 403 }
      );
    }

    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        { error: "Itinerary ID is required." },
        { status: 400 }
      );
    }

    const result = await prisma.itinerary.updateMany({
      where: {
        id,
        agencyId: membership.agencyId,
        deletedAt: null,
      },
      data: {
        status: "CANCELLED",
      },
    });

    if (result.count === 0) {
      return NextResponse.json(
        { error: "Itinerary not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        message: "Itinerary cancelled successfully.",
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Cancel itinerary error:", error);

    return NextResponse.json(
      { error: "Failed to cancel itinerary." },
      { status: 500 }
    );
  }
}
