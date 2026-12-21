"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Eye,
  FileText,
  Filter,
  Mail,
  MapPin,
  Pencil,
  RefreshCw,
  Search,
  Send,
  Share2,
  Trash2,
  Wallet,
  X,
  XCircle,
} from "lucide-react";

type DocumentType = "ITINERARY" | "QUOTATION" | "INVOICE";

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

  totalAmount?: number;
  amountPaid?: number;
  balanceDue?: number;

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
    invoices: number;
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
  "PARTIALLY_PAID",
  "PAID",
  "OVERDUE",
];

const ITINERARY_STATUS_OPTIONS = [
  "DRAFT",
  "READY",
  "SENT",
  "CONFIRMED",
  "CANCELLED",
];

const QUOTATION_STATUS_OPTIONS = [
  "DRAFT",
  "SENT",
  "CONFIRMED",
  "REJECTED",
  "EXPIRED",
  "CANCELLED",
];

const PAGE_SIZE = 10;

function formatDate(value: string | null | undefined) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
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

function formatStatus(status: string) {
  return status.replaceAll("_", " ");
}

function statusStyle(status: string) {
  const styles: Record<string, string> = {
    DRAFT: "border-slate-500/20 bg-slate-500/10 text-muted-foreground",
    READY:
      "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    SENT:
      "border-violet-500/20 bg-violet-500/10 text-violet-700 dark:text-violet-400",
    CONFIRMED:
      "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    PAID:
      "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    PARTIALLY_PAID:
      "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400",
    OVERDUE:
      "border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-400",
    REJECTED:
      "border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-400",
    CANCELLED:
      "border-slate-500/20 bg-slate-500/10 text-muted-foreground",
    EXPIRED:
      "border-orange-500/20 bg-orange-500/10 text-orange-700 dark:text-orange-400",
  };

  return (
    styles[status] ||
    "border-slate-500/20 bg-slate-500/10 text-muted-foreground"
  );
}

function documentTypeStyle(type: DocumentType) {
  const styles: Record<DocumentType, string> = {
    ITINERARY:
      "border-purple-500/20 bg-purple-500/10 text-purple-700 dark:text-purple-300",
    QUOTATION:
      "border-blue-500/20 bg-blue-500/10 text-blue-700 dark:text-blue-300",
    INVOICE:
      "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  };

  return styles[type];
}

function DocumentTypeIcon({ type }: { type: DocumentType }) {
  const className = "h-4 w-4";

  if (type === "ITINERARY") {
    return <MapPin className={className} />;
  }

  if (type === "QUOTATION") {
    return <FileText className={className} />;
  }

  return <Wallet className={className} />;
}

function ActionIcon({
  name,
}: {
  name: "edit" | "update" | "delete";
}) {
  if (name === "edit") return <Pencil className="h-4 w-4" />;

  if (name === "update") return <RefreshCw className="h-4 w-4" />;

  return <Trash2 className="h-4 w-4" />;
}

function DocumentTypeBadge({ type }: { type: DocumentType }) {
  const labels: Record<DocumentType, string> = {
    ITINERARY: "Itinerary",
    QUOTATION: "Quotation",
    INVOICE: "Invoice",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 py-1.5 text-[10px] font-semibold ${documentTypeStyle(type)}`}
    >
      <DocumentTypeIcon type={type} />
      {labels[type]}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[10px] font-semibold ${statusStyle(status)}`}
    >
      {status === "PAID" || status === "CONFIRMED" ? (
        <CheckCircle2 className="h-3 w-3" />
      ) : status === "CANCELLED" || status === "REJECTED" ? (
        <XCircle className="h-3 w-3" />
      ) : status === "OVERDUE" ? (
        <Clock3 className="h-3 w-3" />
      ) : (
        <span className="h-1.5 w-1.5 rounded-full bg-current" />
      )}

      {formatStatus(status)}
    </span>
  );
}

