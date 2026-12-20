
"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

interface QuotationDocumentSettings {
  logoUrl: string | null;
  headerImageUrl: string | null;
  footerImageUrl: string | null;
  footerText: string | null;
  fontFamily: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  quotationTemplateId: string;
  quotationShowLogo: boolean;
  quotationShowFooter: boolean;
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

const defaultDocumentSettings: QuotationDocumentSettings = {
  logoUrl: null,
  headerImageUrl: null,
  footerImageUrl: null,
  footerText: null,
  fontFamily: "Arial",
  primaryColor: "#2563EB",
  secondaryColor: "#0F172A",
  accentColor: "#F59E0B",
  quotationTemplateId: "classic",
  quotationShowLogo: true,
  quotationShowFooter: true,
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

interface QuotationItem {
  id: string;
  category: string | null;
  name: string;
  description: string | null;
  quantity: number | string;
  unitPrice: number | string;
  lineTotal: number | string;
}

interface Quotation {
  id: string;
  quotationNumber: string;
  status: string;
  issueDate: string;
  validUntil: string;

  agencyName: string;
  agencyEmail: string | null;
  agencyPhone: string | null;
  agencyAddress: string | null;
  agencyLogoUrl: string | null;

  customerId: string;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string | null;
  customerAddress: string | null;

  currencyCode: string;
  subtotal: number | string;
  discount: number | string;
  tax: number | string;
  totalAmount: number | string;

  notes: string | null;
  termsAndConditions: string | null;
  rejectionReason: string | null;
  confirmedAt: string | null;
  rejectedAt: string | null;

  sourceItineraryId: string | null;
  items: QuotationItem[];
  invoice: {
    id: string;
    invoiceNumber: string;
    status: string;
  } | null;
}

interface QuotationResponse {
  quotation: Quotation;
  alreadyConverted: boolean;
  existingInvoice: {
    id: string;
    invoiceNumber: string;
    status: string;
  } | null;
  currentUserRole: "OWNER" | "ADMIN" | "STAFF";
}

function money(value: number | string, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: /^[A-Z]{3}$/.test(currency) ? currency : "USD",
  }).format(Number(value) || 0);
}

