
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

type DocumentType = "ITINERARY" | "QUOTATION";

type DocumentAmount = {
  currencyCode: string;
  amount: number;
};

type DashboardDocument = {
  id: string;
  type: DocumentType;
  reference: string;
  title: string;
  destination: string | null;
  customer: {
    id: string | null;
    name: string;
    email: string | null;
    phone: string | null;
  };
  documentDate: string;
  endDate: string | null;
  status: string;
  amounts: DocumentAmount[];
  createdAt: string;
  updatedAt: string;
  linkedInvoice: {
    id: string;
    invoiceNumber: string;
    status: string;
  } | null;
};

type DocumentsResponse = {
  documents: DashboardDocument[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
  summary: {
    itineraries: number;
    quotations: number;
    total: number;
  };
  currentUserRole: string;
  canManage: boolean;
};

const STATUS_OPTIONS = [
  "DRAFT",
  "READY",
  "SENT",
  "CONFIRMED",
  "REJECTED",
  "EXPIRED",
  "CANCELLED",
];

const ITINERARY_STATUS_OPTIONS = [
  "DRAFT",
  "READY",
  "SENT",
  "CONFIRMED",
  "CANCELLED",
];

function formatDate(value: string) {
  if (!value) return "—";

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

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

function statusStyle(status: string) {
  const styles: Record<string, string> = {
    DRAFT: "border-slate-500/20 bg-slate-500/10 text-slate-400",
    READY: "border-blue-500/20 bg-blue-500/10 text-blue-400",
    SENT: "border-blue-500/20 bg-blue-500/10 text-blue-400",
    CONFIRMED:
      "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
    REJECTED: "border-red-500/20 bg-red-500/10 text-red-400",
    CANCELLED:
      "border-slate-500/20 bg-slate-500/10 text-slate-400",
    EXPIRED:
      "border-orange-500/20 bg-orange-500/10 text-orange-400",
  };

  return (
    styles[status] ||
    "border-slate-500/20 bg-slate-500/10 text-slate-400"
  );
}

function ActionIcon({ name }: { name: "edit" | "update" | "delete" }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  if (name === "edit") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" {...common}>
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" />
      </svg>
    );
  }

  if (name === "update") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" {...common}>
        <path d="M20 7v5h-5" />
        <path d="M4 17v-5h5" />
        <path d="M5.6 9A7 7 0 0 1 18 6l2 6" />
        <path d="M18.4 15A7 7 0 0 1 6 18l-2-6" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" {...common}>
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="m19 6-1 14H6L5 6" />
      <path d="M10 11v5M14 11v5" />
    </svg>
  );
}

