
import { Suspense } from "react";
import { headers } from "next/headers";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";

import { prisma } from "@/lib/prisma";
import { getAgencyAccess } from "@/lib/agency-access";
import LogoutButton from "@/components/logout-button";
import DocumentsManagementTable from "./components/documents-management-table";

export const instant = false;

function formatMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString("en-US")}`;
  }
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function statusStyle(status: string) {
  const styles: Record<string, string> = {
    DRAFT: "bg-slate-100 text-slate-700 dark:bg-slate-500/10 dark:text-slate-300",
    SENT: "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300",
    READY: "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300",
    CONFIRMED: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
    PAID: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
    PARTIALLY_PAID: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
    OVERDUE: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300",
    REJECTED: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300",
    CANCELLED: "bg-slate-100 text-slate-700 dark:bg-slate-500/10 dark:text-slate-300",
    EXPIRED: "bg-orange-50 text-orange-700 dark:bg-orange-500/10 dark:text-orange-300",
  };

  return styles[status] || "bg-slate-100 text-slate-700 dark:bg-slate-500/10 dark:text-slate-300";
}

async function DashboardContent() {
  // Ensure this authenticated dashboard renders at request time.
  await connection();

  const agencyAccess = await getAgencyAccess({
    headers: await headers(),
  });

  if (!agencyAccess.ok && agencyAccess.status === 401) {
    redirect("/login");
  }

  if (!agencyAccess.ok && agencyAccess.status === 409) {
    return (
      <main className="min-h-full bg-background p-6 text-foreground md:p-10">
        <div className="mx-auto max-w-4xl rounded-2xl border border-border bg-card p-8">
          <h1 className="text-2xl font-semibold">
            Select an active agency
          </h1>

          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Your account belongs to more than one active agency. Use the
            Active Agency selector in the dashboard sidebar to choose which
            agency workspace you want to open.
          </p>
        </div>
      </main>
    );
  }

  if (!agencyAccess.ok) {
    return (
      <main className="min-h-full bg-background p-6 text-foreground md:p-10">
        <div className="mx-auto max-w-4xl rounded-2xl border border-border bg-card p-8">
          <h1 className="text-2xl font-semibold">
            No active agency found
          </h1>

          <p className="mt-3 text-sm text-muted-foreground">
            Your account is not currently connected to an active travel
            agency. Please contact your agency administrator.
          </p>

          <div className="mt-6">
            <LogoutButton />
          </div>
        </div>
      </main>
    );
  }

  const { session, membership } = agencyAccess;

  const agencyId = membership.agencyId;
  const agencyName = membership.agency.name;
  const currency = membership.agency.currencyCode || "LKR";

  const now = new Date();

  const startOfMonth = new Date(
    now.getFullYear(),
    now.getMonth(),
    1
  );

  const startOfSixMonths = new Date(
    now.getFullYear(),
    now.getMonth() - 5,
    1
  );

  // Load dashboard information in parallel.
  const [
    totalCustomers,
    totalItineraries,
    totalQuotations,
    totalInvoices,
    pendingQuotations,
    confirmedQuotations,
    invoiceFinancials,
    monthlyPayments,
    recentInvoices,
    monthlyItineraryCount,
  ] = await Promise.all([
    prisma.customer.count({
      where: {
        agencyId,
        status: "ACTIVE",
      },
    }),

    prisma.itinerary.count({
      where: {
        agencyId,
      },
    }),

    prisma.quotation.count({
      where: {
        agencyId,
      },
    }),

    prisma.invoice.count({
      where: {
        agencyId,
      },
    }),

    prisma.quotation.count({
      where: {
        agencyId,
        status: "SENT",
      },
    }),

    prisma.quotation.count({
      where: {
        agencyId,
        status: "CONFIRMED",
      },
    }),

    prisma.invoice.aggregate({
      where: {
        agencyId,
        currencyCode: currency,
        status: {
          not: "CANCELLED",
        },
      },
      _sum: {
        totalAmount: true,
        amountPaid: true,
        balanceDue: true,
      },
    }),

    prisma.invoicePayment.findMany({
      where: {
        paymentDate: {
          gte: startOfSixMonths,
        },
        invoice: {
          agencyId,
          currencyCode: currency,
        },
      },
      select: {
        amount: true,
        paymentDate: true,
      },
      orderBy: {
        paymentDate: "asc",
      },
    }),

    prisma.invoice.findMany({
      where: {
        agencyId,
      },
      select: {
        id: true,
        invoiceNumber: true,
        customerName: true,
        totalAmount: true,
        balanceDue: true,
        currencyCode: true,
        status: true,
        issueDate: true,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 5,
    }),

    prisma.itinerary.count({
      where: {
        agencyId,
        createdAt: {
          gte: startOfMonth,
        },
      },
    }),
  ]);

  // Calculate invoice totals in the agency's configured currency.
  const totalInvoiceValue = Number(
    invoiceFinancials._sum.totalAmount || 0
  );

  const totalAmountPaid = Number(
    invoiceFinancials._sum.amountPaid || 0
  );

  const outstandingBalance = Number(
    invoiceFinancials._sum.balanceDue || 0
  );

  // Calculate revenue received during the last six months.
  const monthlyRevenue = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(
      now.getFullYear(),
      now.getMonth() - 5 + index,
      1
    );

    const monthPayments = monthlyPayments.filter((payment) => {
      return (
        payment.paymentDate.getFullYear() === date.getFullYear() &&
        payment.paymentDate.getMonth() === date.getMonth()
      );
    });

    return {
      label: new Intl.DateTimeFormat("en-US", {
        month: "short",
      }).format(date),

      amount: monthPayments.reduce(
        (total, payment) => total + Number(payment.amount),
        0
      ),
    };
  });

  const maximumRevenue = Math.max(
    ...monthlyRevenue.map((month) => month.amount),
    1
  );

  const revenueThisMonth = monthlyRevenue[5]?.amount || 0;

  const firstName =
    session.user.name?.trim().split(" ")[0] || "there";

  const statCards = [
    {
      title: "Total Customers",
      value: totalCustomers.toLocaleString(),
      description: "Active customers",
      icon: "users",
      color: "text-blue-600 dark:text-blue-400",
      iconBg: "bg-blue-50 dark:bg-blue-500/10",
    },
    {
      title: "Total Itineraries",
      value: totalItineraries.toLocaleString(),
      description: `${monthlyItineraryCount} created this month`,
      icon: "map",
      color: "text-emerald-600 dark:text-emerald-400",
      iconBg: "bg-emerald-50 dark:bg-emerald-500/10",
    },
    {
      title: "Total Quotations",
      value: totalQuotations.toLocaleString(),
      description: `${pendingQuotations} awaiting response`,
      icon: "file-text",
      color: "text-amber-600 dark:text-amber-400",
      iconBg: "bg-amber-50 dark:bg-amber-500/10",
    },
    {
      title: "Total Invoices",
      value: totalInvoices.toLocaleString(),
      description: `${confirmedQuotations} confirmed quotations`,
      icon: "receipt",
      color: "text-purple-600 dark:text-purple-400",
      iconBg: "bg-purple-50 dark:bg-purple-500/10",
    },
  ];

  const quickActions = [
    {
      title: "Create Itinerary",
      description: "Plan a new customer trip",
      href: "/dashboard/itineraries/new",
      icon: "map",
    },
    {
      title: "Create Quotation",
      description: "Prepare a travel quotation",
      href: "/dashboard/documents",
      icon: "file-text",
    },
    {
      title: "Create Invoice",
      description: "Generate a customer invoice",
      href: "/dashboard/invoices/new",
      icon: "receipt",
    },
    {
      title: "Add Customer",
      description: "Register a new customer",
      href: "/dashboard/customers/new",
      icon: "user-plus",
    },
  ];

  return (
    <main className="min-h-full bg-background px-4 py-7 text-foreground sm:px-6 lg:px-8 lg:py-9">
      <div className="mx-auto w-full max-w-[1440px] space-y-8">

        {/* Header */}
        <div className="flex flex-col justify-between gap-5 border-b border-border/80 pb-7 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              {agencyName}
            </p>

            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Welcome back, {firstName}!
            </h1>

            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Here is what's happening with your travel business.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-medium text-foreground shadow-sm sm:block">
              {formatDate(now)}
            </div>

            <LogoutButton />
          </div>
        </div>

        {/* Statistics */}
        <section>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              Business Overview
            </h2>

            <span className="text-xs text-muted-foreground">
              All time
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {statCards.map((stat) => (
              <div
                key={stat.title}
                className="group rounded-2xl border border-border/90 bg-card p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md sm:p-6"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                      {stat.title}
                    </p>

                    <p className="mt-4 text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                      {stat.value}
                    </p>

                    <p className="mt-2 text-xs text-muted-foreground">
                      {stat.description}
                    </p>
                  </div>

                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.iconBg} ${stat.color}`}
                  >
                    {stat.icon === "users" && (
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        className="h-5 w-5"
                        stroke="currentColor"
                        strokeWidth="1.8"
                      >
                        <path
                          d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}

                    {stat.icon === "map" && (
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        className="h-5 w-5"
                        stroke="currentColor"
                        strokeWidth="1.8"
                      >
                        <path
                          d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M9 3v15M15 6v15"
                          strokeLinecap="round"
                        />
                      </svg>
                    )}

                    {stat.icon === "file-text" && (
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        className="h-5 w-5"
                        stroke="currentColor"
                        strokeWidth="1.8"
                      >
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <path
                          d="M14 2v6h6M8 13h8M8 17h8"
                          strokeLinecap="round"
                        />
                      </svg>
                    )}

                    {stat.icon === "receipt" && (
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        className="h-5 w-5"
                        stroke="currentColor"
                        strokeWidth="1.8"
                      >
                        <path
                          d="M4 2v20l4-2 4 2 4-2 4 2V2l-4 2-4-2-4 2-4-2Z"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M8 9h8M8 13h8M8 17h4"
                          strokeLinecap="round"
                        />
                      </svg>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Financial Overview */}
        <section>
          <h2 className="mb-4 text-lg font-semibold text-foreground">
            Financial Overview
          </h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-border/90 bg-card p-5 shadow-sm transition-shadow hover:shadow-md sm:p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Total Invoice Value
              </p>

              <p className="mt-4 text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                {formatMoney(totalInvoiceValue, currency)}
              </p>

              <p className="mt-2 text-xs text-muted-foreground">
                Excludes cancelled invoices
              </p>
            </div>

            <div className="rounded-2xl border border-border/90 bg-card p-5 shadow-sm transition-shadow hover:shadow-md sm:p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Payments Received
              </p>

              <p className="mt-4 text-2xl font-semibold tracking-tight tabular-nums text-emerald-700 dark:text-emerald-400">
                {formatMoney(totalAmountPaid, currency)}
              </p>

              <p className="mt-2 text-xs text-muted-foreground">
                Total recorded invoice payments
              </p>
            </div>

            <div className="rounded-2xl border border-border/90 bg-card p-5 shadow-sm transition-shadow hover:shadow-md sm:p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Outstanding Balance
              </p>

              <p className="mt-4 text-2xl font-semibold tracking-tight tabular-nums text-amber-700 dark:text-amber-400">
                {formatMoney(outstandingBalance, currency)}
              </p>

              <p className="mt-2 text-xs text-muted-foreground">
                Remaining invoice balances
              </p>
            </div>
          </div>
        </section>

        {/* Revenue Chart */}
        <section className="rounded-2xl border border-border/90 bg-card p-5 shadow-sm sm:p-6 lg:p-7">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-foreground">
                Revenue Overview
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                Recorded payments over the last six months
              </p>
            </div>

            <div className="text-right">
              <p className="text-xs text-muted-foreground">
                This month
              </p>

              <p className="text-xl font-semibold tracking-tight tabular-nums text-emerald-700 dark:text-emerald-400">
                {formatMoney(revenueThisMonth, currency)}
              </p>
            </div>
          </div>

          <div className="mt-8 grid h-56 grid-cols-6 items-end gap-3 border-b border-border/80 pb-1 sm:gap-6">
            {monthlyRevenue.map((month) => {
              const height =
                month.amount > 0
                  ? Math.max(
                      (month.amount / maximumRevenue) * 100,
                      5
                    )
                  : 2;

              return (
                <div
                  key={month.label}
                  className="flex h-full flex-col items-center justify-end gap-3"
                >
                  <div className="flex h-full w-full items-end justify-center">
                    <div className="flex h-full w-full max-w-16 items-end overflow-hidden rounded-t-lg bg-muted/70">
                      <div
                        title={formatMoney(month.amount, currency)}
                        className="w-full rounded-t-lg bg-primary/85 transition-all duration-300 hover:bg-primary"
                        style={{
                          height: `${height}%`,
                        }}
                      />
                    </div>
                  </div>

                  <span className="text-xs text-muted-foreground">
                    {month.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Quick Actions */}
        <section>
          <h2 className="mb-4 text-lg font-semibold text-foreground">
            Quick Actions
          </h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {quickActions.map((action) => (
              <Link
                key={action.title}
                href={action.href}
                className="group rounded-2xl border border-border/90 bg-card p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <span className="text-lg">
                      {action.icon === "map" && "⌖"}
                      {action.icon === "file-text" && "▤"}
                      {action.icon === "receipt" && "▧"}
                      {action.icon === "user-plus" && "＋"}
                    </span>
                  </div>

                  <span className="text-muted-foreground transition group-hover:translate-x-1 group-hover:text-primary">
                    →
                  </span>
                </div>

                <h3 className="mt-5 font-semibold tracking-tight text-foreground">
                  {action.title}
                </h3>

                <p className="mt-1 text-xs text-muted-foreground">
                  {action.description}
                </p>
              </Link>
            ))}
          </div>
        </section>

        {/* Unified Itineraries & Quotations Management */}
        <DocumentsManagementTable />

        {/* Recent Invoices */}
        <section className="overflow-hidden rounded-2xl border border-border/90 bg-card shadow-sm">
          <div className="flex items-center justify-between border-b border-border px-5 py-5 sm:px-6">
            <div>
              <h2 className="font-semibold text-foreground">
                Recent Invoices
              </h2>

              <p className="mt-1 text-xs text-muted-foreground">
                Latest customer invoices
              </p>
            </div>

            <Link
              href="/dashboard/invoices"
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300"
            >
              View all →
            </Link>
          </div>

          {recentInvoices.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted-foreground">
              No invoices created yet.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {recentInvoices.map((invoice) => (
                <Link
                  key={invoice.id}
                  href={`/dashboard/invoices/${invoice.id}`}
                  className="flex items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-accent/70 sm:px-6"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {invoice.invoiceNumber}
                    </p>

                    <p className="mt-1 truncate text-xs text-muted-foreground">
                      {invoice.customerName}
                    </p>

                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatDate(invoice.issueDate)}
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-sm font-medium text-foreground">
                      {formatMoney(
                        Number(invoice.totalAmount),
                        invoice.currencyCode
                      )}
                    </p>

                    <span
                      className={`mt-2 inline-block rounded-full px-2 py-1 text-[10px] font-medium ${statusStyle(invoice.status)}`}
                    >
                      {invoice.status.replaceAll("_", " ")}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Footer */}
        <div className="border-t border-border/80 pt-6 text-center">
          <p className="text-xs text-muted-foreground">
            {agencyName} · Travel Agency Management System
          </p>
        </div>
      </div>
    </main>
  );
}

function DashboardLoading() {
  return (
    <main className="min-h-screen bg-background p-6 text-foreground">
      <div className="mx-auto max-w-[1500px] animate-pulse space-y-6">
        <div className="h-10 w-64 rounded-lg bg-secondary" />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-36 rounded-xl border border-border bg-card"
            />
          ))}
        </div>

        <div className="h-64 rounded-xl border border-border bg-card" />

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <div className="h-64 rounded-xl border border-border bg-card" />
          <div className="h-64 rounded-xl border border-border bg-card" />
        </div>
      </div>
    </main>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <DashboardContent />
    </Suspense>
  );
}
