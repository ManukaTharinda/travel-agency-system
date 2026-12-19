
"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

import {
  ArrowLeft,
  CalendarDays,
  MapPin,
  FileText,
  CheckCircle2,
  XCircle,
  StickyNote,
  Hotel,
  Clock,
  Car,
  Utensils,
  Map,
  Loader2,
  RefreshCw,
  AlertCircle,
  DollarSign,
  UserRound,
  Printer,
} from "lucide-react";

interface LetterheadSettings {
  letterheadUrl: string | null;
  itineraryTemplateId: string;
  itineraryShowLogo: boolean;
  itineraryShowFooter: boolean;
  logoUrl: string | null;
  headerImageUrl: string | null;
  footerImageUrl: string | null;
  footerText: string | null;
  fontFamily: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  letterheadLogoPosition: "left" | "center" | "right";
  letterheadLogoSize: "small" | "medium" | "large";
  letterheadHeaderHeight: number;
  letterheadFooterHeight: number;
  letterheadMarginTop: number;
  letterheadMarginRight: number;
  letterheadMarginBottom: number;
  letterheadMarginLeft: number;
  letterheadShowAgencyDetails: boolean;
}


const defaultLetterheadSettings: LetterheadSettings = {
  letterheadUrl: null,
  itineraryTemplateId: "classic",
  itineraryShowLogo: true,
  itineraryShowFooter: true,
  logoUrl: null,
  headerImageUrl: null,
  footerImageUrl: null,
  footerText: null,
  fontFamily: "Arial",
  primaryColor: "#2563EB",
  secondaryColor: "#0F172A",
  accentColor: "#F59E0B",
  letterheadLogoPosition: "left",
  letterheadLogoSize: "medium",
  letterheadHeaderHeight: 120,
  letterheadFooterHeight: 70,
  letterheadMarginTop: 24,
  letterheadMarginRight: 24,
  letterheadMarginBottom: 24,
  letterheadMarginLeft: 24,
  letterheadShowAgencyDetails: true,
};

interface Customer {
  id: string;
  firstName: string;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  nationality: string | null;
}

interface ItineraryItem {
  id: string;
  type: string;
  title: string;
  description: string | null;
  location: string | null;
  startTime: string | null;
  endTime: string | null;
  supplierName: string | null;
}

interface ItineraryDay {
  id: string;
  dayNumber: number;
  date: string | null;
  title: string | null;
  description: string | null;
  accommodation: string | null;
  items: ItineraryItem[];
}

interface PriceItem {
  id: string;
  category: string;
  name: string;
  description: string | null;
  quantity: string | number;
  unitCost: string | number;
  unitSellingPrice: string | number;
  currencyCode: string;
}

interface Itinerary {
  id: string;
  referenceCode: string | null;
  title: string;
  destination: string | null;
  startDate: string;
  endDate: string;
  adults: number;
  children: number;
  infants: number;
  status: string;
  description: string | null;
  inclusions: string | null;
  exclusions: string | null;
  notes: string | null;
  customer: Customer;
  days: ItineraryDay[];
  priceItems: PriceItem[];
  createdAt: string;
  updatedAt: string;
}

const STATUS_STYLES: Record<string, string> = {
  DRAFT: "border-slate-500/30 bg-slate-500/10 text-slate-300",
  READY: "border-blue-500/30 bg-blue-500/10 text-blue-400",
  SENT: "border-amber-500/30 bg-amber-500/10 text-amber-400",
  CONFIRMED:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  CANCELLED:
    "border-rose-500/30 bg-rose-500/10 text-rose-400",
};

const ITEM_ICONS: Record<string, typeof Map> = {
  ACCOMMODATION: Hotel,
  ACTIVITY: Map,
  TRANSPORT: Car,
  MEAL: Utensils,
  OTHER: FileText,
};

function formatDate(value: string | null) {
  if (!value) return "Not specified";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not specified";

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function formatMoney(
  value: string | number,
  currencyCode: string
) {
  const amount = Number(value);

  if (!Number.isFinite(amount)) return "—";

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currencyCode,
    maximumFractionDigits: 2,
  }).format(amount);
}

