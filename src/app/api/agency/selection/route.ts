
import {
  connection,
  NextRequest,
  NextResponse,
} from "next/server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const ACTIVE_AGENCY_COOKIE = "active-agency-id";

const COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

function setActiveAgencyCookie(
  response: NextResponse,
  agencyId: string
) {
  response.cookies.set({
    name: ACTIVE_AGENCY_COOKIE,
    value: agencyId,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  });
}

function clearActiveAgencyCookie(response: NextResponse) {
  response.cookies.set({
    name: ACTIVE_AGENCY_COOKIE,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

// GET: Retrieve the user's available agencies and active selection
export async function GET(request: NextRequest) {
  await connection();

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

    const memberships = await prisma.agencyMember.findMany({
      where: {
        userId: session.user.id,
        agency: {
          status: "ACTIVE",
        },
      },
      select: {
        agencyId: true,
        role: true,
        agency: {
          select: {
            id: true,
            name: true,
            slug: true,
            currencyCode: true,
          },
        },
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    const agencies = memberships.map((membership) => ({
      id: membership.agency.id,
      name: membership.agency.name,
      slug: membership.agency.slug,
      currencyCode: membership.agency.currencyCode,
      role: membership.role,
    }));

    const requestedAgencyId =
      request.cookies.get(ACTIVE_AGENCY_COOKIE)?.value;

    let activeAgency = memberships.find(
      (membership) =>
        membership.agencyId === requestedAgencyId
    );

    // Automatically select the agency when the user
    // has exactly one active agency membership.
    if (!activeAgency && memberships.length === 1) {
      activeAgency = memberships[0];
    }

    const response = NextResponse.json(
      {
        agencies,
        activeAgencyId: activeAgency?.agencyId ?? null,
        activeAgency: activeAgency
          ? {
              id: activeAgency.agency.id,
              name: activeAgency.agency.name,
              role: activeAgency.role,
            }
          : null,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );

    if (activeAgency) {
      if (requestedAgencyId !== activeAgency.agencyId) {
        setActiveAgencyCookie(
          response,
          activeAgency.agencyId
        );
      }
    } else if (requestedAgencyId) {
      // Clear invalid or outdated agency selections.
      clearActiveAgencyCookie(response);
    }

    return response;
  } catch (error) {
    console.error("Get agency selection error:", error);

    return NextResponse.json(
      { error: "Unable to retrieve agency selection." },
      { status: 500 }
    );
  }
}

// POST: Select an agency for the current user
export async function POST(request: NextRequest) {
  await connection();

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

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 }
      );
    }

    const agencyId =
      "agencyId" in body &&
      typeof body.agencyId === "string"
        ? body.agencyId.trim()
        : "";

    if (!agencyId || agencyId.length > 191) {
      return NextResponse.json(
        { error: "A valid agency ID is required." },
        { status: 400 }
      );
    }

    // Verify that the current user belongs to this
    // active agency before saving the selection.
    const membership = await prisma.agencyMember.findFirst({
      where: {
        userId: session.user.id,
        agencyId,
        agency: {
          status: "ACTIVE",
        },
      },
      select: {
        agencyId: true,
        role: true,
        agency: {
          select: {
            id: true,
            name: true,
            slug: true,
            currencyCode: true,
          },
        },
      },
    });

    if (!membership) {
      return NextResponse.json(
        {
          error:
            "You do not have access to this agency.",
        },
        { status: 403 }
      );
    }

    const response = NextResponse.json(
      {
        message: "Active agency updated successfully.",
        activeAgencyId: membership.agencyId,
        activeAgency: {
          id: membership.agency.id,
          name: membership.agency.name,
          slug: membership.agency.slug,
          currencyCode: membership.agency.currencyCode,
          role: membership.role,
        },
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );

    setActiveAgencyCookie(
      response,
      membership.agencyId
    );

    return response;
  } catch (error) {
    console.error("Set agency selection error:", error);

    return NextResponse.json(
      { error: "Unable to update active agency." },
      { status: 500 }
    );
  }
}
