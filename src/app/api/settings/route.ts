
import { NextResponse } from "next/server";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function optionalText(value: unknown, maxLength = 500): string | null {
  if (typeof value !== "string") return null;

  const trimmed = value.trim();

  if (!trimmed) return null;

  return trimmed.slice(0, maxLength);
}

export async function GET() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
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
      include: {
        agency: true,
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    if (!membership) {
      return NextResponse.json(
        { error: "No active agency membership found." },
        { status: 403 }
      );
    }

    return NextResponse.json(
      {
        agency: membership.agency,
        role: membership.role,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Agency settings retrieval error:", error);

    return NextResponse.json(
      { error: "Failed to retrieve agency settings." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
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
      orderBy: {
        createdAt: "asc",
      },
    });

    if (!membership) {
      return NextResponse.json(
        { error: "No active agency membership found." },
        { status: 403 }
      );
    }

    if (
      membership.role !== "OWNER" &&
      membership.role !== "ADMIN"
    ) {
      return NextResponse.json(
        { error: "You do not have permission to update agency settings." },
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

    const name =
      typeof body.name === "string" ? body.name.trim() : "";

    if (!name || name.length > 150) {
      return NextResponse.json(
        { error: "Agency name is required and must be under 150 characters." },
        { status: 400 }
      );
    }

    const email = optionalText(body.email, 254);

    if (
      email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return NextResponse.json(
        { error: "Please enter a valid agency email address." },
        { status: 400 }
      );
    }

    const website = optionalText(body.website, 300);

    if (website) {
      try {
        const parsedWebsite = new URL(website);

        if (
          parsedWebsite.protocol !== "https:" &&
          parsedWebsite.protocol !== "http:"
        ) {
          throw new Error("Invalid protocol");
        }
      } catch {
        return NextResponse.json(
          { error: "Please enter a valid website URL starting with http:// or https://." },
          { status: 400 }
        );
      }
    }

    const agency = await prisma.agency.update({
      where: {
        id: membership.agencyId,
      },
      data: {
        name,
        legalName: optionalText(body.legalName, 150),
        email,
        phone: optionalText(body.phone, 30),
        website,
        logoUrl: optionalText(body.logoUrl, 1000),
        description: optionalText(body.description, 2000),

        addressLine1: optionalText(body.addressLine1, 200),
        addressLine2: optionalText(body.addressLine2, 200),
        city: optionalText(body.city, 100),
        postalCode: optionalText(body.postalCode, 30),
        country: optionalText(body.country, 100),

        facebookUrl: optionalText(body.facebookUrl, 300),
        instagramUrl: optionalText(body.instagramUrl, 300),
        tiktokUrl: optionalText(body.tiktokUrl, 300),
        linkedinUrl: optionalText(body.linkedinUrl, 300),
      },
    });

    return NextResponse.json(
      {
        message: "Agency profile updated successfully.",
        agency,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Agency settings update error:", error);

    return NextResponse.json(
      { error: "Failed to update agency settings." },
      { status: 500 }
    );
  }
}