export default function DocumentsManagementTable() {
  const [documents, setDocuments] = useState<DashboardDocument[]>([]);

  const [pagination, setPagination] =
    useState<DocumentsResponse["pagination"] | null>(null);

  const [summary, setSummary] =
    useState<DocumentsResponse["summary"]>({
      itineraries: 0,
      quotations: 0,
      total: 0,
    });

  const [canManage, setCanManage] = useState(false);
  const [currentUserRole, setCurrentUserRole] = useState("");

  const [search, setSearch] = useState("");
  const [type, setType] = useState("ALL");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("NEWEST");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [actionLoading, setActionLoading] = useState<string | null>(
    null
  );

  const [itineraryStatusDrafts, setItineraryStatusDrafts] =
    useState<Record<string, string>>({});
  const [quotationStatusDrafts, setQuotationStatusDrafts] =
    useState<Record<string, string>>({});

  const [shareDocument, setShareDocument] =
    useState<DashboardDocument | null>(null);

  const pageSize = 10;

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        search,
        type,
        status,
        sort,
        page: String(page),
        pageSize: String(pageSize),
      });

      const response = await fetch(
        `/api/dashboard/documents?${params.toString()}`,
        {
          method: "GET",
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to load documents."
        );
      }

      const result = data as DocumentsResponse;

      setDocuments(result.documents);
      setPagination(result.pagination);
      setSummary(result.summary);
      setCanManage(result.canManage);
      setCurrentUserRole(result.currentUserRole);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, [search, type, status, sort, page]);

  useEffect(() => {
    void loadDocuments();
  }, [loadDocuments]);

  function resetFilters() {
    setSearch("");
    setType("ALL");
    setStatus("");
    setSort("NEWEST");
    setPage(1);
  }

  function documentLink(document: DashboardDocument) {
    return document.type === "ITINERARY"
      ? `/dashboard/itineraries/${document.id}`
      : `/dashboard/quotations/${document.id}`;
  }

  function editLink(document: DashboardDocument) {
    return document.type === "ITINERARY"
      ? `/dashboard/itineraries/${document.id}/edit`
      : `/dashboard/quotations/${document.id}`;
  }

  function canEditDocument(document: DashboardDocument) {
    if (!canManage || document.linkedInvoice) return false;

    if (document.status === "CANCELLED") return false;

    if (document.type === "QUOTATION") {
      return document.status === "DRAFT";
    }

    return document.status !== "CANCELLED";
  }

  function canCancelDocument(document: DashboardDocument) {
    if (!canManage || document.linkedInvoice) return false;

    if (
      document.status === "CANCELLED" ||
      document.status === "REJECTED" ||
      document.status === "EXPIRED"
    ) {
      return false;
    }

    return true;
  }

  async function cancelDocument(document: DashboardDocument) {
    if (!canCancelDocument(document)) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete ${document.reference}?\n\nThis will cancel the document. It will not permanently erase its history.`
    );

    if (!confirmed) return;

    setActionLoading(document.id);
    setError("");

    try {
      const endpoint =
        document.type === "ITINERARY"
          ? `/api/itineraries/${document.id}`
          : `/api/quotations/${document.id}`;

      const response = await fetch(endpoint, {
        method:
          document.type === "ITINERARY" ? "DELETE" : "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        ...(document.type === "QUOTATION"
          ? {
              body: JSON.stringify({
                action: "CANCEL",
              }),
            }
          : {}),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to delete document."
        );
      }

      await loadDocuments();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete document."
      );
    } finally {
      setActionLoading(null);
    }
  }

  async function updateItineraryStatus(
    document: DashboardDocument,
    nextStatus: string
  ) {
    if (!canManage || document.type !== "ITINERARY") return;

    if (!ITINERARY_STATUS_OPTIONS.includes(nextStatus)) return;

    const confirmed = window.confirm(
      `Change itinerary ${document.reference} status to ${nextStatus}?`
    );

    if (!confirmed) return;

    setActionLoading(document.id);
    setError("");

    try {
      const response = await fetch(
        `/api/itineraries/${document.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "SET_STATUS",
            status: nextStatus,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to update itinerary status."
        );
      }

      setItineraryStatusDrafts((current) => {
        const updated = { ...current };
        delete updated[document.id];
        return updated;
      });

      await loadDocuments();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update itinerary status."
      );
    } finally {
      setActionLoading(null);
    }
  }

  async function updateQuotationStatus(
    document: DashboardDocument,
    nextStatus: string
  ) {
    if (!canManage || document.type !== "QUOTATION") return;

    let reason: string | undefined;

    if (nextStatus === "REJECTED") {
      reason = window.prompt("Enter the rejection reason:") || "";

      if (!reason.trim()) {
        window.alert("A rejection reason is required.");
        return;
      }
    }

    const confirmed = window.confirm(
      `Change quotation ${document.reference} status to ${nextStatus}?`
    );

    if (!confirmed) return;

    setActionLoading(document.id);
    setError("");

    try {
      const response = await fetch(
        `/api/quotations/${document.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "SET_STATUS",
            status: nextStatus,
            ...(reason ? { reason } : {}),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to update quotation status."
        );
      }

      setQuotationStatusDrafts((current) => {
        const updated = { ...current };
        delete updated[document.id];
        return updated;
      });
      await loadDocuments();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update status."
      );
    } finally {
      setActionLoading(null);
    }
  }

  function shareByEmail(document: DashboardDocument) {
    if (!document.customer.email) return;

    const subject = encodeURIComponent(
      `${document.type === "ITINERARY" ? "Travel Itinerary" : "Quotation"} - ${document.reference}`
    );

    const body = encodeURIComponent(
      `Dear ${document.customer.name},\n\nPlease find your ${document.type.toLowerCase()} reference ${document.reference}.\n\nThank you.`
    );

    window.location.href =
      `mailto:${document.customer.email}?subject=${subject}&body=${body}`;

    setShareDocument(null);
  }

  function shareByWhatsApp(document: DashboardDocument) {
    if (!document.customer.phone) return;

    const phone = document.customer.phone.replace(/\D/g, "");

    if (!phone) {
      window.alert("The customer phone number is invalid.");
      return;
    }

    const message = encodeURIComponent(
      `Hello ${document.customer.name}, your ${document.type.toLowerCase()} reference is ${document.reference}. Please contact us if you need any assistance.`
    );

    window.open(
      `https://wa.me/${phone}?text=${message}`,
      "_blank",
      "noopener,noreferrer"
    );

    setShareDocument(null);
  }

  return (
    <>
      <section className="overflow-hidden rounded-2xl border border-[#1E293B] bg-[#050914]">
        {/* Header */}
        <div className="flex flex-col gap-4 border-b border-[#1E293B] p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#F8FAFC]">
              Itineraries & Quotations
            </h2>

            <p className="mt-1 text-xs text-[#64748B]">
              Manage all your travel documents in one place.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-lg border border-[#1E293B] bg-[#0B1220] px-3 py-2 text-slate-300">
              Itineraries:{" "}
              <span className="font-semibold text-white">
                {summary.itineraries}
              </span>
            </span>

            <span className="rounded-lg border border-[#1E293B] bg-[#0B1220] px-3 py-2 text-slate-300">
              Quotations:{" "}
              <span className="font-semibold text-white">
                {summary.quotations}
              </span>
            </span>

            <span className="rounded-lg border border-blue-500/20 bg-blue-500/10 px-3 py-2 text-blue-300">
              Total:{" "}
              <span className="font-semibold">{summary.total}</span>
            </span>
          </div>
        </div>

        {/* Compact filters */}
        <div className="grid grid-cols-1 gap-3 border-b border-[#1E293B] p-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <label className="mb-1.5 block text-[11px] font-medium text-slate-400">
              Search
            </label>

            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Reference or customer..."
              className="h-10 w-full rounded-lg border border-[#263449] bg-[#080F1D] px-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-blue-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-slate-400">
              Document type
            </label>

            <select
              value={type}
              onChange={(event) => {
                setType(event.target.value);
                setPage(1);
              }}
              className="h-10 w-full rounded-lg border border-[#263449] bg-[#080F1D] px-3 text-sm text-white outline-none focus:border-blue-500"
            >
              <option value="ALL">All documents</option>
              <option value="ITINERARY">Itineraries</option>
              <option value="QUOTATION">Quotations</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-slate-400">
              Status
            </label>

            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className="h-10 w-full rounded-lg border border-[#263449] bg-[#080F1D] px-3 text-sm text-white outline-none focus:border-blue-500"
            >
              <option value="">All statuses</option>

              {STATUS_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-slate-400">
              Sort by
            </label>

            <select
              value={sort}
              onChange={(event) => {
                setSort(event.target.value);
                setPage(1);
              }}
              className="h-10 w-full rounded-lg border border-[#263449] bg-[#080F1D] px-3 text-sm text-white outline-none focus:border-blue-500"
            >
              <option value="NEWEST">Newest first</option>
              <option value="OLDEST">Oldest first</option>
            </select>
          </div>

          <div className="flex items-end sm:col-span-2 lg:col-span-5 lg:justify-end">
            <button
              type="button"
              onClick={resetFilters}
              className="h-10 w-full rounded-lg border border-[#334155] px-4 text-xs font-semibold text-slate-300 transition hover:bg-[#10192D] hover:text-white lg:w-auto"
            >
              Reset filters
            </button>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="mx-5 mt-4 rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-300">
            {error}
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto p-5">
          <table className="w-full min-w-[1400px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#1E293B] text-[10px] uppercase tracking-wider text-slate-500">
                <th className="px-3 py-3 font-semibold">Reference</th>
                <th className="px-3 py-3 font-semibold">Type</th>
                <th className="px-3 py-3 font-semibold">Customer</th>
                <th className="px-3 py-3 font-semibold">Date</th>
                <th className="px-3 py-3 font-semibold">Amount</th>
                <th className="px-3 py-3 font-semibold">Status</th>
                <th className="sticky right-0 z-30 min-w-[360px] bg-[#050914] px-3 py-3 text-right font-semibold shadow-[-12px_0_18px_-14px_rgba(0,0,0,0.9)]">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#172235]">
              {loading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-12 text-center text-sm text-slate-500"
                  >
                    Loading documents...
                  </td>
                </tr>
              ) : documents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center">
                    <p className="text-sm font-medium text-slate-300">
                      No documents found
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Try changing your search or filters.
                    </p>
                  </td>
                </tr>
              ) : (
                documents.map((document) => (
                  <tr
                    key={`${document.type}-${document.id}`}
                    className="group transition hover:bg-[#0B1424]"
                  >
                    <td className="px-3 py-4">
                      <Link
                        href={documentLink(document)}
                        className="text-xs font-semibold text-blue-400 hover:text-blue-300"
                      >
                        {document.reference}
                      </Link>

                      <p className="mt-1 max-w-[180px] truncate text-[10px] text-slate-500">
                        {document.title}
                      </p>
                    </td>

                    <td className="px-3 py-4">
                      <span
                        className={`inline-flex rounded-md border px-2 py-1 text-[10px] font-medium ${
                          document.type === "ITINERARY"
                            ? "border-purple-500/20 bg-purple-500/10 text-purple-300"
                            : "border-blue-500/20 bg-blue-500/10 text-blue-300"
                        }`}
                      >
                        {document.type === "ITINERARY"
                          ? "Itinerary"
                          : "Quotation"}
                      </span>
                    </td>

                    <td className="px-3 py-4">
                      <p className="text-xs font-medium text-slate-200">
                        {document.customer.name || "Unknown customer"}
                      </p>

                      <p className="mt-1 text-[10px] text-slate-500">
                        {document.customer.email || "No email"}
                      </p>
                    </td>

                    <td className="px-3 py-4 text-xs text-slate-400">
                      {formatDate(document.documentDate)}
                    </td>

                    <td className="px-3 py-4">
                      {document.amounts.length > 0 ? (
                        <div className="space-y-1">
                          {document.amounts.map((amount) => (
                            <p
                              key={amount.currencyCode}
                              className="whitespace-nowrap text-xs font-medium text-slate-200"
                            >
                              {formatMoney(
                                amount.amount,
                                amount.currencyCode
                              )}
                            </p>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-500">
                          Not set
                        </span>
                      )}
                    </td>

                    <td className="px-3 py-4">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold ${statusStyle(document.status)}`}
                      >
                        {document.status.replaceAll("_", " ")}
                      </span>

                      {document.linkedInvoice && (
                        <p className="mt-1 text-[10px] text-emerald-400">
                          Invoice: {document.linkedInvoice.invoiceNumber}
                        </p>
                      )}
                    </td>

                    <td className="sticky right-0 z-20 min-w-[360px] bg-[#050914] px-3 py-4 text-right shadow-[-12px_0_18px_-14px_rgba(0,0,0,0.9)] group-hover:bg-[#0B1424]">
                      <div className="flex min-w-[330px] flex-nowrap items-center justify-end gap-1.5">
                        {/* View */}
                        <Link
                          href={documentLink(document)}
                          className="rounded-md border border-[#334155] px-2.5 py-1.5 text-[10px] font-medium text-slate-300 transition hover:bg-[#172235] hover:text-white"
                        >
                          View
                        </Link>

                        {/* Edit - always visible; disabled when editing is not permitted */}
                        {canEditDocument(document) ? (
                          <Link
                            href={editLink(document)}
                            aria-label={`Edit ${document.reference}`}
                            title="Edit document"
                            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-blue-500/30 bg-blue-500/10 text-blue-300 transition hover:bg-blue-500/20"
                          >
                            <ActionIcon name="edit" />
                          </Link>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Editing unavailable for ${document.reference}`}
                            title={
                              document.linkedInvoice
                                ? "Editing unavailable because an invoice is linked"
                                : document.type === "QUOTATION" &&
                                    document.status !== "DRAFT"
                                  ? "Only draft quotations can be edited"
                                  : "You do not have permission to edit this document"
                            }
                            disabled
                            className="inline-flex h-9 w-9 shrink-0 cursor-not-allowed items-center justify-center rounded-md border border-[#334155] bg-[#111827] text-slate-600 opacity-70"
                          >
                            <ActionIcon name="edit" />
                          </button>
                        )}

                        {/* Status selector and Update icon - always visible */}
                        <div className="flex shrink-0 items-center gap-1">
                          <select
                            aria-label={`Select status for ${document.reference}`}
                            value={
                              document.type === "ITINERARY"
                                ? itineraryStatusDrafts[document.id] ??
                                  document.status
                                : quotationStatusDrafts[document.id] ??
                                  document.status
                            }
                            disabled={
                              actionLoading === document.id ||
                              !canManage ||
                              (document.type === "ITINERARY"
                                ? document.status === "CANCELLED"
                                : Boolean(document.linkedInvoice) ||
                                  ["CANCELLED", "REJECTED", "EXPIRED"].includes(
                                    document.status
                                  ))
                            }
                            onChange={(event) => {
                              const nextStatus = event.target.value;
                              if (document.type === "ITINERARY") {
                                setItineraryStatusDrafts((current) => ({
                                  ...current,
                                  [document.id]: nextStatus,
                                }));
                              } else {
                                setQuotationStatusDrafts((current) => ({
                                  ...current,
                                  [document.id]: nextStatus,
                                }));
                              }
                            }}
                            className="h-9 max-w-[112px] shrink-0 rounded-md border border-[#334155] bg-[#080F1D] px-2 text-[10px] text-slate-300 outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {(document.type === "ITINERARY"
                              ? ITINERARY_STATUS_OPTIONS
                              : STATUS_OPTIONS.filter(
                                  (option) => option !== "READY"
                                )
                            ).map((option) => (
                              <option key={option} value={option}>
                                {option.replaceAll("_", " ")}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            aria-label={`Update status for ${document.reference}`}
                            title="Update status"
                            disabled={
                              actionLoading === document.id ||
                              !canManage ||
                              (document.type === "ITINERARY"
                                ? document.status === "CANCELLED" ||
                                  (itineraryStatusDrafts[document.id] ??
                                    document.status) === document.status
                                : Boolean(document.linkedInvoice) ||
                                  ["CANCELLED", "REJECTED", "EXPIRED"].includes(
                                    document.status
                                  ) ||
                                  (quotationStatusDrafts[document.id] ??
                                    document.status) === document.status)
                            }
                            onClick={() => {
                              if (document.type === "ITINERARY") {
                                void updateItineraryStatus(
                                  document,
                                  itineraryStatusDrafts[document.id] ??
                                    document.status
                                );
                              } else {
                                void updateQuotationStatus(
                                  document,
                                  quotationStatusDrafts[document.id] ??
                                    document.status
                                );
                              }
                            }}
                            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-blue-500/30 bg-blue-500/10 text-blue-300 transition hover:bg-blue-500/20 disabled:cursor-not-allowed disabled:border-[#334155] disabled:bg-[#111827] disabled:text-slate-600 disabled:opacity-70"
                          >
                            {actionLoading === document.id ? (
                              <span className="text-[10px]">...</span>
                            ) : (
                              <ActionIcon name="update" />
                            )}
                          </button>
                        </div>

                        {/* Delete / soft cancellation - always visible */}
                        <button
                          type="button"
                          aria-label={`Delete ${document.reference}`}
                          title={
                            canCancelDocument(document)
                              ? "Delete (soft cancel)"
                              : "This document cannot be cancelled by your account"
                          }
                          disabled={
                            actionLoading === document.id ||
                            !canCancelDocument(document)
                          }
                          onClick={() => void cancelDocument(document)}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-red-500/30 bg-red-500/10 text-red-300 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:border-[#334155] disabled:bg-[#111827] disabled:text-slate-600 disabled:opacity-70"
                        >
                          {actionLoading === document.id ? (
                            <span className="text-[10px]">...</span>
                          ) : (
                            <ActionIcon name="delete" />
                          )}
                        </button>

                        {/* One Share button */}
                        <button
                          type="button"
                          onClick={() => setShareDocument(document)}
                          className="rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1.5 text-[10px] font-medium text-emerald-300 transition hover:bg-emerald-500/20"
                        >
                          Share
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col gap-3 border-t border-[#1E293B] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-[11px] text-slate-500">
            {pagination && pagination.total > 0 ? (
              <>
                Showing{" "}
                <span className="font-medium text-slate-300">
                  {(pagination.page - 1) * pagination.pageSize + 1}
                </span>
                {" – "}
                <span className="font-medium text-slate-300">
                  {Math.min(
                    pagination.page * pagination.pageSize,
                    pagination.total
                  )}
                </span>
                {" of "}
                <span className="font-medium text-slate-300">
                  {pagination.total}
                </span>
                {" documents"}
              </>
            ) : (
              "No documents to display"
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!pagination?.hasPreviousPage || loading}
              onClick={() =>
                setPage((current) => Math.max(1, current - 1))
              }
              className="rounded-lg border border-[#334155] px-3 py-2 text-xs font-medium text-slate-300 hover:bg-[#172235] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            <span className="min-w-[80px] text-center text-xs text-slate-400">
              Page {pagination?.page ?? 1} of{" "}
              {pagination?.totalPages ?? 0}
            </span>

            <button
              type="button"
              disabled={!pagination?.hasNextPage || loading}
              onClick={() => setPage((current) => current + 1)}
              className="rounded-lg border border-[#334155] px-3 py-2 text-xs font-medium text-slate-300 hover:bg-[#172235] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>

        {currentUserRole === "STAFF" && (
          <div className="border-t border-[#1E293B] bg-[#080F1D] px-5 py-3">
            <p className="text-[10px] text-slate-500">
              You have view-only access. Contact your agency OWNER or ADMIN to edit or cancel documents.
            </p>
          </div>
        )}
      </section>

      {/* Share popup */}
      {shareDocument && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShareDocument(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="share-dialog-title"
            className="w-full max-w-md rounded-2xl border border-[#263449] bg-[#080F1D] p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3
                  id="share-dialog-title"
                  className="text-lg font-semibold text-white"
                >
                  Share document
                </h3>

                <p className="mt-1 text-xs text-slate-400">
                  {shareDocument.reference} ·{" "}
                  {shareDocument.type === "ITINERARY"
                    ? "Itinerary"
                    : "Quotation"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShareDocument(null)}
                aria-label="Close share dialog"
                className="rounded-lg border border-[#263449] px-2.5 py-1.5 text-sm text-slate-400 hover:bg-[#172235] hover:text-white"
              >
                ✕
              </button>
            </div>

            <p className="mt-4 text-sm text-slate-400">
              Choose how you want to share this document with{" "}
              <span className="font-medium text-slate-200">
                {shareDocument.customer.name}
              </span>.
            </p>

            <div className="mt-5 space-y-3">
              <button
                type="button"
                disabled={!shareDocument.customer.email}
                onClick={() => shareByEmail(shareDocument)}
                className="flex w-full items-center gap-3 rounded-xl border border-[#263449] bg-[#0B1424] p-4 text-left transition hover:border-blue-500/50 hover:bg-[#101D32] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10 text-xl text-blue-400">
                  ✉
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-white">
                    Email
                  </span>

                  <span className="mt-1 block truncate text-xs text-slate-400">
                    {shareDocument.customer.email ||
                      "Customer email address unavailable"}
                  </span>
                </span>

                <span className="text-slate-500">→</span>
              </button>

              <button
                type="button"
                disabled={!shareDocument.customer.phone}
                onClick={() => shareByWhatsApp(shareDocument)}
                className="flex w-full items-center gap-3 rounded-xl border border-[#263449] bg-[#0B1424] p-4 text-left transition hover:border-emerald-500/50 hover:bg-[#101D32] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 text-xl text-emerald-400">
                  ☎
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-white">
                    WhatsApp
                  </span>

                  <span className="mt-1 block truncate text-xs text-slate-400">
                    {shareDocument.customer.phone ||
                      "Customer phone number unavailable"}
                  </span>
                </span>

                <span className="text-slate-500">→</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShareDocument(null)}
              className="mt-5 w-full rounded-lg border border-[#334155] px-4 py-2.5 text-xs font-medium text-slate-300 transition hover:bg-[#172235]"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}
