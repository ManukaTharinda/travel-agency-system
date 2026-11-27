
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type AgencyRole = "OWNER" | "ADMIN" | "STAFF";

interface AgencyAccessOptions {
  headers: Headers;
  agencyId?: string;
  allowedRoles?: AgencyRole[];
}

export async function getAgencyAccess({
  headers,
  agencyId,
  allowedRoles,
}: AgencyAccessOptions) {
  // 1. Verify authenticated user
  const session = await auth.api.getSession({
    headers,
  });

  if (!session?.user?.id) {
    return {
      ok: false as const,
      error: "Unauthorized. Please log in.",
      status: 401 as const,
    };
  }

  // 2. Retrieve all active agency memberships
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

  // 3. Check whether the user belongs to an active agency
  if (memberships.length === 0) {
    return {
      ok: false as const,
      error: "No active agency membership found.",
      status: 403 as const,
    };
  }

  // 4. Resolve the requested agency
  let membership;

  if (agencyId) {
    membership = memberships.find(
      (item) => item.agencyId === agencyId
    );

    // Never allow access to an agency without membership
    if (!membership) {
      return {
        ok: false as const,
        error: "You do not have access to the selected agency.",
        status: 403 as const,
      };
    }
  } else {
    // Automatically select when the user has only one agency
    if (memberships.length === 1) {
      membership = memberships[0];
    } else {
      // Require explicit selection for multiple agencies
      return {
        ok: false as const,
        error:
          "Multiple active agency memberships found. Please select an agency.",
        status: 409 as const,
      };
    }
  }

  // 5. Validate the membership role
  const validRoles: AgencyRole[] = [
    "OWNER",
    "ADMIN",
    "STAFF",
  ];

  if (!validRoles.includes(membership.role as AgencyRole)) {
    return {
      ok: false as const,
      error: "Your agency role is not recognized.",
      status: 403 as const,
    };
  }

  // 6. Enforce optional role permissions
  if (
    allowedRoles &&
    !allowedRoles.includes(membership.role as AgencyRole)
  ) {
    return {
      ok: false as const,
      error: "You do not have permission to perform this action.",
      status: 403 as const,
    };
  }

  // 7. Return verified agency access
  return {
    ok: true as const,
    session,
    membership,
  };
}
