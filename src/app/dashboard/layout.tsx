
import type { ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

import DashboardNavigation from "./components/dashboard-navigation";
import LogoutButton from "@/components/logout-button";
import { ThemeToggle } from "@/components/theme-toggle";

export const instant = false;

interface DashboardLayoutProps {
  children: ReactNode;
}

export default async function DashboardLayout({
  children,
}: DashboardLayoutProps) {
  // 1. Check the authenticated session.
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user?.id) {
    redirect("/login");
  }

  // 2. Check whether the user must change their temporary password.
  const user = await prisma.user.findUnique({
    where: {
      id: session.user.id,
    },
    select: {
      mustChangePassword: true,
    },
  });

  if (!user) {
    redirect("/login");
  }

  if (user.mustChangePassword) {
    redirect("/change-password");
  }

  // 3. Render the dashboard layout.
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="flex min-h-screen">
        {/* Sidebar and mobile navigation */}
        <DashboardNavigation />

        {/* Main Workspace */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Sticky Workspace Header */}
          <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-border/80 bg-card/90 px-5 pl-16 backdrop-blur-xl sm:px-8 sm:pl-8">
            {/* Workspace Information */}
            <div className="min-w-0">
              <p className="text-sm font-semibold tracking-tight text-card-foreground">
                Workspace
              </p>

              <p className="hidden text-xs text-muted-foreground sm:block">
                Travel Agency Management System
              </p>
            </div>

            {/* Header Actions */}
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <span className="hidden items-center rounded-full border border-border bg-secondary/70 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-secondary-foreground sm:inline-flex">
                V1 PLATFORM
              </span>

              {/* Light / Dark Mode Toggle */}
              <ThemeToggle />

              {/* Logout */}
              <LogoutButton />
            </div>
          </header>

          {/* Dashboard Page Content */}
          <main className="min-w-0 flex-1 bg-background px-4 py-6 sm:px-6 sm:py-7 lg:px-8 lg:py-8">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
