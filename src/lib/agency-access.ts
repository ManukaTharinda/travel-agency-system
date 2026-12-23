
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type AgencyRole = "OWNER" | "ADMIN" | "STAFF";

const ACTIVE_AGENCY_COOKIE = "active-agency-id";

interface AgencyAccessOptions {
  headers: Headers;
  agencyId?: string;
  allowedRoles?: AgencyRole[];
}

function getCookieValue(
  headers: Headers,
  cookieName: string
): string | null {
  const cookieHeader = headers.get("cookie");

  if (!cookieHeader) {
    return null;
  }

  const cookies = cookieHeader.split(";");

  for (const cookie of cookies) {
    const separatorIndex = cookie.indexOf("=");

    if (separatorIndex === -1) {
      continue;
    }

    const name = cookie.slice(0, separatorIndex).trim();

    if (name !== cookieName) {
      continue;
    }

    const value = cookie
      .slice(separatorIndex + 1)
      .trim();

    try {
      return decodeURIComponent(value);
    } catch {
      return null;
    }
  }

  return null;
}

export async function getAgencyAccess({
  headers,
  agencyId,
  allowedRoles,
}: AgencyAccessOptions) {
  // 1. Authenticate the current user.
  const session = await auth.api.getSession({
    headers,
  });

  if (!session?.user?.id) {
    return {
      ok: false as const,
      error: "Unauthorized. Please log in.",
      status: 401,
    };
  }

  // 2. Verify the user account is active.
  const user = await prisma.user.findUnique({
    where: {
      id: session.user.id,
    },
    select: {
      isActive: true,
      mustChangePassword: true,
    },
  });

  if (!user) {
    return {
      ok: false as const,
      error: "User account not found.",
      status: 401,
    };
  }

  if (!user.isActive) {
    return {
      ok: false as const,
      error: "Your account has been deactivated. Please contact your administrator.",
      status: 403,
      code: "ACCOUNT_DEACTIVATED" as const,
    };
  }

  // 3. Check whether the user must change their temporary password.
  if (user.mustChangePassword) {
    return {
      ok: false as const,
      error:
        "You must change your temporary password before accessing agency features.",
      status: 403,
      code: "PASSWORD_CHANGE_REQUIRED" as const,
    };
  }

  // 4. Retrieve all active agency memberships.
  const memberships = await prisma.agencyMember.findMany({
    where: {
      userId: session.user.id,
      agency: {
        status: "ACTIVE",
      },
    },
    select: {
      id: true,
      agencyId: true,
      userId: true,
      role: true,
      createdAt: true,
      updatedAt: true,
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

  if (memberships.length === 0) {
    return {
      ok: false as const,
      error: "No active agency membership found.",
      status: 403,
    };
  }

  // 5. Resolve the requested or cookie-selected agency.
  const cookieAgencyId = getCookieValue(
    headers,
    ACTIVE_AGENCY_COOKIE
  );

  const selectedAgencyId = agencyId || cookieAgencyId;

  let membership;

  if (selectedAgencyId) {
    membership = memberships.find(
      (item) => item.agencyId === selectedAgencyId
    );

    if (!membership) {
      return {
        ok: false as const,
        error: "You do not have access to the selected agency.",
        status: 403,
      };
    }
  } else if (memberships.length === 1) {
    membership = memberships[0];
  } else {
    return {
      ok: false as const,
      error:
        "Multiple active agency memberships found. Please select an agency.",
      status: 409,
    };
  }

  // 6. Validate the membership role.
  const validRoles: AgencyRole[] = [
    "OWNER",
    "ADMIN",
    "STAFF",
  ];

  if (
    !validRoles.includes(membership.role as AgencyRole)
  ) {
    return {
      ok: false as const,
      error: "Invalid agency membership role.",
      status: 403,
    };
  }

  // 7. Enforce the requested role permissions.
  if (
    allowedRoles &&
    !allowedRoles.includes(membership.role as AgencyRole)
  ) {
    return {
      ok: false as const,
      error: "You do not have permission to perform this action.",
      status: 403,
    };
  }

  return {
    ok: true as const,
    session,
    membership,
  };
}