function SectionCard({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: typeof FileText;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-[#1E293B] bg-[#050914] p-4 sm:p-5">
      <div className="mb-4 flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/10 text-blue-400">
          <Icon className="h-4 w-4" />
        </div>

        <h2 className="text-sm font-semibold text-[#F8FAFC]">
          {title}
        </h2>
      </div>

      {children}
    </section>
  );
}

function InformationField({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-[#64748B]">{label}</p>

      <p className="mt-1 break-words text-sm font-medium text-[#E2E8F0]">
        {value || "Not provided"}
      </p>
    </div>
  );
}

function TextInformation({
  title,
  value,
  icon: Icon,
}: {
  title: string;
  value: string | null;
  icon: typeof FileText;
}) {
  if (!value?.trim()) return null;

  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <Icon className="h-4 w-4 text-blue-400" />

        <h3 className="text-sm font-medium text-[#E2E8F0]">
          {title}
        </h3>
      </div>

      <p className="whitespace-pre-line text-sm leading-6 text-[#94A3B8]">
        {value}
      </p>
    </div>
  );
}

function ItineraryDetailsContent() {
  const params = useParams<{ id: string }>();
  const itineraryId = params.id;

  const [itinerary, setItinerary] = useState<Itinerary | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<
    "OWNER" | "ADMIN" | "STAFF" | null
  >(null);
  const [letterhead, setLetterhead] = useState<LetterheadSettings>(
    defaultLetterheadSettings
  );
  const [loading, setLoading] = useState(true);
  const [letterheadLoading, setLetterheadLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchItinerary = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `/api/itineraries/${encodeURIComponent(itineraryId)}`,
        {
          method: "GET",
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to load itinerary details."
        );
      }

      setItinerary(data.itinerary);
      setCurrentUserRole(data.currentUserRole ?? null);
    } catch (err) {
      console.error("Fetch itinerary details error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading the itinerary."
      );
    } finally {
      setLoading(false);
    }
  }, [itineraryId]);

  useEffect(() => {
    if (itineraryId) {
      fetchItinerary();
    }
  }, [itineraryId, fetchItinerary]);

  // Load shared agency letterhead settings.
  useEffect(() => {
    async function fetchLetterheadSettings() {
      try {
        const response = await fetch(
          "/api/agency/document-settings",
          {
            method: "GET",
            cache: "no-store",
          }
        );

        if (!response.ok) return;

        const data = await response.json();

        if (data.settings) {
          setLetterhead({
            ...defaultLetterheadSettings,
            ...data.settings,
          });
        }
      } catch (settingsError) {
        console.error(
          "Fetch letterhead settings error:",
          settingsError
        );
      } finally {
        setLetterheadLoading(false);
      }
    }

    void fetchLetterheadSettings();
  }, []);

  // Automatically print when this page is opened from the itinerary list.
  // Wait until the print document and its letterhead image are ready before
  // opening Chrome's print dialog.
  useEffect(() => {
    const shouldPrint =
      new URLSearchParams(window.location.search).get("print") === "1";

    if (!shouldPrint || loading || letterheadLoading || !itinerary) return;

    let cancelled = false;

    const handleAfterPrint = () => {
      // The itinerary list opens this page in a temporary tab. Close that
      // tab after the user prints or cancels the browser print dialog.
      if (window.opener) {
        window.setTimeout(() => window.close(), 300);
      }
    };

    window.addEventListener("afterprint", handleAfterPrint);

    async function openPrintPreview() {
      try {
        const letterheadImage =
          document.querySelector<HTMLImageElement>(
            "#itinerary-print-document img.letterhead-print-background"
          );

        if (letterheadImage && !letterheadImage.complete) {
          await new Promise<void>((resolve) => {
            letterheadImage.addEventListener("load", () => resolve(), {
              once: true,
            });
            letterheadImage.addEventListener("error", () => resolve(), {
              once: true,
            });
          });
        }

        if (letterheadImage?.complete && letterheadImage.naturalWidth > 0) {
          try {
            await letterheadImage.decode();
          } catch {
            // Continue to print if the browser cannot decode the image.
          }
        }

        if ("fonts" in document) {
          await document.fonts.ready;
        }

        // Allow React layout and browser painting to complete.
        await new Promise<void>((resolve) =>
          window.requestAnimationFrame(() =>
            window.requestAnimationFrame(() => resolve())
          )
        );

        if (!cancelled) {
          window.print();
        }
      } catch (printError) {
        console.error("Unable to prepare itinerary print preview:", printError);
      }
    }

    const timeoutId = window.setTimeout(() => {
      void openPrintPreview();
    }, 500);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
      window.removeEventListener("afterprint", handleAfterPrint);
    };
  }, [loading, letterheadLoading, itinerary]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl py-20 text-center">
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#1760F5]" />

        <p className="mt-4 text-sm text-[#94A3B8]">
          Loading itinerary details...
        </p>
      </div>
    );
  }

  if (error || !itinerary) {
    return (
      <div className="mx-auto max-w-5xl space-y-5">
        <Link
          href="/dashboard/itineraries"
          className="inline-flex items-center gap-2 text-sm text-[#94A3B8] hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Itineraries
        </Link>

        <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-6">
          <AlertCircle className="h-7 w-7 text-rose-400" />

          <h2 className="mt-3 text-base font-semibold text-[#F8FAFC]">
            Unable to load itinerary
          </h2>

          <p className="mt-2 text-sm text-[#94A3B8]">
            {error || "The requested itinerary could not be found."}
          </p>

          <button
            type="button"
            onClick={fetchItinerary}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#1760F5] px-4 py-2 text-sm font-medium text-white hover:bg-blue-500"
          >
            <RefreshCw className="h-4 w-4" />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const canManageItinerary =
    currentUserRole === "OWNER" || currentUserRole === "ADMIN";

  const customerName = [
    itinerary.customer?.firstName,
    itinerary.customer?.lastName,
  ]
    .filter(Boolean)
    .join(" ");

  const totalGuests =
    itinerary.adults + itinerary.children + itinerary.infants;

  const totalCost = itinerary.priceItems.reduce(
    (total, item) =>
      total + Number(item.quantity) * Number(item.unitCost),
    0
  );

  const totalSellingPrice = itinerary.priceItems.reduce(
    (total, item) =>
      total +
      Number(item.quantity) * Number(item.unitSellingPrice),
    0
  );

  const currencyCode =
    itinerary.priceItems[0]?.currencyCode || "LKR";

  return (
    <>
      <style>{`
        @media print {
          @page {
            size: A4;
            margin: 0;
          }

          body * {
            visibility: hidden !important;
          }

          #itinerary-print-document,
          #itinerary-print-document * {
            visibility: visible !important;
          }

          #itinerary-print-document {
            display: block !important;
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            background: #ffffff !important;
            color: #111827 !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          .itinerary-print-page {
            width: 210mm;
            min-height: 297mm;
            box-shadow: none !important;
            page-break-after: always;
          }

          .itinerary-print-page:last-child {
            page-break-after: auto;
          }

          .itinerary-template-minimal {
            border: none !important;
            box-shadow: none !important;
          }

          .itinerary-template-modern h1 {
            letter-spacing: -0.02em;
          }

          #itinerary-print-document .rounded-xl,
          #itinerary-print-document .rounded-lg,
          #itinerary-print-document .bg-slate-50,
          #itinerary-print-document .bg-emerald-50\\/70,
          #itinerary-print-document .bg-amber-50\\/70 {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          .letterhead-print-background {
            position: fixed !important;
            inset: 0 !important;
            width: 210mm !important;
            height: 297mm !important;
            z-index: 0 !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          #itinerary-print-document .itinerary-print-page {
            position: relative !important;
            isolation: isolate;
          }
        }
      `}</style>

      {/* Print-only A4 document using the agency's uploaded complete letterhead */}
      <div
        id="itinerary-print-document"
        className="hidden bg-white text-slate-900"
      >
        <article
          className="itinerary-print-page relative mx-auto flex flex-col overflow-hidden bg-white"
          style={{
            width: "210mm",
            minHeight: "297mm",
            fontFamily: `"${letterhead.fontFamily || "Arial"}", sans-serif`,
          }}
        >
          {letterhead.letterheadUrl && (
            letterhead.letterheadUrl.toLowerCase().split("?")[0].endsWith(".pdf") ? (
              <iframe
                title="Uploaded agency letterhead"
                src={letterhead.letterheadUrl}
                className="letterhead-print-background pointer-events-none absolute inset-0 h-full w-full border-0"
                aria-hidden="true"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={letterhead.letterheadUrl}
                alt=""
                className="letterhead-print-background pointer-events-none absolute inset-0 h-full w-full object-fill"
              />
            )
          )}

          <div
            className="relative z-10 flex min-h-[297mm] flex-col"
            style={{
              boxSizing: "border-box",
              paddingTop: `${letterhead.letterheadMarginTop + 36}px`,
              paddingRight: `${letterhead.letterheadMarginRight}px`,
              paddingBottom: `${letterhead.letterheadMarginBottom}px`,
              paddingLeft: `${letterhead.letterheadMarginLeft}px`,
            }}
          >
          <div className="relative z-10 flex-1">
            <div
              className="relative flex items-start justify-between gap-6 rounded-xl border border-slate-200 bg-white/90 px-5 py-4"
              style={{ borderLeft: `5px solid ${letterhead.primaryColor}` }}
            >
              <div className="min-w-0">
                <p
                  className="text-[9px] font-bold uppercase tracking-[0.24em]"
                  style={{ color: letterhead.primaryColor }}
                >
                  Your journey, beautifully planned
                </p>
                <h1 className="mt-2 text-[25px] font-extrabold leading-tight tracking-tight text-slate-900">
                  {itinerary.title}
                </h1>
                {itinerary.referenceCode && (
                  <p className="mt-2 inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-[9px] font-semibold tracking-wide text-slate-600">
                    REF {itinerary.referenceCode}
                  </p>
                )}
              </div>
              <div className="shrink-0 text-right text-[10px] leading-5 text-slate-600">
                <p className="font-bold text-slate-900">
                  {formatDate(itinerary.startDate)} –{" "}
                  {formatDate(itinerary.endDate)}
                </p>
                <p className="mt-1">{itinerary.destination || "Destination not specified"}</p>
                <p className="mt-2 inline-block rounded-full px-2.5 py-1 font-semibold"
                  style={{ backgroundColor: `${letterhead.accentColor}20`, color: letterhead.primaryColor }}>
                  {itinerary.days.length} {itinerary.days.length === 1 ? "DAY" : "DAYS"}
                </p>
              </div>
            </div>

            <section className="mt-4 grid grid-cols-2 gap-3 text-[10px]">
              <div className="rounded-xl border border-slate-200 bg-white/95 p-4">
                <p className="text-[8px] font-bold uppercase tracking-[0.18em] text-slate-400">Prepared exclusively for</p>
                <p className="mt-2 text-sm font-extrabold text-slate-900">{customerName || "Guest"}</p>
                {itinerary.customer?.email && <p className="mt-1 text-slate-600">{itinerary.customer.email}</p>}
                {itinerary.customer?.phone && <p className="mt-1 text-slate-600">{itinerary.customer.phone}</p>}
              </div>
              <div className="rounded-xl border border-slate-200 p-4"
                style={{ backgroundColor: `${letterhead.accentColor}12` }}>
                <p className="text-[8px] font-bold uppercase tracking-[0.18em] text-slate-400">Travelling party</p>
                <p className="mt-2 text-sm font-extrabold text-slate-900">{totalGuests} Guests</p>
                <p className="mt-1 leading-5 text-slate-600">
                  {itinerary.adults} Adults · {itinerary.children} Children · {itinerary.infants} Infants
                </p>
              </div>
            </section>

            {itinerary.description && (
              <section className="mt-5 rounded-xl border border-slate-200 px-4 py-3">
                <h2 className="text-[9px] font-extrabold uppercase tracking-[0.18em]"
                  style={{ color: letterhead.primaryColor }}>The journey</h2>
                <p className="mt-2 whitespace-pre-line text-[10px] leading-[1.7] text-slate-700">
                  {itinerary.description}
                </p>
              </section>
            )}

            <section className="mt-5">
              <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-2">
                <div>
                  <p className="text-[8px] font-bold uppercase tracking-[0.2em] text-slate-400">Explore day by day</p>
                  <h2 className="mt-1 text-sm font-extrabold text-slate-900">Your itinerary</h2>
                </div>
                <span className="rounded-full px-3 py-1 text-[8px] font-bold uppercase tracking-wider"
                  style={{ backgroundColor: `${letterhead.primaryColor}12`, color: letterhead.primaryColor }}>
                  {itinerary.days.length} stops planned
                </span>
              </div>

              {itinerary.days.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No daily itinerary information available.
                </p>
              ) : (
                <div className="space-y-4">
                  {itinerary.days.map((day) => (
                    <div
                      key={day.id}
                      className="break-inside-avoid rounded-xl border border-slate-200 bg-white/95 p-3"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-lg text-white"
                          style={{ backgroundColor: letterhead.primaryColor }}>
                          <span className="text-[7px] font-semibold uppercase tracking-wider">DAY</span>
                          <span className="text-sm font-extrabold leading-none">{day.dayNumber}</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-[11px] font-extrabold text-slate-900">
                            {day.title || `Day ${day.dayNumber}`}
                          </h3>
                          <span className="text-[9px] text-slate-500">{formatDate(day.date)}</span>
                        </div>
                      </div>

                      {day.description && (
                        <p className="mt-3 whitespace-pre-line border-l-2 border-slate-200 pl-3 text-[10px] leading-[1.65] text-slate-700">
                          {day.description}
                        </p>
                      )}

                      {day.accommodation && (
                        <p className="mt-2 text-xs">
                          <strong>Accommodation:</strong>{" "}
                          {day.accommodation}
                        </p>
                      )}

                      {day.items.length > 0 && (
                        <ul className="mt-3 space-y-2 border-t border-slate-100 pt-2">
                          {day.items.map((item) => (
                            <li
                              key={item.id}
                              className="break-inside-avoid rounded-md bg-slate-50 px-3 py-2 text-[10px]"
                            >
                              <p className="font-semibold text-slate-800">
                                {item.title}
                              </p>

                              {item.description && (
                                <p className="mt-0.5 leading-5 text-slate-600">
                                  {item.description}
                                </p>
                              )}

                              <div className="mt-0.5 flex flex-wrap gap-x-4 text-[10px] text-slate-500">
                                {item.location && (
                                  <span>
                                    Location: {item.location}
                                  </span>
                                )}

                                {(item.startTime || item.endTime) && (
                                  <span>
                                    Time: {item.startTime || ""}
                                    {item.startTime && item.endTime
                                      ? " – "
                                      : ""}
                                    {item.endTime || ""}
                                  </span>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {(itinerary.inclusions || itinerary.exclusions) && (
              <section className="mt-5 grid grid-cols-2 gap-3 break-inside-avoid">
                {itinerary.inclusions && (
                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-3">
                    <h2 className="text-[9px] font-extrabold uppercase tracking-[0.15em] text-emerald-800">
                      Included in your trip
                    </h2>

                    <p className="mt-2 whitespace-pre-line text-xs leading-5 text-slate-700">
                      {itinerary.inclusions}
                    </p>
                  </div>
                )}

                {itinerary.exclusions && (
                  <div className="rounded-xl border border-amber-100 bg-amber-50/70 p-3">
                    <h2 className="text-[9px] font-extrabold uppercase tracking-[0.15em] text-amber-800">
                      Not included
                    </h2>

                    <p className="mt-2 whitespace-pre-line text-xs leading-5 text-slate-700">
                      {itinerary.exclusions}
                    </p>
                  </div>
                )}
              </section>
            )}

            {itinerary.priceItems.length > 0 && (
              <section className="mt-5 break-inside-avoid rounded-xl border border-slate-200 p-4">
                <div className="mb-2 flex items-center justify-between">
                  <div>
                    <p className="text-[8px] font-bold uppercase tracking-[0.18em] text-slate-400">Your investment</p>
                    <h2 className="mt-1 text-sm font-extrabold text-slate-900">Tour pricing</h2>
                  </div>
                </div>

                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr
                      className="border-b text-left text-slate-500"
                      style={{ borderColor: letterhead.accentColor }}
                    >
                      <th className="py-2">Item</th>
                      <th className="py-2 text-right">Qty</th>
                      <th className="py-2 text-right">Amount</th>
                    </tr>
                  </thead>

                  <tbody>
                    {itinerary.priceItems.map((item) => (
                      <tr
                        key={item.id}
                        className="border-b border-slate-100"
                      >
                        <td className="py-2">{item.name}</td>

                        <td className="py-2 text-right">
                          {Number(item.quantity)}
                        </td>

                        <td className="py-2 text-right">
                          {formatMoney(
                            Number(item.quantity) *
                              Number(item.unitSellingPrice),
                            item.currencyCode
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="mt-3 flex items-center justify-between rounded-lg px-3 py-2"
                  style={{ backgroundColor: `${letterhead.primaryColor}12` }}>
                  <span className="text-[9px] font-bold uppercase tracking-wider text-slate-600">Total tour price</span>
                  <span className="text-base font-extrabold" style={{ color: letterhead.primaryColor }}>
                    {formatMoney(totalSellingPrice, currencyCode)}
                  </span>
                </div>
              </section>
            )}
          </div>

          </div>
        </article>
      </div>

      {/* Existing dashboard itinerary details */}
      <div className="mx-auto w-full max-w-5xl space-y-5 pb-10">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              href="/dashboard/itineraries"
              className="mb-3 inline-flex items-center gap-2 text-xs text-[#94A3B8] transition-colors hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Itineraries
            </Link>

            <h1 className="text-xl font-bold text-[#F8FAFC] sm:text-2xl">
              {itinerary.title}
            </h1>

            <p className="mt-1 text-xs text-[#64748B]">
              {itinerary.referenceCode || "No reference number"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[#334155] px-4 text-sm font-semibold text-[#E2E8F0] transition hover:bg-[#10192D]"
            >
              <Printer className="h-4 w-4" />
              Print Itinerary
            </button>

            {canManageItinerary && (
              <Link
                href={`/dashboard/itineraries/${itinerary.id}/edit`}
                className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-[#1760F5] px-4 text-sm font-semibold text-white transition hover:bg-blue-600"
              >
                Edit Itinerary
              </Link>
            )}

            <span
              className={`inline-flex w-fit items-center rounded-full border px-3 py-1.5 text-xs font-semibold ${
                STATUS_STYLES[itinerary.status] || STATUS_STYLES.DRAFT
              }`}
            >
              {itinerary.status}
            </span>
          </div>

          {currentUserRole === "STAFF" && (
            <p className="text-xs text-blue-300 sm:self-center">
              View-only access: contact your agency OWNER or ADMIN to edit this itinerary.
            </p>
          )}
        </div>

        {/* Travel Overview */}
        <section className="rounded-xl border border-[#1E293B] bg-[#050914] p-4 sm:p-5">
          <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
            <InformationField
              label="Destination"
              value={itinerary.destination || "Not specified"}
            />

            <InformationField
              label="Start Date"
              value={formatDate(itinerary.startDate)}
            />

            <InformationField
              label="End Date"
              value={formatDate(itinerary.endDate)}
            />

            <InformationField
              label="Total Guests"
              value={`${totalGuests} Guests`}
            />
          </div>

          <div className="mt-5 grid grid-cols-3 gap-3 border-t border-[#1E293B] pt-4">
            <div>
              <p className="text-xs text-[#64748B]">Adults</p>
              <p className="mt-1 text-lg font-semibold text-[#F8FAFC]">
                {itinerary.adults}
              </p>
            </div>

            <div>
              <p className="text-xs text-[#64748B]">Children</p>
              <p className="mt-1 text-lg font-semibold text-[#F8FAFC]">
                {itinerary.children}
              </p>
            </div>

            <div>
              <p className="text-xs text-[#64748B]">Infants</p>
              <p className="mt-1 text-lg font-semibold text-[#F8FAFC]">
                {itinerary.infants}
              </p>
            </div>
          </div>
        </section>

        {/* Customer Information */}
        <SectionCard title="Customer Information" icon={UserRound}>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <InformationField
              label="Customer Name"
              value={customerName}
            />

            <InformationField
              label="Email Address"
              value={itinerary.customer?.email || ""}
            />

            <InformationField
              label="Phone Number"
              value={itinerary.customer?.phone || ""}
            />

            <InformationField
              label="Nationality"
              value={itinerary.customer?.nationality || ""}
            />
          </div>
        </SectionCard>

        {/* Daily Itinerary */}
        <SectionCard title="Daily Itinerary" icon={CalendarDays}>
          {itinerary.days.length === 0 ? (
            <p className="text-sm text-[#64748B]">
              No daily itinerary information available.
            </p>
          ) : (
            <div className="space-y-4">
              {itinerary.days.map((day) => (
                <div
                  key={day.id}
                  className="rounded-lg border border-[#1E293B] bg-[#080F1E] p-4"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-blue-400">
                        Day {day.dayNumber}
                      </p>

                      <h3 className="mt-1 text-sm font-semibold text-[#F8FAFC]">
                        {day.title || `Day ${day.dayNumber}`}
                      </h3>
                    </div>

                    <span className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8]">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {formatDate(day.date)}
                    </span>
                  </div>

                  {day.description && (
                    <p className="mt-3 whitespace-pre-line text-sm leading-6 text-[#94A3B8]">
                      {day.description}
                    </p>
                  )}

                  {day.accommodation && (
                    <div className="mt-3 flex items-start gap-2 rounded-lg border border-[#1E293B] bg-[#10192D] p-3">
                      <Hotel className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />

                      <div>
                        <p className="text-xs font-medium text-[#E2E8F0]">
                          Accommodation
                        </p>

                        <p className="mt-1 text-sm text-[#94A3B8]">
                          {day.accommodation}
                        </p>
                      </div>
                    </div>
                  )}

                  {day.items.length > 0 && (
                    <div className="mt-4 space-y-2">
                      <p className="text-xs font-semibold text-[#94A3B8]">
                        Activities
                      </p>

                      {day.items.map((item) => {
                        const ItemIcon =
                          ITEM_ICONS[item.type] || FileText;

                        return (
                          <div
                            key={item.id}
                            className="flex gap-3 rounded-lg border border-[#1E293B]/70 bg-[#050914] p-3"
                          >
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-400">
                              <ItemIcon className="h-4 w-4" />
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-sm font-medium text-[#E2E8F0]">
                                  {item.title}
                                </p>

                                <span className="rounded-md bg-[#10192D] px-2 py-0.5 text-[10px] text-[#94A3B8]">
                                  {item.type.replaceAll("_", " ")}
                                </span>
                              </div>

                              {item.description && (
                                <p className="mt-1 text-xs leading-5 text-[#94A3B8]">
                                  {item.description}
                                </p>
                              )}

                              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                                {item.location && (
                                  <span className="flex items-center gap-1 text-xs text-[#64748B]">
                                    <MapPin className="h-3 w-3" />
                                    {item.location}
                                  </span>
                                )}

                                {(item.startTime || item.endTime) && (
                                  <span className="flex items-center gap-1 text-xs text-[#64748B]">
                                    <Clock className="h-3 w-3" />
                                    {item.startTime || ""}
                                    {item.startTime && item.endTime
                                      ? " - "
                                      : ""}
                                    {item.endTime || ""}
                                  </span>
                                )}
                              </div>

                              {item.supplierName && (
                                <p className="mt-2 text-xs text-[#64748B]">
                                  Supplier: {item.supplierName}
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        {/* Additional Information */}
        <SectionCard title="Additional Information" icon={FileText}>
          <div className="space-y-5">
            <TextInformation
              title="Itinerary Description"
              value={itinerary.description}
              icon={FileText}
            />

            <TextInformation
              title="What's Included"
              value={itinerary.inclusions}
              icon={CheckCircle2}
            />

            <TextInformation
              title="What's Not Included"
              value={itinerary.exclusions}
              icon={XCircle}
            />

            <TextInformation
              title="Internal Notes"
              value={itinerary.notes}
              icon={StickyNote}
            />

            {!itinerary.description &&
              !itinerary.inclusions &&
              !itinerary.exclusions &&
              !itinerary.notes && (
                <p className="text-sm text-[#64748B]">
                  No additional information available.
                </p>
              )}
          </div>
        </SectionCard>

        {/* Pricing */}
        <SectionCard title="Pricing Information" icon={DollarSign}>
          {itinerary.priceItems.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#334155] p-6 text-center">
              <DollarSign className="mx-auto h-7 w-7 text-[#64748B]" />

              <p className="mt-2 text-sm font-medium text-[#E2E8F0]">
                No pricing items yet
              </p>

              <p className="mt-1 text-xs text-[#64748B]">
                Pricing items can be added in a future pricing management feature.
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[650px] text-left">
                  <thead>
                    <tr className="border-b border-[#1E293B] text-xs text-[#64748B]">
                      <th className="px-3 py-3 font-medium">Item</th>
                      <th className="px-3 py-3 font-medium">Category</th>
                      <th className="px-3 py-3 text-right font-medium">
                        Quantity
                      </th>
                      <th className="px-3 py-3 text-right font-medium">
                        Unit Cost
                      </th>
                      <th className="px-3 py-3 text-right font-medium">
                        Selling Price
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {itinerary.priceItems.map((item) => (
                      <tr
                        key={item.id}
                        className="border-b border-[#1E293B]/70 text-sm last:border-0"
                      >
                        <td className="px-3 py-3">
                          <p className="font-medium text-[#E2E8F0]">
                            {item.name}
                          </p>

                          {item.description && (
                            <p className="mt-1 text-xs text-[#64748B]">
                              {item.description}
                            </p>
                          )}
                        </td>

                        <td className="px-3 py-3 text-xs text-[#94A3B8]">
                          {item.category}
                        </td>

                        <td className="px-3 py-3 text-right text-[#E2E8F0]">
                          {Number(item.quantity)}
                        </td>

                        <td className="px-3 py-3 text-right text-[#94A3B8]">
                          {formatMoney(
                            item.unitCost,
                            item.currencyCode
                          )}
                        </td>

                        <td className="px-3 py-3 text-right font-medium text-[#E2E8F0]">
                          {formatMoney(
                            item.unitSellingPrice,
                            item.currencyCode
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 grid gap-3 border-t border-[#1E293B] pt-4 sm:grid-cols-2">
                <div className="rounded-lg bg-[#10192D] p-4">
                  <p className="text-xs text-[#94A3B8]">
                    Total Agency Cost
                  </p>

                  <p className="mt-1 text-lg font-semibold text-[#E2E8F0]">
                    {formatMoney(totalCost, currencyCode)}
                  </p>
                </div>

                <div className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-4">
                  <p className="text-xs text-[#94A3B8]">
                    Total Selling Price
                  </p>

                  <p className="mt-1 text-lg font-semibold text-blue-400">
                    {formatMoney(
                      totalSellingPrice,
                      currencyCode
                    )}
                  </p>
                </div>
              </div>
            </>
          )}
        </SectionCard>

        {/* Record Information */}
        <div className="flex flex-col gap-2 border-t border-[#1E293B] pt-4 text-xs text-[#64748B] sm:flex-row sm:justify-between">
          <p>Created: {formatDate(itinerary.createdAt)}</p>
          <p>Last updated: {formatDate(itinerary.updatedAt)}</p>
        </div>
      </div>
    </>
  );
}
export default function ItineraryDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl py-20 text-center text-sm text-[#94A3B8]">
          Loading itinerary details...
        </div>
      }
    >
      <ItineraryDetailsContent />
    </Suspense>
  );
}