
import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";

import { prisma } from "@/lib/prisma";
import { getAgencyAccess } from "@/lib/agency-access";
import LogoutButton from "@/components/logout-button";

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

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function statusStyle(status: string) {
  const styles: Record<string, string> = {
    DRAFT: "bg-slate-500/10 text-slate-400",
    SENT: "bg-blue-500/10 text-blue-400",
    READY: "bg-blue-500/10 text-blue-400",
    CONFIRMED: "bg-emerald-500/10 text-emerald-400",
    PAID: "bg-emerald-500/10 text-emerald-400",
    PARTIALLY_PAID: "bg-amber-500/10 text-amber-400",
    OVERDUE: "bg-red-500/10 text-red-400",
    REJECTED: "bg-red-500/10 text-red-400",
    CANCELLED: "bg-slate-500/10 text-slate-400",
    EXPIRED: "bg-orange-500/10 text-orange-400",
  };

  return styles[status] || "bg-slate-500/10 text-slate-400";
}

async function DashboardContent() {
  const agencyAccess = await getAgencyAccess({
    headers: await headers(),
  });

  if (!agencyAccess.ok && agencyAccess.status === 401) {
    redirect("/login");
  }

  if (!agencyAccess.ok && agencyAccess.status === 409) {
    return (
      <main className="min-h-full bg-[#08090D] p-6 text-white md:p-10">
        <div className="mx-auto max-w-4xl rounded-2xl border border-[#1E293B] bg-[#050914] p-8">
          <h1 className="text-2xl font-semibold">
            Select an active agency
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-400">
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
      <main className="min-h-full bg-[#08090D] p-6 text-white md:p-10">
        <div className="mx-auto max-w-4xl rounded-2xl border border-[#1E293B] bg-[#050914] p-8">
          <h1 className="text-2xl font-semibold">
            No active agency found
          </h1>
          <p className="mt-3 text-sm text-slate-400">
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

  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);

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
    upcomingTrips,
    recentQuotations,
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

    prisma.itinerary.findMany({
      where: {
        agencyId,
        startDate: {
          gte: startOfToday,
        },
        status: {
          not: "CANCELLED",
        },
      },
      include: {
        customer: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: {
        startDate: "asc",
      },
      take: 5,
    }),

    prisma.quotation.findMany({
      where: {
        agencyId,
      },
      select: {
        id: true,
        quotationNumber: true,
        customerName: true,
        totalAmount: true,
        currencyCode: true,
        status: true,
        issueDate: true,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 5,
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
      color: "text-blue-400",
      iconBg: "bg-blue-500/10",
    },
    {
      title: "Total Itineraries",
      value: totalItineraries.toLocaleString(),
      description: `${monthlyItineraryCount} created this month`,
      icon: "map",
      color: "text-emerald-400",
      iconBg: "bg-emerald-500/10",
    },
    {
      title: "Total Quotations",
      value: totalQuotations.toLocaleString(),
      description: `${pendingQuotations} awaiting response`,
      icon: "file-text",
      color: "text-amber-400",
      iconBg: "bg-amber-500/10",
    },
    {
      title: "Total Invoices",
      value: totalInvoices.toLocaleString(),
      description: `${confirmedQuotations} confirmed quotations`,
      icon: "receipt",
      color: "text-purple-400",
      iconBg: "bg-purple-500/10",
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
    <main className="min-h-full bg-[#08090D] px-4 py-6 text-slate-100 md:px-7 md:py-8">
      <div className="mx-auto max-w-[1500px] space-y-7">

        {/* Header */}
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm text-slate-400">
              {agencyName}
            </p>

            <h1 className="mt-1 text-2xl font-bold tracking-tight text-white md:text-3xl">
              Welcome back, {firstName}!
            </h1>

            <p className="mt-2 text-sm text-slate-400">
              Here is what's happening with your travel business.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden rounded-lg border border-[#1E293B] bg-[#10192D] px-4 py-2 text-sm text-slate-300 sm:block">
              {formatDate(now)}
            </div>

            <LogoutButton />
          </div>
        </div>

        {/* Statistics */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">
              Business Overview
            </h2>
            <span className="text-xs text-slate-500">
              All time
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {statCards.map((stat) => (
              <div
                key={stat.title}
                className="rounded-xl border border-[#1E293B] bg-[#050914] p-5 transition hover:border-slate-600"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-slate-400">
                      {stat.title}
                    </p>
                    <p className="mt-3 text-3xl font-bold tracking-tight text-white">
                      {stat.value}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                      {stat.description}
                    </p>
                  </div>

                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.iconBg} ${stat.color}`}
                  >
                    {stat.icon === "users" && (
                      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="1.8">
                        <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}

                    {stat.icon === "map" && (
                      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="1.8">
                        <path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z" strokeLinejoin="round"/>
                        <path d="M9 3v15M15 6v15" strokeLinecap="round"/>
                      </svg>
                    )}

                    {stat.icon === "file-text" && (
                      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="1.8">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                        <path d="M14 2v6h6M8 13h8M8 17h8" strokeLinecap="round"/>
                      </svg>
                    )}

                    {stat.icon === "receipt" && (
                      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="1.8">
                        <path d="M4 2v20l4-2 4 2 4-2 4 2V2l-4 2-4-2-4 2-4-2Z" strokeLinejoin="round"/>
                        <path d="M8 9h8M8 13h8M8 17h4" strokeLinecap="round"/>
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
          <h2 className="mb-4 text-lg font-semibold text-white">
            Financial Overview
          </h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-[#1E293B] bg-[#050914] p-5">
              <p className="text-sm text-slate-400">
                Total Invoice Value
              </p>
              <p className="mt-3 text-2xl font-bold text-white">
                {formatMoney(totalInvoiceValue, currency)}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                Excludes cancelled invoices
              </p>
            </div>

            <div className="rounded-xl border border-[#1E293B] bg-[#050914] p-5">
              <p className="text-sm text-slate-400">
                Payments Received
              </p>
              <p className="mt-3 text-2xl font-bold text-emerald-400">
                {formatMoney(totalAmountPaid, currency)}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                Total recorded invoice payments
              </p>
            </div>

            <div className="rounded-xl border border-[#1E293B] bg-[#050914] p-5">
              <p className="text-sm text-slate-400">
                Outstanding Balance
              </p>
              <p className="mt-3 text-2xl font-bold text-amber-400">
                {formatMoney(outstandingBalance, currency)}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                Remaining invoice balances
              </p>
            </div>
          </div>
        </section>

        {/* Revenue Chart */}
        <section className="rounded-xl border border-[#1E293B] bg-[#050914] p-5 md:p-6">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold text-white">
                Revenue Overview
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Recorded payments over the last six months
              </p>
            </div>

            <div className="text-right">
              <p className="text-xs text-slate-500">
                This month
              </p>
              <p className="text-xl font-bold text-emerald-400">
                {formatMoney(revenueThisMonth, currency)}
              </p>
            </div>
          </div>

          <div className="mt-8 grid h-52 grid-cols-6 items-end gap-3 sm:gap-6">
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
                    <div
                      title={formatMoney(month.amount, currency)}
                      className="w-full max-w-16 rounded-t-md bg-blue-600 transition-all duration-300 hover:bg-blue-400"
                      style={{
                        height: `${height}%`,
                      }}
                    />
                  </div>

                  <span className="text-xs text-slate-500">
                    {month.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Quick Actions */}
        <section>
          <h2 className="mb-4 text-lg font-semibold text-white">
            Quick Actions
          </h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {quickActions.map((action) => (
              <Link
                key={action.title}
                href={action.href}
                className="group rounded-xl border border-[#1E293B] bg-[#050914] p-4 transition hover:border-blue-500/60 hover:bg-[#10192D]"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 text-blue-400">
                    <span className="text-lg">
                      {action.icon === "map" && "⌖"}
                      {action.icon === "file-text" && "▤"}
                      {action.icon === "receipt" && "▧"}
                      {action.icon === "user-plus" && "＋"}
                    </span>
                  </div>

                  <span className="text-slate-500 transition group-hover:translate-x-1 group-hover:text-blue-400">
                    →
                  </span>
                </div>

                <h3 className="mt-4 font-semibold text-white">
                  {action.title}
                </h3>

                <p className="mt-1 text-xs text-slate-400">
                  {action.description}
                </p>
              </Link>
            ))}
          </div>
        </section>

        {/* Upcoming Trips */}
        <section className="rounded-xl border border-[#1E293B] bg-[#050914]">
          <div className="flex items-center justify-between border-b border-[#1E293B] px-5 py-4">
            <div>
              <h2 className="font-semibold text-white">
                Upcoming Trips
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Your next scheduled customer trips
              </p>
            </div>

            <Link
              href="/dashboard/itineraries"
              className="text-xs font-medium text-blue-400 hover:text-blue-300"
            >
              View all →
            </Link>
          </div>

          {upcomingTrips.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <p className="text-sm text-slate-400">
                No upcoming trips found.
              </p>
              <Link
                href="/dashboard/itineraries/new"
                className="mt-3 inline-block text-sm text-blue-400 hover:text-blue-300"
              >
                Create an itinerary
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#1E293B]">
              {upcomingTrips.map((trip) => {
                const customerName = [
                  trip.customer.firstName,
                  trip.customer.lastName,
                ]
                  .filter(Boolean)
                  .join(" ");

                return (
                  <Link
                    key={trip.id}
                    href={`/dashboard/itineraries/${trip.id}`}
                    className="flex flex-col justify-between gap-3 px-5 py-4 transition hover:bg-[#10192D] sm:flex-row sm:items-center"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-xs font-semibold text-blue-400">
                        {getInitials(customerName || "Customer")}
                      </div>

                      <div>
                        <p className="text-sm font-medium text-white">
                          {trip.title}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {customerName}
                          {trip.destination
                            ? ` · ${trip.destination}`
                            : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 sm:text-right">
                      <div>
                        <p className="text-xs text-slate-300">
                          {formatDate(trip.startDate)}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Until {formatDate(trip.endDate)}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-medium ${statusStyle(trip.status)}`}
                      >
                        {trip.status.replaceAll("_", " ")}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Quotations and Invoices */}
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">

          {/* Quotations */}
          <section className="overflow-hidden rounded-xl border border-[#1E293B] bg-[#050914]">
            <div className="flex items-center justify-between border-b border-[#1E293B] px-5 py-4">
              <div>
                <h2 className="font-semibold text-white">
                  Recent Quotations
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Latest customer quotations
                </p>
              </div>

              <Link
                href="/dashboard/quotations"
                className="text-xs font-medium text-blue-400 hover:text-blue-300"
              >
                View all →
              </Link>
            </div>

            {recentQuotations.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-slate-400">
                No quotations created yet.
              </p>
            ) : (
              <div className="divide-y divide-[#1E293B]">
                {recentQuotations.map((quotation) => (
                  <Link
                    key={quotation.id}
                    href={`/dashboard/quotations/${quotation.id}`}
                    className="flex items-center justify-between gap-3 px-5 py-4 transition hover:bg-[#10192D]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">
                        {quotation.quotationNumber}
                      </p>
                      <p className="mt-1 truncate text-xs text-slate-400">
                        {quotation.customerName}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {formatDate(quotation.issueDate)}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-sm font-medium text-white">
                        {formatMoney(
                          Number(quotation.totalAmount),
                          quotation.currencyCode
                        )}
                      </p>

                      <span
                        className={`mt-2 inline-block rounded-full px-2 py-1 text-[10px] font-medium ${statusStyle(quotation.status)}`}
                      >
                        {quotation.status.replaceAll("_", " ")}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Invoices */}
          <section className="overflow-hidden rounded-xl border border-[#1E293B] bg-[#050914]">
            <div className="flex items-center justify-between border-b border-[#1E293B] px-5 py-4">
              <div>
                <h2 className="font-semibold text-white">
                  Recent Invoices
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Latest customer invoices
                </p>
              </div>

              <Link
                href="/dashboard/invoices"
                className="text-xs font-medium text-blue-400 hover:text-blue-300"
              >
                View all →
              </Link>
            </div>

            {recentInvoices.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-slate-400">
                No invoices created yet.
              </p>
            ) : (
              <div className="divide-y divide-[#1E293B]">
                {recentInvoices.map((invoice) => (
                  <Link
                    key={invoice.id}
                    href={`/dashboard/invoices/${invoice.id}`}
                    className="flex items-center justify-between gap-3 px-5 py-4 transition hover:bg-[#10192D]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">
                        {invoice.invoiceNumber}
                      </p>
                      <p className="mt-1 truncate text-xs text-slate-400">
                        {invoice.customerName}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {formatDate(invoice.issueDate)}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-sm font-medium text-white">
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
        </div>

        {/* Footer */}
        <div className="border-t border-[#1E293B] pt-5 text-center">
          <p className="text-xs text-slate-500">
            {agencyName} · Travel Agency Management System
          </p>
        </div>
      </div>
    </main>
  );
}

function DashboardLoading() {
  return (
    <main className="min-h-screen bg-[#08090D] p-6 text-slate-100">
      <div className="mx-auto max-w-[1500px] animate-pulse space-y-6">
        <div className="h-10 w-64 rounded-lg bg-[#10192D]" />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-36 rounded-xl border border-[#1E293B] bg-[#050914]"
            />
          ))}
        </div>

        <div className="h-64 rounded-xl border border-[#1E293B] bg-[#050914]" />

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <div className="h-64 rounded-xl border border-[#1E293B] bg-[#050914]" />
          <div className="h-64 rounded-xl border border-[#1E293B] bg-[#050914]" />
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