function ActionButton({
  children,
  label,
  onClick,
  disabled = false,
  variant = "default",
}: {
  children: React.ReactNode;
  label: string;
  onClick?: () => void;
  disabled?: boolean;
  variant?: "default" | "blue" | "red" | "green";
}) {
  const variants = {
    default:
      "border-border bg-secondary text-foreground hover:border-primary/40 hover:bg-accent",
    blue:
      "border-blue-500/25 bg-blue-500/10 text-blue-700 dark:text-blue-300 hover:bg-blue-500/20",
    red:
      "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300 hover:bg-rose-500/20",
    green:
      "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20",
  };

  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition disabled:cursor-not-allowed disabled:opacity-30 ${variants[variant]}`}
    >
      {children}
    </button>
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
      invoices: 0,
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

  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const [itineraryStatusDrafts, setItineraryStatusDrafts] =
    useState<Record<string, string>>({});

  const [quotationStatusDrafts, setQuotationStatusDrafts] =
    useState<Record<string, string>>({});

  const [shareDocument, setShareDocument] =
    useState<DashboardDocument | null>(null);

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
        pageSize: String(PAGE_SIZE),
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
        throw new Error(data.error || "Unable to load documents.");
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
    switch (document.type) {
      case "ITINERARY":
        return `/dashboard/itineraries/${document.id}`;

      case "QUOTATION":
        return `/dashboard/quotations/${document.id}`;

      case "INVOICE":
        return `/dashboard/invoices/${document.id}`;
    }
  }

  function editLink(document: DashboardDocument) {
    if (document.type === "ITINERARY") {
      return `/dashboard/itineraries/${document.id}/edit`;
    }

    return `/dashboard/quotations/${document.id}`;
  }

  function canEditDocument(document: DashboardDocument) {
    if (!canManage || document.linkedInvoice) return false;

    if (document.status === "CANCELLED") return false;

    if (document.type === "QUOTATION") {
      return document.status === "DRAFT";
    }

    if (document.type === "INVOICE") {
      return false;
    }

    return true;
  }

  // Only OWNER and ADMIN can move itineraries and quotations to the bin.
  // Invoices are never eligible for this action.
  function canMoveToBin(document: DashboardDocument) {
    return canManage && document.type !== "INVOICE";
  }

  async function moveToBin(document: DashboardDocument) {
    if (!canMoveToBin(document)) return;

    const confirmed = window.confirm(
      `Move ${document.reference} to the Recycle Bin?\n\nYou can restore it within 30 days. After 30 days, it will be permanently deleted automatically.`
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
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "MOVE_TO_BIN",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to move document to Recycle Bin."
        );
      }

      await loadDocuments();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to move document to Recycle Bin."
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
      `Change itinerary ${document.reference} status to ${formatStatus(nextStatus)}?`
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

    if (!QUOTATION_STATUS_OPTIONS.includes(nextStatus)) return;

    let reason: string | undefined;

    if (nextStatus === "REJECTED") {
      reason = window.prompt("Enter the rejection reason:") || "";

      if (!reason.trim()) {
        window.alert("A rejection reason is required.");
        return;
      }
    }

    const confirmed = window.confirm(
      `Change quotation ${document.reference} status to ${formatStatus(nextStatus)}?`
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
          : "Unable to update quotation status."
      );
    } finally {
      setActionLoading(null);
    }
  }

  function shareByEmail(document: DashboardDocument) {
    if (!document.customer.email) return;

    const subject = encodeURIComponent(
      `${document.type === "ITINERARY" ? "Travel Itinerary" : document.type === "INVOICE" ? "Invoice" : "Quotation"} - ${document.reference}`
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

  const hasActiveFilters =
    Boolean(search.trim()) ||
    type !== "ALL" ||
    Boolean(status) ||
    sort !== "NEWEST";

  return (
    <>
      <section className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm shadow-black/[0.03] dark:shadow-black/10">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-border p-5 xl:flex-row xl:items-center">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10 text-blue-700 dark:text-blue-400">
                <FileText className="h-4 w-4" />
              </div>

              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Travel Documents
                </h2>

                <p className="mt-0.5 text-xs text-muted-foreground">
                  Manage itineraries, quotations and invoices in one place
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-xl border border-border bg-muted/60 px-3 py-2.5">
              <p className="text-[10px] text-muted-foreground">Itineraries</p>
              <p className="mt-1 text-lg font-semibold text-purple-700 dark:text-purple-300">
                {summary.itineraries}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-muted/60 px-3 py-2.5">
              <p className="text-[10px] text-muted-foreground">Quotations</p>
              <p className="mt-1 text-lg font-semibold text-blue-700 dark:text-blue-300">
                {summary.quotations}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-muted/60 px-3 py-2.5">
              <p className="text-[10px] text-muted-foreground">Invoices</p>
              <p className="mt-1 text-lg font-semibold text-emerald-700 dark:text-emerald-300">
                {summary.invoices}
              </p>
            </div>

            <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 px-3 py-2.5">
              <p className="text-[10px] text-blue-700 dark:text-blue-300/70">
                Total documents
              </p>
              <p className="mt-1 text-lg font-semibold text-blue-700 dark:text-blue-300">
                {summary.total}
              </p>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="space-y-4 border-b border-border p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
            <Filter className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" />
            Find and filter documents
          </div>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <label
                htmlFor="documents-search"
                className="mb-1.5 block text-[11px] font-medium text-muted-foreground"
              >
                Search documents
              </label>

              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                <input
                  id="documents-search"
                  type="search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Reference, customer or email..."
                  className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-xs text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10"
                />
              </div>
            </div>

            <div className="lg:col-span-3">
              <label
                htmlFor="documents-type"
                className="mb-1.5 block text-[11px] font-medium text-muted-foreground"
              >
                Document type
              </label>

              <div className="relative">
                <select
                  id="documents-type"
                  value={type}
                  onChange={(event) => {
                    setType(event.target.value);
                    setPage(1);
                  }}
                  className="h-10 w-full appearance-none rounded-lg border border-border bg-background px-3 pr-9 text-xs text-foreground outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10"
                >
                  <option value="ALL">All documents</option>
                  <option value="ITINERARY">Itineraries</option>
                  <option value="QUOTATION">Quotations</option>
                  <option value="INVOICE">Invoices</option>
                </select>

                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              </div>
            </div>

            <div className="lg:col-span-2">
              <label
                htmlFor="documents-status"
                className="mb-1.5 block text-[11px] font-medium text-muted-foreground"
              >
                Status
              </label>

              <div className="relative">
                <select
                  id="documents-status"
                  value={status}
                  onChange={(event) => {
                    setStatus(event.target.value);
                    setPage(1);
                  }}
                  className="h-10 w-full appearance-none rounded-lg border border-border bg-background px-3 pr-9 text-xs text-foreground outline-none transition focus:border-blue-500"
                >
                  <option value="">All statuses</option>

                  {STATUS_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {formatStatus(option)}
                    </option>
                  ))}
                </select>

                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              </div>
            </div>

            <div className="lg:col-span-2">
              <label
                htmlFor="documents-sort"
                className="mb-1.5 block text-[11px] font-medium text-muted-foreground"
              >
                Sort by
              </label>

              <div className="relative">
                <select
                  id="documents-sort"
                  value={sort}
                  onChange={(event) => {
                    setSort(event.target.value);
                    setPage(1);
                  }}
                  className="h-10 w-full appearance-none rounded-lg border border-border bg-background px-3 pr-9 text-xs text-foreground outline-none transition focus:border-blue-500"
                >
                  <option value="NEWEST">Newest first</option>
                  <option value="OLDEST">Oldest first</option>
                </select>

                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              </div>
            </div>

            <div className="flex items-end lg:col-span-1">
              <button
                type="button"
                onClick={resetFilters}
                disabled={!hasActiveFilters}
                title="Reset filters"
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-border bg-secondary px-3 text-xs font-medium text-foreground transition hover:border-blue-500/30 hover:bg-blue-500/5 hover:text-blue-700 dark:hover:text-blue-300 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span className="lg:hidden">Reset filters</span>
              </button>
            </div>
          </div>

          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] text-muted-foreground">
                Active filters:
              </span>

              {type !== "ALL" && (
                <span className="rounded-md border border-blue-500/20 bg-blue-500/10 px-2 py-1 text-[10px] text-blue-700 dark:text-blue-300">
                  {type}
                </span>
              )}

              {status && (
                <span className="rounded-md border border-border bg-secondary px-2 py-1 text-[10px] text-foreground">
                  {formatStatus(status)}
                </span>
              )}

              {search.trim() && (
                <span className="max-w-[200px] truncate rounded-md border border-border bg-secondary px-2 py-1 text-[10px] text-foreground">
                  Search: {search}
                </span>
              )}

              <button
                type="button"
                onClick={resetFilters}
                className="text-[10px] font-medium text-blue-700 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
              >
                Clear all
              </button>
            </div>
          )}
        </div>

        {/* Error */}
        {error && (
          <div
            role="alert"
            className="mx-5 mt-4 flex items-start gap-2 rounded-lg border border-rose-500/20 bg-rose-500/5 px-4 py-3 text-xs text-rose-700 dark:text-rose-300"
          >
            <XCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1120px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-muted/70 text-[10px] uppercase tracking-wider text-muted-foreground">
                <th className="px-5 py-4 font-semibold">Reference</th>
                <th className="px-4 py-4 font-semibold">Type</th>
                <th className="px-4 py-4 font-semibold">Customer</th>
                <th className="px-4 py-4 font-semibold">Date</th>
                <th className="px-4 py-4 font-semibold">Amount</th>
                <th className="px-4 py-4 font-semibold">Status</th>
                <th className="sticky right-0 z-20 min-w-[220px] bg-secondary px-5 py-4 text-right font-semibold shadow-sm">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border">
              {loading ? (
                Array.from({ length: 4 }).map((_, index) => (
                  <tr key={index}>
                    {Array.from({ length: 7 }).map((__, cell) => (
                      <td key={cell} className="px-4 py-5">
                        <div className="h-3 animate-pulse rounded bg-accent" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : documents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-16 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-secondary text-muted-foreground">
                      <FileText className="h-5 w-5" />
                    </div>

                    <p className="mt-4 text-sm font-semibold text-foreground">
                      No documents found
                    </p>

                    <p className="mt-1 text-xs text-muted-foreground">
                      Try changing your search or filters.
                    </p>

                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="mt-4 text-xs font-medium text-blue-700 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                      >
                        Clear filters
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                documents.map((document) => {
                  const isInvoice = document.type === "INVOICE";
                  const isBusy = actionLoading === document.id;

                  const draftStatus =
                    document.type === "ITINERARY"
                      ? itineraryStatusDrafts[document.id] ??
                        document.status
                      : quotationStatusDrafts[document.id] ??
                        document.status;

                  const canUpdateStatus =
                    canManage &&
                    !isInvoice &&
                    !document.linkedInvoice &&
                    !["CANCELLED", "REJECTED", "EXPIRED"].includes(
                      document.status
                    );

                  return (
                    <tr
                      key={`${document.type}-${document.id}`}
                      className="group transition-colors hover:bg-accent/70"
                    >
                      {/* Reference */}
                      <td className="px-5 py-4">
                        <Link
                          href={documentLink(document)}
                          className="text-xs font-semibold text-blue-700 transition hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                        >
                          {document.reference}
                        </Link>

                        <p className="mt-1 max-w-[180px] truncate text-[10px] text-muted-foreground">
                          {document.title}
                        </p>
                      </td>

                      {/* Document Type */}
                      <td className="px-4 py-4">
                        <DocumentTypeBadge type={document.type} />
                      </td>

                      {/* Customer */}
                      <td className="px-4 py-4">
                        <p className="text-xs font-medium text-foreground">
                          {document.customer.name || "Unknown customer"}
                        </p>

                        <p className="mt-1 max-w-[170px] truncate text-[10px] text-muted-foreground">
                          {document.customer.email || "No email"}
                        </p>
                      </td>

                      {/* Date */}
                      <td className="px-4 py-4">
                        <p className="whitespace-nowrap text-xs text-foreground">
                          {formatDate(document.documentDate)}
                        </p>

                        {document.endDate && document.type === "ITINERARY" && (
                          <p className="mt-1 whitespace-nowrap text-[10px] text-muted-foreground">
                            to {formatDate(document.endDate)}
                          </p>
                        )}
                      </td>

                      {/* Amount */}
                      <td className="px-4 py-4">
                        {document.amounts.length > 0 ? (
                          <div className="space-y-1">
                            {document.amounts.map((amount) => (
                              <p
                                key={amount.currencyCode}
                                className="whitespace-nowrap text-xs font-semibold text-foreground"
                              >
                                {formatMoney(
                                  amount.amount,
                                  amount.currencyCode
                                )}
                              </p>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            Not set
                          </span>
                        )}

                        {isInvoice && (
                          <div className="mt-1.5 space-y-0.5">
                            <p className="whitespace-nowrap text-[10px] text-emerald-700 dark:text-emerald-400">
                              Paid:{" "}
                              {formatMoney(
                                document.amountPaid ?? 0,
                                document.amounts[0]?.currencyCode ?? "LKR"
                              )}
                            </p>

                            <p className="whitespace-nowrap text-[10px] text-muted-foreground">
                              Balance:{" "}
                              {formatMoney(
                                document.balanceDue ?? 0,
                                document.amounts[0]?.currencyCode ?? "LKR"
                              )}
                            </p>
                          </div>
                        )}
                      </td>

                      {/* Status */}
                      <td className="px-4 py-4">
                        <StatusBadge status={document.status} />

                        {document.linkedInvoice && (
                          <Link
                            href={`/dashboard/invoices/${document.linkedInvoice.id}`}
                            className="mt-1.5 block text-[10px] text-emerald-700 transition hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300"
                          >
                            Invoice: {document.linkedInvoice.invoiceNumber}
                          </Link>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="sticky right-0 z-10 bg-card px-4 py-4 text-right shadow-sm transition-colors group-hover:bg-secondary">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={documentLink(document)}
                            title="View document"
                            aria-label={`View ${document.reference}`}
                            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-secondary text-foreground transition hover:border-blue-500/30 hover:bg-blue-500/10 hover:text-blue-700 dark:hover:text-blue-300"
                          >
                            <Eye className="h-4 w-4" />
                          </Link>

                          {isInvoice ? (
                            <ActionButton
                              label="Invoice details and payment management"
                              variant="blue"
                              onClick={() => {
                                window.location.href = documentLink(document);
                              }}
                            >
                              <Wallet className="h-4 w-4" />
                            </ActionButton>
                          ) : (
                            <>
                              <Link
                                href={editLink(document)}
                                aria-label={`Edit ${document.reference}`}
                                title="Edit document"
                                className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition ${
                                  canEditDocument(document)
                                    ? "border-blue-500/25 bg-blue-500/10 text-blue-700 hover:bg-blue-500/20 dark:text-blue-300"
                                    : "pointer-events-none cursor-not-allowed border-border bg-secondary text-muted-foreground/70 opacity-40"
                                }`}
                                aria-disabled={!canEditDocument(document)}
                                tabIndex={
                                  canEditDocument(document) ? 0 : -1
                                }
                              >
                                <ActionIcon name="edit" />
                              </Link>

                              <div className="hidden items-center gap-1.5 xl:flex">
                                <select
                                  aria-label={`Select status for ${document.reference}`}
                                  value={draftStatus}
                                  disabled={!canUpdateStatus || isBusy}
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
                                  className="h-9 max-w-[105px] rounded-lg border border-border bg-background px-2 text-[10px] text-foreground outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                  {(document.type === "ITINERARY"
                                    ? ITINERARY_STATUS_OPTIONS
                                    : QUOTATION_STATUS_OPTIONS
                                  ).map((option) => (
                                    <option key={option} value={option}>
                                      {formatStatus(option)}
                                    </option>
                                  ))}
                                </select>

                                <ActionButton
                                  label="Save status change"
                                  variant="blue"
                                  disabled={
                                    !canUpdateStatus ||
                                    isBusy ||
                                    draftStatus === document.status
                                  }
                                  onClick={() => {
                                    if (document.type === "ITINERARY") {
                                      void updateItineraryStatus(
                                        document,
                                        draftStatus
                                      );
                                    } else {
                                      void updateQuotationStatus(
                                        document,
                                        draftStatus
                                      );
                                    }
                                  }}
                                >
                                  {isBusy ? (
                                    <RefreshCw className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <ActionIcon name="update" />
                                  )}
                                </ActionButton>
                              </div>

                              <ActionButton
                                label="Move to Recycle Bin"
                                variant="red"
                                disabled={!canMoveToBin(document) || isBusy}
                                onClick={() => void moveToBin(document)}
                              >
                                {isBusy ? (
                                  <RefreshCw className="h-4 w-4 animate-spin" />
                                ) : (
                                  <ActionIcon name="delete" />
                                )}
                              </ActionButton>
                            </>
                          )}

                          <ActionButton
                            label="Share document"
                            variant="green"
                            onClick={() => setShareDocument(document)}
                          >
                            <Share2 className="h-4 w-4" />
                          </ActionButton>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile status actions */}
        <div className="border-t border-border px-5 py-3 xl:hidden">
          <p className="text-[10px] text-muted-foreground">
            On smaller screens, use View to open a document and manage its
            details there.
          </p>
        </div>

        {/* Pagination */}
        <div className="flex flex-col gap-3 border-t border-border bg-muted/40 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11px] text-muted-foreground">
            {pagination && pagination.total > 0 ? (
              <>
                Showing{" "}
                <span className="font-semibold text-foreground">
                  {(pagination.page - 1) * pagination.pageSize + 1}
                </span>
                {" – "}
                <span className="font-semibold text-foreground">
                  {Math.min(
                    pagination.page * pagination.pageSize,
                    pagination.total
                  )}
                </span>
                {" of "}
                <span className="font-semibold text-foreground">
                  {pagination.total}
                </span>
                {" documents"}
              </>
            ) : (
              "No documents to display"
            )}
          </p>

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <button
              type="button"
              disabled={!pagination?.hasPreviousPage || loading}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-secondary px-3 text-xs font-medium text-foreground transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Previous
            </button>

            <span className="min-w-[90px] text-center text-xs text-muted-foreground">
              Page {pagination?.page ?? 1} of{" "}
              {pagination?.totalPages ?? 0}
            </span>

            <button
              type="button"
              disabled={!pagination?.hasNextPage || loading}
              onClick={() => setPage((current) => current + 1)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-secondary px-3 text-xs font-medium text-foreground transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {currentUserRole === "STAFF" && (
          <div className="border-t border-border bg-muted/50 px-5 py-3">
            <p className="text-[10px] text-muted-foreground">
              You have view-only access. Contact your agency OWNER or ADMIN to
              edit or move documents to the Recycle Bin.
            </p>
          </div>
        )}
      </section>

      {/* Share dialog */}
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
            className="w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3
                  id="share-dialog-title"
                  className="text-lg font-semibold text-foreground"
                >
                  Share document
                </h3>

                <p className="mt-1 text-xs text-muted-foreground">
                  {shareDocument.reference} ·{" "}
                  {shareDocument.type === "ITINERARY"
                    ? "Itinerary"
                    : shareDocument.type === "INVOICE"
                      ? "Invoice"
                      : "Quotation"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShareDocument(null)}
                aria-label="Close share dialog"
                className="rounded-lg border border-border p-2 text-muted-foreground transition hover:bg-accent hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 text-sm text-muted-foreground">
              Choose how you want to share this document with{" "}
              <span className="font-medium text-foreground">
                {shareDocument.customer.name}
              </span>.
            </p>

            <div className="mt-5 space-y-3">
              <button
                type="button"
                disabled={!shareDocument.customer.email}
                onClick={() => shareByEmail(shareDocument)}
                className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-4 text-left transition hover:border-blue-500/50 hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10 text-blue-700 dark:text-blue-400">
                  <Mail className="h-5 w-5" />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-foreground">
                    Email
                  </span>

                  <span className="mt-1 block truncate text-xs text-muted-foreground">
                    {shareDocument.customer.email ||
                      "Customer email address unavailable"}
                  </span>
                </span>

                <Send className="h-4 w-4 text-muted-foreground" />
              </button>

              <button
                type="button"
                disabled={!shareDocument.customer.phone}
                onClick={() => shareByWhatsApp(shareDocument)}
                className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-4 text-left transition hover:border-emerald-500/50 hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                  <Share2 className="h-5 w-5" />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-foreground">
                    WhatsApp
                  </span>

                  <span className="mt-1 block truncate text-xs text-muted-foreground">
                    {shareDocument.customer.phone ||
                      "Customer phone number unavailable"}
                  </span>
                </span>

                <Send className="h-4 w-4 text-muted-foreground" />
              </button>
            </div>

            <p className="mt-4 text-[10px] leading-5 text-muted-foreground">
              This opens your email or WhatsApp application with a prepared
              message. It does not attach a PDF or record successful delivery.
            </p>

            <button
              type="button"
              onClick={() => setShareDocument(null)}
              className="mt-4 w-full rounded-lg border border-border px-4 py-2.5 text-xs font-medium text-foreground transition hover:bg-accent"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}