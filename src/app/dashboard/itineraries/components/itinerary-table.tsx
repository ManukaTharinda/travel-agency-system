
"use client";

import { useState } from "react";
import {
  CalendarDays,
  Eye,
  Printer,
  MapPin,
  Users,
  Pencil,
  Share2,
  MessageCircle,
  Mail,
  Loader2,
  Ban,
  ChevronDown,
  Clock3,
} from "lucide-react";

import type {
  ItineraryRecord,
  ItineraryStatus,
} from "./itinerary-types";

import {
  calculateItineraryDuration,
  formatItineraryDate,
  getCustomerFullName,
  getGuestCount,
} from "./itinerary-types";

import ItineraryStatusBadge from "./itinerary-status-badge";

interface ItineraryTableProps {
  itineraries: ItineraryRecord[];
  loading?: boolean;
  currentUserRole?: string;
  onView: (itinerary: ItineraryRecord) => void;
  onRefresh: () => void;
}

const STATUS_OPTIONS: {
  value: ItineraryStatus;
  label: string;
}[] = [
  { value: "DRAFT", label: "Draft" },
  { value: "READY", label: "Ready" },
  { value: "SENT", label: "Sent" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "CANCELLED", label: "Cancelled" },
];

export default function ItineraryTable({
  itineraries,
  loading = false,
  currentUserRole,
  onView,
  onRefresh,
}: ItineraryTableProps) {
  const [processingId, setProcessingId] = useState<string | null>(null);

  const canManage =
    currentUserRole === "OWNER" || currentUserRole === "ADMIN";

  async function handleStatusChange(
    itinerary: ItineraryRecord,
    status: ItineraryStatus
  ) {
    if (status === itinerary.status) return;

    const confirmed = window.confirm(
      `Change the status of "${itinerary.title}" to ${status.toLowerCase()}?`
    );

    if (!confirmed) return;

    try {
      setProcessingId(itinerary.id);

      const response = await fetch(`/api/itineraries/${itinerary.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "SET_STATUS",
          status,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to update itinerary status.");
      }

      await onRefresh();
    } catch (error) {
      window.alert(
        error instanceof Error
          ? error.message
          : "Something went wrong while updating the status."
      );
    } finally {
      setProcessingId(null);
    }
  }

  async function handleCancel(itinerary: ItineraryRecord) {
    const confirmed = window.confirm(
      `Are you sure you want to cancel "${itinerary.title}"?\n\nThis will mark the itinerary as cancelled. It will not permanently delete it.`
    );

    if (!confirmed) return;

    try {
      setProcessingId(itinerary.id);

      const response = await fetch(`/api/itineraries/${itinerary.id}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to cancel itinerary.");
      }

      await onRefresh();
    } catch (error) {
      window.alert(
        error instanceof Error
          ? error.message
          : "Something went wrong while cancelling the itinerary."
      );
    } finally {
      setProcessingId(null);
    }
  }

  function getShareMessage(itinerary: ItineraryRecord) {
    return [
      `Travel Itinerary: ${itinerary.title}`,
      `Reference: ${itinerary.referenceCode || "N/A"}`,
      `Customer: ${getCustomerFullName(itinerary.customer) || "N/A"}`,
      `Destination: ${itinerary.destination || "N/A"}`,
      `Travel Dates: ${formatItineraryDate(itinerary.startDate)} - ${formatItineraryDate(itinerary.endDate)}`,
      `Guests: ${getGuestCount(itinerary)}`,
      `Duration: ${calculateItineraryDuration(itinerary.startDate, itinerary.endDate)} days`,
    ].join("\n");
  }

  function handleWhatsAppShare(itinerary: ItineraryRecord) {
    const phone = itinerary.customer.phone?.replace(/\D/g, "") || "";
    const message = encodeURIComponent(getShareMessage(itinerary));

    const url = phone
      ? `https://wa.me/${phone}?text=${message}`
      : `https://wa.me/?text=${message}`;

    window.open(url, "_blank", "noopener,noreferrer");
  }

  function handleEmailShare(itinerary: ItineraryRecord) {
    const email = itinerary.customer.email || "";
    const subject = encodeURIComponent(
      `Travel Itinerary - ${itinerary.title}`
    );
    const body = encodeURIComponent(getShareMessage(itinerary));

    window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
  }

  if (loading) {
    return (
      <section className="overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm">
        <div className="mb-5 space-y-2">
          <div className="h-4 w-36 animate-pulse rounded bg-muted" />
          <div className="h-3 w-52 animate-pulse rounded bg-muted" />
        </div>

        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="animate-pulse rounded-xl border border-border/70 p-5"
            >
              <div className="flex items-center gap-4">
                <div className="h-11 w-11 rounded-xl bg-muted" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-40 rounded bg-muted" />
                  <div className="h-3 w-28 rounded bg-muted" />
                </div>
                <div className="h-7 w-20 rounded-full bg-muted" />
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      {/* Section Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-border/60 p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <CalendarDays className="h-5 w-5" />
          </div>

          <div>
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              Travel Itineraries
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Manage, update and share your travel plans
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-lg border border-border/70 bg-background/70 px-3 py-2 text-xs font-medium text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
            {itineraries.length}{" "}
            {itineraries.length === 1 ? "itinerary" : "itineraries"}
          </span>
        </div>
      </div>

      {/* Itinerary Cards */}
      {itineraries.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-muted/30 text-muted-foreground">
            <CalendarDays className="h-6 w-6" />
          </div>

          <h3 className="text-sm font-semibold text-foreground">
            No itineraries found
          </h3>

          <p className="mt-1 max-w-xs text-xs text-muted-foreground">
            Your travel itineraries will appear here when you create them.
          </p>
        </div>
      ) : (
        <div className="space-y-3 p-3 sm:p-5">
          {itineraries.map((itinerary) => {
            const duration = calculateItineraryDuration(
              itinerary.startDate,
              itinerary.endDate
            );

            const isProcessing = processingId === itinerary.id;
            const isCancelled = itinerary.status === "CANCELLED";
            const customerName =
              getCustomerFullName(itinerary.customer) || "No customer";

            return (
              <article
                key={itinerary.id}
                className="group overflow-visible rounded-xl border border-border/60 bg-background transition-all duration-200 hover:border-blue-500/30 hover:bg-accent/40 hover:shadow-lg hover:shadow-blue-950/10"
              >
                {/* Main Card */}
                <div className="p-4 sm:p-5">
                  {/* Title and Status */}
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-500/15 bg-blue-500/10 text-blue-600 dark:text-blue-400 transition-colors group-hover:bg-blue-500/15">
                        <CalendarDays className="h-5 w-5" />
                      </div>

                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-foreground sm:text-[15px]">
                          {itinerary.title}
                        </h3>

                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
                          <span className="font-medium text-blue-600 dark:text-blue-400">
                            {itinerary.referenceCode || "No reference"}
                          </span>

                          <span className="hidden text-border sm:inline">•</span>

                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {itinerary.destination || "Destination not set"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
                      <ItineraryStatusBadge status={itinerary.status} />

                      {canManage && !isCancelled && (
                        <div className="relative">
                          <select
                            value={itinerary.status}
                            disabled={isProcessing}
                            onChange={(event) =>
                              handleStatusChange(
                                itinerary,
                                event.target.value as ItineraryStatus
                              )
                            }
                            className="h-8 max-w-[120px] cursor-pointer appearance-none rounded-lg border border-border bg-card py-1 pl-2.5 pr-7 text-[11px] font-medium text-muted-foreground outline-none transition hover:border-blue-500/40 focus:border-blue-500 disabled:opacity-50"
                            aria-label={`Change status for ${itinerary.title}`}
                          >
                            {STATUS_OPTIONS.map((option) => (
                              <option
                                key={option.value}
                                value={option.value}
                              >
                                {option.label}
                              </option>
                            ))}
                          </select>

                          <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground" />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Information Grid */}
                  <div className="mt-5 grid grid-cols-1 gap-3 border-t border-border/70 pt-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted/60 text-muted-foreground">
                        <Users className="h-4 w-4" />
                      </div>

                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Customer
                        </p>

                        <p className="mt-1 truncate text-xs font-medium text-foreground">
                          {customerName}
                        </p>

                        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                          {itinerary.customer.email || "No email"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted/60 text-muted-foreground">
                        <CalendarDays className="h-4 w-4" />
                      </div>

                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Travel Dates
                        </p>

                        <p className="mt-1 text-xs font-medium text-foreground">
                          {formatItineraryDate(itinerary.startDate)}
                        </p>

                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          to {formatItineraryDate(itinerary.endDate)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted/60 text-muted-foreground">
                        <Users className="h-4 w-4" />
                      </div>

                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Guests
                        </p>

                        <p className="mt-1 text-xs font-medium text-foreground">
                          {getGuestCount(itinerary)} Guests
                        </p>

                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {itinerary.adults} Adults
                          {itinerary.children > 0 &&
                            ` · ${itinerary.children} Children`}
                          {itinerary.infants > 0 &&
                            ` · ${itinerary.infants} Infants`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted/60 text-muted-foreground">
                        <Clock3 className="h-4 w-4" />
                      </div>

                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Duration
                        </p>

                        <p className="mt-1 text-xs font-medium text-foreground">
                          {duration} {duration === 1 ? "day" : "days"}
                        </p>

                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {itinerary.days?.length ??
                            itinerary._count?.days ??
                            0}{" "}
                          days planned
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="flex flex-col justify-between gap-3 rounded-b-xl border-t border-border/70 bg-muted/30 px-4 py-3 sm:flex-row sm:items-center sm:px-5">
                  <p className="text-[11px] text-muted-foreground">
                    {isCancelled
                      ? "This itinerary has been cancelled."
                      : "Manage this travel itinerary"}
                  </p>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* View */}
                    <button
                      type="button"
                      onClick={() => onView(itinerary)}
                      className="inline-flex h-8 items-center justify-center gap-2 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition hover:border-blue-500/40 hover:bg-blue-500/5 hover:text-blue-600 dark:text-blue-400"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      View
                    </button>

                    {/* Direct Print */}
                    <button
                      type="button"
                      onClick={() =>
                        window.open(
                          `/dashboard/itineraries/${itinerary.id}?print=1`,
                          "_blank",
                          "noopener,noreferrer"
                        )
                      }
                      className="inline-flex h-8 items-center justify-center gap-2 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition hover:border-blue-500/40 hover:bg-blue-500/5 hover:text-blue-600 dark:text-blue-400"
                      aria-label={`Print ${itinerary.title}`}
                      title="Open print preview"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Print
                    </button>

                    {/* Share */}
                    <div className="relative">
                      <details className="group/share">
                        <summary className="flex h-8 cursor-pointer list-none items-center justify-center gap-2 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition hover:border-emerald-500/40 hover:bg-emerald-500/5 hover:text-emerald-600 dark:text-emerald-400 [&::-webkit-details-marker]:hidden">
                          <Share2 className="h-3.5 w-3.5" />
                          Share
                          <ChevronDown className="h-3 w-3 transition-transform group-open/share:rotate-180" />
                        </summary>

                        <div className="absolute right-0 top-full z-30 mt-2 w-44 rounded-xl border border-border bg-card p-1.5 shadow-xl">
                          <button
                            type="button"
                            onClick={() => handleWhatsAppShare(itinerary)}
                            className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs text-foreground transition hover:bg-emerald-500/10 hover:text-emerald-600 dark:text-emerald-400"
                          >
                            <MessageCircle className="h-4 w-4 text-emerald-500" />
                            Share via WhatsApp
                          </button>

                          <button
                            type="button"
                            onClick={() => handleEmailShare(itinerary)}
                            className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs text-foreground transition hover:bg-blue-500/10 hover:text-blue-600 dark:text-blue-400"
                          >
                            <Mail className="h-4 w-4 text-blue-500" />
                            Share via Email
                          </button>
                        </div>
                      </details>
                    </div>

                    {/* Edit and Cancel */}
                    {canManage && !isCancelled && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            (window.location.href = `/dashboard/itineraries/${itinerary.id}/edit`)
                          }
                          className="inline-flex h-8 items-center justify-center gap-2 rounded-lg border border-blue-500/20 bg-blue-500/10 px-3 text-xs font-medium text-blue-600 dark:text-blue-400 transition hover:border-blue-500/40 hover:bg-blue-500/15"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>

                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={() => handleCancel(itinerary)}
                          className="inline-flex h-8 items-center justify-center gap-2 rounded-lg border border-rose-500/20 bg-rose-500/5 px-3 text-xs font-medium text-rose-600 dark:text-rose-400 transition hover:border-rose-500/40 hover:bg-rose-500/10 disabled:opacity-50"
                        >
                          {isProcessing ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Ban className="h-3.5 w-3.5" />
                          )}
                          Cancel
                        </button>
                      </>
                    )}

                    {isProcessing && (
                      <Loader2 className="h-4 w-4 animate-spin text-blue-600 dark:text-blue-400" />
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Footer */}
      <div className="flex flex-col justify-between gap-2 border-t border-border/60 px-5 py-3 sm:flex-row sm:items-center">
        <p className="text-[11px] text-muted-foreground">
          Showing {itineraries.length}{" "}
          {itineraries.length === 1 ? "itinerary" : "itineraries"}
        </p>

        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <MapPin className="h-3.5 w-3.5" />
          Travel management
        </div>
      </div>
    </section>
  );
}
