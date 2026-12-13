
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";



type QuotationStatus =
  | "DRAFT"
  | "SENT"
  | "CONFIRMED"
  | "REJECTED"
  | "EXPIRED"
  | "CANCELLED";

interface Quotation {
  id: string;
  quotationNumber: string;
  status: QuotationStatus;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string | null;
  agencyName: string | null;
  agencyEmail: string | null;
  agencyPhone: string | null;
  agencyAddress: string | null;
  issueDate: string;
  validUntil: string;
  currencyCode: string;
  totalAmount: number | string;
  createdAt: string;
}

const quotationStatuses: QuotationStatus[] = [
  "DRAFT",
  "SENT",
  "CONFIRMED",
  "REJECTED",
  "EXPIRED",
  "CANCELLED",
];

function money(value: number | string, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: /^[A-Z]{3}$/.test(currency) ? currency : "USD",
  }).format(Number(value) || 0);
}

function date(value: string) {
  return new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function statusStyle(status: string) {
  switch (status) {
    case "CONFIRMED":
      return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
    case "SENT":
      return "bg-blue-500/10 text-blue-400 border-blue-500/20";
    case "REJECTED":
      return "bg-red-500/10 text-red-400 border-red-500/20";
    case "EXPIRED":
      return "bg-orange-500/10 text-orange-400 border-orange-500/20";
    case "CANCELLED":
      return "bg-slate-500/10 text-slate-400 border-slate-500/20";
    default:
      return "bg-amber-500/10 text-amber-400 border-amber-500/20";
  }
}

function formatStatus(status: string) {
  return status.replaceAll("_", " ");
}

// Prepare a phone number for WhatsApp
// Prepare a phone number for WhatsApp
function formatWhatsAppNumber(phone: string) {
  let number = phone.replace(/\D/g, "");

  // Convert Sri Lankan local mobile numbers to international format.
  if (number.startsWith("0")) {
    number = `94${number.slice(1)}`;
  }

  return number;
}

// Create the quotation message for email and WhatsApp
function createQuotationMessage(quotation: Quotation) {
  return [
    `Hello ${quotation.customerName},`,
    "",
    "Thank you for choosing us for your travel arrangements.",
    "",
    "Please find your quotation details below:",
    `Quotation Number: ${quotation.quotationNumber}`,
    `Issue Date: ${date(quotation.issueDate)}`,
    `Valid Until: ${date(quotation.validUntil)}`,
    `Total Amount: ${money(quotation.totalAmount, quotation.currencyCode)}`,
    "",
    "Please contact us if you have any questions or would like to proceed with your booking.",
    "",
    "Thank you!",
    "",
    "Best regards,",
    quotation.agencyName || "Our Team",
    ...(quotation.agencyEmail ? [`Email: ${quotation.agencyEmail}`] : []),
    ...(quotation.agencyPhone ? [`Phone: ${quotation.agencyPhone}`] : []),
    ...(quotation.agencyAddress ? [quotation.agencyAddress] : []),
  ].join("\n");
}

export default function QuotationsPage() {
  const router = useRouter();

  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Load quotations
  const loadQuotations = useCallback(
    async (showLoading = true) => {
      if (showLoading) {
        setLoading(true);
      }

      setError("");

      try {
        const params = new URLSearchParams();

        if (search.trim()) {
          params.set("search", search.trim());
        }

        if (status) {
          params.set("status", status);
        }

        const response = await fetch(
          `/api/quotations?${params.toString()}`,
          {
            cache: "no-store",
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Failed to load quotations.");
        }

        setQuotations(data.quotations || []);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading quotations."
        );
      } finally {
        if (showLoading) {
          setLoading(false);
        }
      }
    },
    [search, status]
  );

  // Initial loading and filter updates
  useEffect(() => {
    const timeout = setTimeout(() => {
      loadQuotations();
    }, 300);

    return () => clearTimeout(timeout);
  }, [loadQuotations]);

  // Reload quotations when the selected agency changes.
  useEffect(() => {
    const handleAgencyChange = () => {
      setSearch("");
      setStatus("");
      loadQuotations();
    };

    window.addEventListener("agency-changed", handleAgencyChange);

    return () => {
      window.removeEventListener("agency-changed", handleAgencyChange);
    };
  }, [loadQuotations]);

  // Change quotation status
  const handleStatusChange = async (
    quotation: Quotation,
    newStatus: QuotationStatus
  ) => {
    if (newStatus === quotation.status || updatingId) {
      return;
    }

    let reason: string | undefined;

    if (newStatus === "REJECTED") {
      const enteredReason = window.prompt(
        "Please enter the reason for rejecting this quotation:"
      );

      if (enteredReason === null) return;

      reason = enteredReason.trim();

      if (!reason) {
        window.alert("A rejection reason is required.");
        return;
      }

      if (reason.length > 1000) {
        window.alert(
          "Rejection reason cannot exceed 1000 characters."
        );
        return;
      }
    }

    if (newStatus === "CANCELLED") {
      const confirmed = window.confirm(
        `Are you sure you want to cancel quotation ${quotation.quotationNumber}?`
      );

      if (!confirmed) return;
    }

    try {
      setUpdatingId(quotation.id);

      const response = await fetch(
        `/api/quotations/${quotation.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "SET_STATUS",
            status: newStatus,
            reason,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Failed to update quotation status."
        );
      }

      setQuotations((current) =>
        current.map((item) =>
          item.id === quotation.id
            ? { ...item, status: newStatus }
            : item
        )
      );

      await loadQuotations(false);

      window.alert(
        `Quotation ${quotation.quotationNumber} status changed to ${formatStatus(
          newStatus
        )} successfully.`
      );
    } catch (err) {
      window.alert(
        err instanceof Error
          ? err.message
          : "Something went wrong while updating the quotation."
      );

      await loadQuotations(false);
    } finally {
      setUpdatingId(null);
    }
  };

  // Open email app with quotation details
  const handleEmailShare = (quotation: Quotation) => {
    if (!quotation.customerEmail) {
      window.alert("This customer does not have an email address.");
      return;
    }

    const subject = `Travel Quotation ${quotation.quotationNumber}`;

    const body = createQuotationMessage(quotation);

    const emailUrl =
      `mailto:${quotation.customerEmail}` +
      `?subject=${encodeURIComponent(subject)}` +
      `&body=${encodeURIComponent(body)}`;

    window.location.href = emailUrl;
  };

  // Open WhatsApp with quotation details
  const handleWhatsAppShare = (quotation: Quotation) => {
    if (!quotation.customerPhone) {
      window.alert("This customer does not have a phone number.");
      return;
    }

    const phone = formatWhatsAppNumber(quotation.customerPhone);

    if (!/^\d{8,15}$/.test(phone)) {
      window.alert(
        "This phone number is not valid for WhatsApp. Please update the customer's phone number with the correct international country code."
      );
      return;
    }

    const message = createQuotationMessage(quotation);

    const whatsappUrl =
      `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;

    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  };

  // Statistics
  const statistics = useMemo(() => {
    return {
      total: quotations.length,

      drafts: quotations.filter(
        (quotation) => quotation.status === "DRAFT"
      ).length,

      sent: quotations.filter(
        (quotation) => quotation.status === "SENT"
      ).length,

      confirmed: quotations.filter(
        (quotation) => quotation.status === "CONFIRMED"
      ).length,
    };
  }, [quotations]);

  return (
    <div className="app-page-container max-w-6xl space-y-6 py-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-white">
            Quotations
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            Create, manage and track your customer quotations.
          </p>
        </div>

        <button
          onClick={() => router.push("/dashboard/documents")}
          className="app-button-primary rounded-lg px-5 py-2.5 text-sm font-medium"
        >
          + Create Quotation
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="app-card rounded-xl border border-[#1E293B] p-5">
          <p className="text-sm text-slate-400">Total Quotations</p>
          <p className="mt-3 text-2xl font-semibold text-white">
            {statistics.total}
          </p>
        </div>

        <div className="app-card rounded-xl border border-[#1E293B] p-5">
          <p className="text-sm text-slate-400">Draft Quotations</p>
          <p className="mt-3 text-2xl font-semibold text-amber-400">
            {statistics.drafts}
          </p>
        </div>

        <div className="app-card rounded-xl border border-[#1E293B] p-5">
          <p className="text-sm text-slate-400">Sent Quotations</p>
          <p className="mt-3 text-2xl font-semibold text-blue-400">
            {statistics.sent}
          </p>
        </div>

        <div className="app-card rounded-xl border border-[#1E293B] p-5">
          <p className="text-sm text-slate-400">Confirmed Quotations</p>
          <p className="mt-3 text-2xl font-semibold text-emerald-400">
            {statistics.confirmed}
          </p>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="app-card flex flex-col gap-4 rounded-xl border border-[#1E293B] p-4 sm:flex-row">
        <div className="flex-1">
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search quotation number, customer name or email..."
            className="app-input w-full rounded-lg px-4 py-2.5 text-sm outline-none"
          />
        </div>

        <div className="sm:w-52">
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="app-input w-full rounded-lg px-3 py-2.5 text-sm outline-none"
          >
            <option value="">All Statuses</option>
            {quotationStatuses.map((item) => (
              <option key={item} value={item}>
                {formatStatus(item)}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={() => loadQuotations()}
          className="app-button-secondary rounded-lg px-4 py-2.5 text-sm"
        >
          Refresh
        </button>
      </div>

      {/* Quotation Table */}
      <div className="app-card overflow-hidden rounded-xl border border-[#1E293B]">
        <div className="flex items-center justify-between border-b border-[#1E293B] px-5 py-4">
          <div>
            <h2 className="font-semibold text-white">
              Quotation Directory
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              {quotations.length} quotation
              {quotations.length === 1 ? "" : "s"} found
            </p>
          </div>
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm text-slate-400">
            Loading quotations...
          </div>
        ) : error ? (
          <div className="px-5 py-12 text-center">
            <p className="text-sm text-red-400">{error}</p>

            <button
              onClick={() => loadQuotations()}
              className="app-button-secondary mt-4 rounded-lg px-4 py-2 text-sm"
            >
              Try Again
            </button>
          </div>
        ) : quotations.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#10192D]">
              <span className="text-xl text-blue-400">▤</span>
            </div>

            <h3 className="mt-4 font-medium text-white">
              No quotations found
            </h3>

            <p className="mt-2 text-sm text-slate-400">
              {search || status
                ? "Try changing your search or status filter."
                : "Create your first quotation to get started."}
            </p>

            {!search && !status && (
              <button
                onClick={() => router.push("/dashboard/documents")}
                className="app-button-primary mt-5 rounded-lg px-4 py-2.5 text-sm"
              >
                Create Quotation
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#1E293B] bg-[#080F1E] text-xs uppercase tracking-wider text-slate-400">
                  <th className="px-5 py-4 font-medium">Quotation</th>
                  <th className="px-5 py-4 font-medium">Customer</th>
                  <th className="px-5 py-4 font-medium">Issue Date</th>
                  <th className="px-5 py-4 font-medium">Valid Until</th>
                  <th className="px-5 py-4 font-medium">Total Amount</th>
                  <th className="px-5 py-4 font-medium">Status</th>
                  <th className="px-5 py-4 text-right font-medium">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>
                {quotations.map((quotation) => (
                  <tr
                    key={quotation.id}
                    className="border-b border-[#1E293B] transition hover:bg-[#10192D]/60"
                  >
                    <td className="px-5 py-4">
                      <p className="font-medium text-white">
                        {quotation.quotationNumber}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-medium text-slate-200">
                        {quotation.customerName}
                      </p>

                      {quotation.customerEmail && (
                        <p className="mt-1 text-xs text-slate-500">
                          {quotation.customerEmail}
                        </p>
                      )}

                      {quotation.customerPhone && (
                        <p className="mt-1 text-xs text-slate-500">
                          {quotation.customerPhone}
                        </p>
                      )}
                    </td>

                    <td className="px-5 py-4 text-slate-400">
                      {date(quotation.issueDate)}
                    </td>

                    <td className="px-5 py-4 text-slate-400">
                      {date(quotation.validUntil)}
                    </td>

                    <td className="px-5 py-4 font-medium text-white">
                      {money(
                        quotation.totalAmount,
                        quotation.currencyCode
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${statusStyle(
                          quotation.status
                        )}`}
                      >
                        {formatStatus(quotation.status)}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        {/* Email */}
                        <button
                          type="button"
                          onClick={() => handleEmailShare(quotation)}
                          disabled={!quotation.customerEmail}
                          title={
                            quotation.customerEmail
                              ? "Send quotation by email"
                              : "Customer email is not available"
                          }
                          aria-label={`Email quotation ${quotation.quotationNumber}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#334155] text-blue-400 transition hover:border-blue-500 hover:bg-blue-500/10 disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="17"
                            height="17"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <rect
                              x="3"
                              y="5"
                              width="18"
                              height="14"
                              rx="2"
                            />
                            <path d="m3 7 9 6 9-6" />
                          </svg>
                        </button>

                        {/* WhatsApp */}
                        <button
                          type="button"
                          onClick={() => handleWhatsAppShare(quotation)}
                          disabled={!quotation.customerPhone}
                          title={
                            quotation.customerPhone
                              ? "Send quotation by WhatsApp"
                              : "Customer phone number is not available"
                          }
                          aria-label={`WhatsApp quotation ${quotation.quotationNumber}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#334155] text-green-400 transition hover:border-green-500 hover:bg-green-500/10 disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="17"
                            height="17"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z" />
                            <path d="M8.5 9.5c.4 2.1 2 3.7 4 4.2" />
                          </svg>
                        </button>

                        {/* Status dropdown */}
                        <select
                          value={quotation.status}
                          disabled={updatingId === quotation.id}
                          onChange={(event) =>
                            handleStatusChange(
                              quotation,
                              event.target.value as QuotationStatus
                            )
                          }
                          className="app-input w-36 rounded-lg px-2 py-2 text-xs outline-none disabled:cursor-not-allowed disabled:opacity-50"
                          aria-label={`Change status for ${quotation.quotationNumber}`}
                        >
                          {quotationStatuses.map((item) => (
                            <option key={item} value={item}>
                              {formatStatus(item)}
                            </option>
                          ))}
                        </select>

                        {/* View */}
                        <button
                          onClick={() =>
                            router.push(
                              `/dashboard/quotations/${quotation.id}`
                            )
                          }
                          className="whitespace-nowrap rounded-lg border border-[#334155] px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-blue-500 hover:text-white"
                        >
                          View →
                        </button>
                      </div>

                      {updatingId === quotation.id && (
                        <p className="mt-1 text-right text-xs text-blue-400">
                          Updating...
                        </p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