function date(value: string | null) {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function statusStyle(status: string) {
  switch (status) {
    case "CONFIRMED":
      return "bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:text-emerald-700 dark:text-emerald-300";
    case "SENT":
      return "bg-blue-500/10 text-blue-700 border-blue-500/20 dark:text-blue-700 dark:text-blue-300";
    case "REJECTED":
      return "bg-red-500/10 text-red-700 border-red-500/20 dark:text-red-700 dark:text-red-300";
    case "EXPIRED":
      return "bg-orange-500/10 text-orange-700 border-orange-500/20 dark:text-orange-300";
    case "CANCELLED":
      return "bg-slate-500/10 text-muted-foreground border-slate-500/20";
    default:
      return "bg-amber-500/10 text-amber-700 border-amber-500/20 dark:text-amber-300";
  }
}

function formatStatus(status: string) {
  return status.replaceAll("_", " ");
}

function QuotationDetailsContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const quotationId = params.id;

  const [quotation, setQuotation] = useState<Quotation | null>(null);
  const [documentSettings, setDocumentSettings] =
    useState<QuotationDocumentSettings>(defaultDocumentSettings);
  const [currentUserRole, setCurrentUserRole] = useState<
    "OWNER" | "ADMIN" | "STAFF" | null
  >(null);
  const [alreadyConverted, setAlreadyConverted] = useState(false);
  const [existingInvoice, setExistingInvoice] =
    useState<QuotationResponse["existingInvoice"]>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");

  const loadQuotation = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/quotations/${encodeURIComponent(quotationId)}`,
        {
          method: "GET",
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Failed to load quotation details."
        );
      }

      const result = data as QuotationResponse;

      setQuotation(result.quotation);
      setCurrentUserRole(result.currentUserRole);
      setAlreadyConverted(result.alreadyConverted);
      setExistingInvoice(result.existingInvoice);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading the quotation."
      );
    } finally {
      setLoading(false);
    }
  }, [quotationId]);

  const handleQuotationAction = async (
    action: "SEND" | "CONFIRM" | "REJECT" | "CANCEL",
    reason?: string
  ) => {
    setActionLoading(true);
    setActionError("");
    setActionSuccess("");

    try {
      const response = await fetch(
        `/api/quotations/${encodeURIComponent(quotationId)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action,
            ...(action === "REJECT" ? { reason } : {}),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to update quotation.");
      }

      setActionSuccess(
        data.message || "Quotation updated successfully."
      );
      setShowRejectDialog(false);
      setRejectionReason("");

      await loadQuotation();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setActionLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    async function loadDocumentSettings() {
      try {
        const response = await fetch("/api/agency/document-settings", {
          method: "GET",
          cache: "no-store",
        });

        if (!response.ok) return;
        const data = await response.json();

        if (!cancelled && data.settings) {
          setDocumentSettings({
            ...defaultDocumentSettings,
            ...data.settings,
            quotationTemplateId: data.settings.quotationTemplateId ?? "classic",
            quotationShowLogo: data.settings.quotationShowLogo ?? true,
            quotationShowFooter: data.settings.quotationShowFooter ?? true,
          });
        }
      } catch (settingsError) {
        console.error("Fetch quotation document settings error:", settingsError);
      }
    }

    void loadDocumentSettings();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    loadQuotation();
  }, [loadQuotation]);

  const canManageQuotation =
    currentUserRole === "OWNER" ||
    currentUserRole === "ADMIN";

  const documentLogoUrl = documentSettings.logoUrl || quotation?.agencyLogoUrl;
  const logoWidth =
    documentSettings.letterheadLogoSize === "small"
      ? 80
      : documentSettings.letterheadLogoSize === "large"
        ? 160
        : 120;
  const quotationTemplate = documentSettings.quotationTemplateId;
  const documentTitleColor =
    quotationTemplate === "minimal"
      ? documentSettings.secondaryColor
      : documentSettings.primaryColor;

  if (loading) {
    return (
      <div className="app-page-container max-w-6xl py-16 text-center text-sm text-muted-foreground">
        Loading quotation details...
      </div>
    );
  }

  if (error || !quotation) {
    return (
      <div className="app-page-container max-w-6xl py-16 text-center">
        <p className="text-sm text-red-700 dark:text-red-700 dark:text-red-300">
          {error || "Quotation not found."}
        </p>

        <button
          onClick={() => router.push("/dashboard/quotations")}
          className="app-button-secondary mt-5 rounded-lg px-4 py-2.5 text-sm"
        >
          Back to Quotations
        </button>
      </div>
    );
  }

  return (
    <div className="app-page-container max-w-6xl space-y-6 py-8">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <button
            onClick={() => router.push("/dashboard/quotations")}
            className="mb-3 text-sm text-muted-foreground transition hover:text-foreground"
          >
            ← Back to Quotations
          </button>

          <h1 className="text-2xl font-semibold text-foreground">
            {quotation.quotationNumber}
          </h1>

          <div className="mt-2 flex flex-wrap items-center gap-3">
            <span
              className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${statusStyle(
                quotation.status
              )}`}
            >
              {formatStatus(quotation.status)}
            </span>

            <span className="text-xs text-muted-foreground">
              Created {date(quotation.issueDate)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 print:hidden">
          <button
            onClick={loadQuotation}
            className="app-button-secondary rounded-lg px-4 py-2.5 text-sm"
          >
            Refresh
          </button>

          {canManageQuotation &&
            quotation.status === "DRAFT" &&
            !alreadyConverted && (
            <button
              onClick={() =>
                router.push(
                  `/dashboard/quotations/${encodeURIComponent(quotation.id)}/edit`
                )
              }
              className="app-button-primary rounded-lg px-4 py-2.5 text-sm font-medium"
            >
              Edit Quotation
            </button>
          )}

          <button
            onClick={() => window.print()}
            className="app-button-secondary rounded-lg px-4 py-2.5 text-sm"
          >
            Print / Save PDF
          </button>

          {quotation.status === "CONFIRMED" && !alreadyConverted && (
            <button
              onClick={() =>
                router.push(
                  `/dashboard/documents?quotationId=${encodeURIComponent(
                    quotation.id
                  )}`
                )
              }
              className="app-button-primary rounded-lg px-4 py-2.5 text-sm font-medium"
            >
              Create Invoice
            </button>
          )}
        </div>
      </div>

      {/* Quotation Management Actions */}
      <div className="app-card space-y-4 rounded-2xl border border-border p-5 shadow-sm print:hidden">
        <div>
          <h2 className="font-semibold text-foreground">Quotation Management</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage the approval and status of this quotation.
          </p>

          {currentUserRole === "STAFF" && (
            <div className="mt-3 rounded-lg border border-blue-500/20 bg-blue-500/10 p-3">
              <p className="text-sm text-blue-700 dark:text-blue-300">
                You have view-only access to this quotation. Contact your
                agency OWNER or ADMIN to manage its status.
              </p>
            </div>
          )}
        </div>

        {actionError && (
          <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-700 dark:text-red-300">
            {actionError}
          </div>
        )}

        {actionSuccess && (
          <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-700 dark:text-emerald-300">
            {actionSuccess}
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          {canManageQuotation && quotation.status === "DRAFT" && (
            <button
              disabled={actionLoading}
              onClick={() => handleQuotationAction("SEND")}
              className="app-button-primary rounded-lg px-4 py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-50"
            >
              {actionLoading ? "Processing..." : "Send Quotation"}
            </button>
          )}

          {canManageQuotation &&
            (quotation.status === "DRAFT" || quotation.status === "SENT") && (
            <>
              <button
                disabled={actionLoading}
                onClick={() => {
                  if (
                    window.confirm(
                      "Are you sure you want to confirm this quotation?"
                    )
                  ) {
                    handleQuotationAction("CONFIRM");
                  }
                }}
                className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-emerald-700 disabled:opacity-50"
              >
                Confirm Quotation
              </button>

              <button
                disabled={actionLoading}
                onClick={() => {
                  setActionError("");
                  setActionSuccess("");
                  setShowRejectDialog(true);
                }}
                className="rounded-lg border border-red-500/40 px-4 py-2.5 text-sm font-medium text-red-700 dark:text-red-700 dark:text-red-300 transition hover:bg-red-500/10 disabled:opacity-50"
              >
                Reject Quotation
              </button>
            </>
          )}

          {canManageQuotation &&
            (quotation.status === "DRAFT" ||
              quotation.status === "SENT" ||
              quotation.status === "CONFIRMED") &&
            !alreadyConverted && (
              <button
                disabled={actionLoading}
                onClick={() => {
                  if (
                    window.confirm(
                      "Are you sure you want to cancel this quotation? This action cannot be undone."
                    )
                  ) {
                    handleQuotationAction("CANCEL");
                  }
                }}
                className="rounded-lg border border-slate-600 px-4 py-2.5 text-sm font-medium text-muted-foreground transition hover:border-red-500 hover:text-red-700 dark:text-red-700 dark:text-red-300 disabled:opacity-50"
              >
                Cancel Quotation
              </button>
            )}

          {quotation.status === "CONFIRMED" && (
            <span className="self-center text-xs text-emerald-700 dark:text-emerald-700 dark:text-emerald-300">
              Quotation approved
            </span>
          )}

          {quotation.status === "REJECTED" && (
            <span className="self-center text-xs text-red-700 dark:text-red-700 dark:text-red-300">
              This quotation has been rejected.
            </span>
          )}

          {quotation.status === "CANCELLED" && (
            <span className="self-center text-xs text-muted-foreground">
              This quotation has been cancelled.
            </span>
          )}

          {quotation.status === "EXPIRED" && (
            <span className="self-center text-xs text-orange-700 dark:text-orange-300">
              This quotation has expired.
            </span>
          )}
        </div>
      </div>

      {/* Rejection Reason Dialog */}
      {showRejectDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm print:hidden">
          <div className="app-card w-full max-w-md rounded-2xl border border-border p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-foreground">
              Reject Quotation
            </h2>

            <p className="mt-2 text-sm text-muted-foreground">
              Please provide a reason for rejecting this quotation.
            </p>

            <textarea
              value={rejectionReason}
              onChange={(event) => setRejectionReason(event.target.value)}
              rows={4}
              maxLength={1000}
              placeholder="Enter rejection reason..."
              className="app-input mt-4 w-full resize-none rounded-lg px-4 py-3 text-sm text-foreground outline-none"
            />

            <p className="mt-1 text-right text-xs text-muted-foreground">
              {rejectionReason.length}/1000
            </p>

            {actionError && (
              <p className="mt-2 text-sm text-red-700 dark:text-red-700 dark:text-red-300">{actionError}</p>
            )}

            <div className="mt-5 flex justify-end gap-3">
              <button
                disabled={actionLoading}
                onClick={() => {
                  setShowRejectDialog(false);
                  setRejectionReason("");
                  setActionError("");
                }}
                className="app-button-secondary rounded-lg px-4 py-2.5 text-sm"
              >
                Close
              </button>

              <button
                disabled={actionLoading || !rejectionReason.trim()}
                onClick={() =>
                  handleQuotationAction("REJECT", rejectionReason.trim())
                }
                className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {actionLoading ? "Rejecting..." : "Confirm Rejection"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Conversion Information */}
      {alreadyConverted && existingInvoice && (
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 print:hidden">
          <p className="text-sm font-medium text-emerald-700 dark:text-emerald-700 dark:text-emerald-300">
            This quotation has been converted into an invoice.
          </p>

          <button
            onClick={() =>
              router.push(`/dashboard/invoices/${existingInvoice.id}`)
            }
            className="mt-2 text-sm text-emerald-700 dark:text-emerald-300 underline underline-offset-4 hover:text-foreground"
          >
            View Invoice {existingInvoice.invoiceNumber}
          </button>
        </div>
      )}

      {quotation.status === "CONFIRMED" && !alreadyConverted && (
        <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4 print:hidden">
          <p className="text-sm text-blue-700 dark:text-blue-300">
            This quotation is confirmed and ready to be converted into an invoice.
          </p>
        </div>
      )}

      {/* Printable Quotation */}
      <div
        className={`quotation-print-area mx-auto w-full max-w-[850px] rounded-xl border border-[#1E293B] bg-white text-slate-900 shadow-xl ${
          quotationTemplate === "minimal" ? "p-5 sm:p-8" : "p-6 sm:p-10 lg:p-12"
        }`}
        style={{
          fontFamily: documentSettings.fontFamily,
          paddingTop: `${documentSettings.letterheadMarginTop}px`,
          paddingRight: `${documentSettings.letterheadMarginRight}px`,
          paddingBottom: `${documentSettings.letterheadMarginBottom}px`,
          paddingLeft: `${documentSettings.letterheadMarginLeft}px`,
        }}
      >
        {documentSettings.headerImageUrl && (
          <div className="-mx-1 mb-6 overflow-hidden">
            <img
              src={documentSettings.headerImageUrl}
              alt="Quotation letterhead header"
              className="w-full object-cover"
              style={{ height: `${documentSettings.letterheadHeaderHeight}px` }}
            />
          </div>
        )}

        {/* Document Header */}
        <div className="flex flex-col justify-between gap-6 border-b border-slate-200 pb-8 sm:flex-row">
          <div className="flex-1">
            {documentSettings.quotationShowLogo && documentLogoUrl && (
              <div
                className={`mb-5 flex ${
                  documentSettings.letterheadLogoPosition === "center"
                    ? "justify-center"
                    : documentSettings.letterheadLogoPosition === "right"
                      ? "justify-end"
                      : "justify-start"
                }`}
              >
                <img
                  src={documentLogoUrl}
                  alt={`${quotation.agencyName} logo`}
                  className="max-h-16 object-contain"
                  style={{ width: `${logoWidth}px` }}
                />
              </div>
            )}

            {documentSettings.letterheadShowAgencyDetails && (
              <>
                <h2 className="text-2xl font-bold text-slate-900">
                  {quotation.agencyName}
                </h2>

                {quotation.agencyAddress && (
                  <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-500">
                    {quotation.agencyAddress}
                  </p>
                )}

                {quotation.agencyEmail && (
                  <p className="mt-1 text-sm text-slate-500">
                    {quotation.agencyEmail}
                  </p>
                )}

                {quotation.agencyPhone && (
                  <p className="mt-1 text-sm text-slate-500">
                    {quotation.agencyPhone}
                  </p>
                )}
              </>
            )}
          </div>

          <div className="sm:text-right">
            <h1 className="text-3xl font-bold uppercase tracking-wider"
              style={{ color: documentTitleColor }}>
              Quotation
            </h1>

            <p className="mt-3 text-sm font-semibold text-slate-800">
              {quotation.quotationNumber}
            </p>

            <p className="mt-2 text-sm text-slate-500">
              Issue Date: {date(quotation.issueDate)}
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Valid Until: {date(quotation.validUntil)}
            </p>
          </div>
        </div>

        {/* Customer Details */}
        <div className="grid grid-cols-1 gap-8 border-b border-slate-200 py-8 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Quotation Prepared For
            </p>

            <h3 className="mt-3 text-lg font-semibold text-slate-900">
              {quotation.customerName}
            </h3>

            {quotation.customerAddress && (
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-500">
                {quotation.customerAddress}
              </p>
            )}

            {quotation.customerEmail && (
              <p className="mt-1 text-sm text-slate-500">
                {quotation.customerEmail}
              </p>
            )}

            {quotation.customerPhone && (
              <p className="mt-1 text-sm text-slate-500">
                {quotation.customerPhone}
              </p>
            )}
          </div>

          <div className="sm:text-right">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Quotation Status
            </p>

            <p className="mt-3 inline-flex rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700">
              {formatStatus(quotation.status)}
            </p>
          </div>
        </div>

        {/* Items Table */}
        <div className="py-8">
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-700">
            Quotation Details
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-y border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-3 py-4 font-semibold">
                    Description
                  </th>

                  <th className="px-3 py-4 text-right font-semibold">
                    Qty
                  </th>

                  <th className="px-3 py-4 text-right font-semibold">
                    Unit Price
                  </th>

                  <th className="px-3 py-4 text-right font-semibold">
                    Total
                  </th>
                </tr>
              </thead>

              <tbody>
                {quotation.items.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-slate-100"
                  >
                    <td className="px-3 py-5">
                      {item.category && (
                        <p className="mb-1 text-xs font-medium uppercase"
                          style={{ color: documentSettings.accentColor }}>
                          {item.category}
                        </p>
                      )}

                      <p className="font-semibold text-slate-800">
                        {item.name}
                      </p>

                      {item.description && (
                        <p className="mt-1 max-w-md whitespace-pre-line text-xs leading-5 text-slate-500">
                          {item.description}
                        </p>
                      )}
                    </td>

                    <td className="px-3 py-5 text-right text-slate-600">
                      {Number(item.quantity).toLocaleString("en-US")}
                    </td>

                    <td className="px-3 py-5 text-right text-slate-600">
                      {money(item.unitPrice, quotation.currencyCode)}
                    </td>

                    <td className="px-3 py-5 text-right font-medium text-slate-800">
                      {money(item.lineTotal, quotation.currencyCode)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Financial Summary */}
        <div className="flex justify-end border-b border-slate-200 pb-8">
          <div className="w-full space-y-3 sm:max-w-[320px]">
            <div className="flex justify-between gap-4 text-sm">
              <span className="text-slate-500">Subtotal</span>

              <span className="font-medium text-slate-800">
                {money(quotation.subtotal, quotation.currencyCode)}
              </span>
            </div>

            <div className="flex justify-between gap-4 text-sm">
              <span className="text-slate-500">Discount</span>

              <span className="font-medium text-slate-800">
                -{money(quotation.discount, quotation.currencyCode)}
              </span>
            </div>

            <div className="flex justify-between gap-4 text-sm">
              <span className="text-slate-500">Tax</span>

              <span className="font-medium text-slate-800">
                {money(quotation.tax, quotation.currencyCode)}
              </span>
            </div>

            <div className="flex justify-between gap-4 border-t border-slate-200 pt-4">
              <span className="font-bold text-slate-900">
                Grand Total
              </span>

              <span className="text-xl font-bold"
                style={{ color: documentTitleColor }}>
                {money(quotation.totalAmount, quotation.currencyCode)}
              </span>
            </div>
          </div>
        </div>

        {/* Notes */}
        {quotation.notes && (
          <div className="border-b border-slate-200 py-7">
            <h3 className="text-sm font-semibold text-slate-800">
              Notes
            </h3>

            <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-600">
              {quotation.notes}
            </p>
          </div>
        )}

        {/* Terms and Conditions */}
        {quotation.termsAndConditions && (
          <div className="border-b border-slate-200 py-7">
            <h3 className="text-sm font-semibold text-slate-800">
              Terms & Conditions
            </h3>

            <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-600">
              {quotation.termsAndConditions}
            </p>
          </div>
        )}

        {/* Rejection Reason */}
        {quotation.status === "REJECTED" &&
          quotation.rejectionReason && (
            <div className="border-b border-slate-200 py-7">
              <h3 className="text-sm font-semibold text-red-700">
                Rejection Reason
              </h3>

              <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-600">
                {quotation.rejectionReason}
              </p>
            </div>
          )}

        {/* Document Footer */}
        {documentSettings.quotationShowFooter && (
          <div className="pt-8 text-center">
            {documentSettings.footerText?.trim() ? (
              <p className="whitespace-pre-line text-sm text-slate-600">
                {documentSettings.footerText}
              </p>
            ) : (
              <p className="text-sm font-semibold text-slate-800">
                Thank you for considering {quotation.agencyName}.
              </p>
            )}

            <p className="mt-2 text-xs text-slate-400">
              This quotation is valid until {date(quotation.validUntil)}.
            </p>
          </div>
        )}

        {documentSettings.quotationShowFooter && documentSettings.footerImageUrl && (
          <div className="-mx-1 mt-6 overflow-hidden">
            <img
              src={documentSettings.footerImageUrl}
              alt="Quotation letterhead footer"
              className="w-full object-cover"
              style={{ height: `${documentSettings.letterheadFooterHeight}px` }}
            />
          </div>
        )}
      </div>

      {/* Print Styles */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 12mm;
          }

          body {
            background: white !important;
            color: black !important;
          }

          body * {
            visibility: hidden;
          }

          .quotation-print-area,
          .quotation-print-area * {
            visibility: visible;
          }

          .quotation-print-area {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: none !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            border-radius: 0 !important;
            box-shadow: none !important;
          }

          .quotation-print-area table {
            min-width: 0 !important;
          }

          .quotation-print-area tr {
            break-inside: avoid;
          }
        }
      `}</style>
    </div>
  );
}

export default function QuotationDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="app-page-container max-w-6xl py-16 text-center text-sm text-slate-400">
          Loading quotation details...
        </div>
      }
    >
      <QuotationDetailsContent />
    </Suspense>
  );
}
