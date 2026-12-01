
"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import PaymentForm from "./components/payment-form";

interface LetterheadSettings {
  invoiceTemplateId: string;
  invoiceShowLogo: boolean;
  invoiceShowFooter: boolean;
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
  invoiceTemplateId: "classic",
  invoiceShowLogo: true,
  invoiceShowFooter: true,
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

interface InvoiceItem {
  id: string;
  category: string | null;
  name: string;
  description: string | null;
  quantity: number | string;
  unitPrice: number | string;
  lineTotal: number | string;
}

interface InvoicePayment {
  id: string;
  amount: number | string;
  paymentDate: string;
  paymentMethod: string | null;
  reference: string | null;
  notes: string | null;
}

interface Invoice {
  id: string;
  invoiceNumber: string;
  status: string;
  issueDate: string;
  dueDate: string | null;

  agencyName: string;
  agencyEmail: string | null;
  agencyPhone: string | null;
  agencyAddress: string | null;
  agencyLogoUrl: string | null;

  customerName: string;
  customerEmail: string | null;
  customerPhone: string | null;
  customerAddress: string | null;

  currencyCode: string;
  subtotal: number | string;
  discount: number | string;
  tax: number | string;
  totalAmount: number | string;
  amountPaid: number | string;
  balanceDue: number | string;

  notes: string | null;
  paymentTerms: string | null;

  bankName: string | null;
  bankBranch: string | null;
  accountName: string | null;
  accountNumber: string | null;
  swiftCode: string | null;
  paymentInstructions: string | null;

  items: InvoiceItem[];
  payments: InvoicePayment[];

  sourceItinerary: {
    id: string;
    referenceCode: string;
    title: string;
    destination: string;
    startDate: string;
    endDate: string;
  } | null;

  sourceQuotation: {
    id: string;
    quotationNumber: string;
    status: string;
  } | null;
}

function formatMoney(value: number | string, currency: string) {
  const amount = Number(value);

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: /^[A-Z]{3}$/.test(currency) ? currency : "USD",
  }).format(Number.isFinite(amount) ? amount : 0);
}

function formatDate(value: string | null) {
  if (!value) return "Not specified";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not specified";

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function statusStyle(status: string) {
  switch (status) {
    case "PAID":
      return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
    case "PARTIALLY_PAID":
      return "bg-blue-500/10 text-blue-400 border-blue-500/20";
    case "SENT":
      return "bg-indigo-500/10 text-indigo-400 border-indigo-500/20";
    case "OVERDUE":
      return "bg-red-500/10 text-red-400 border-red-500/20";
    case "CANCELLED":
      return "bg-slate-500/10 text-slate-400 border-slate-500/20";
    default:
      return "bg-amber-500/10 text-amber-400 border-amber-500/20";
  }
}

function InvoiceDetailsContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<
    "OWNER" | "ADMIN" | "STAFF" | null
  >(null);
  const [letterhead, setLetterhead] = useState<LetterheadSettings>(
    defaultLetterheadSettings
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load invoice details.
  const loadInvoice = useCallback(async () => {
    try {
      setError("");

      const response = await fetch(
        `/api/invoices/${encodeURIComponent(params.id)}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load invoice.");
      }

      if (!data.invoice) {
        throw new Error("Invoice not found.");
      }

      setInvoice(data.invoice);
      setCurrentUserRole(data.currentUserRole ?? null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, [params.id]);

 useEffect(() => {
  if (!params.id) return;

  void loadInvoice();

  const handleAgencyChange = () => {
    // Clear previously displayed agency data.
    setInvoice(null);
    setCurrentUserRole(null);
    setLoading(true);
    setError("");

    // Load invoice again using the newly selected agency.
    void loadInvoice();
  };

  window.addEventListener("agency-changed", handleAgencyChange);

  return () => {
    window.removeEventListener(
      "agency-changed",
      handleAgencyChange
    );
  };
}, [params.id, loadInvoice]);
  // Load shared agency letterhead settings.
  useEffect(() => {
    let cancelled = false;

    async function fetchLetterheadSettings() {
      try {
        const response = await fetch("/api/agency/document-settings", {
          method: "GET",
          cache: "no-store",
        });

        if (!response.ok) return;

        const data = await response.json();

        if (!cancelled && data.settings) {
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
      }
    }

   void fetchLetterheadSettings();

const handleAgencyChange = () => {
  setLetterhead(defaultLetterheadSettings);
  void fetchLetterheadSettings();
};

window.addEventListener("agency-changed", handleAgencyChange);

return () => {
  cancelled = true;

  window.removeEventListener(
    "agency-changed",
    handleAgencyChange
  );
};
  }, []);

  if (loading) {
    return (
      <div className="app-page-container py-12 text-center text-sm text-slate-400">
        Loading invoice...
      </div>
    );
  }

  if (error || !invoice) {
    return (
      <div className="app-page-container py-10">
        <div className="app-card rounded-xl border border-[#1E293B] p-6">
          <p className="text-sm text-red-400">
            {error || "Invoice not found."}
          </p>

          <button
            onClick={() => router.push("/dashboard/invoices")}
            className="app-button-secondary mt-5 rounded-lg px-4 py-2 text-sm"
          >
            Back to Invoices
          </button>
        </div>
      </div>
    );
  }

  const currency = invoice.currencyCode;
  const balanceDue = Number(invoice.balanceDue) || 0;
  const canManagePayments =
    currentUserRole === "OWNER" || currentUserRole === "ADMIN";

  const logoWidth =
    letterhead.letterheadLogoSize === "small"
      ? 80
      : letterhead.letterheadLogoSize === "large"
        ? 160
        : 120;

  const logoUrl = letterhead.logoUrl || invoice.agencyLogoUrl;
  const showInvoiceLogo = letterhead.invoiceShowLogo;
  const showInvoiceFooter = letterhead.invoiceShowFooter;
  const invoiceTemplate = ["classic", "modern", "minimal"].includes(
    letterhead.invoiceTemplateId
  )
    ? letterhead.invoiceTemplateId
    : "classic";

  const logoAlignment =
    letterhead.letterheadLogoPosition === "left"
      ? "flex-start"
      : letterhead.letterheadLogoPosition === "right"
        ? "flex-end"
        : "center";

  return (
    <div className="app-page-container max-w-6xl space-y-6 py-8">
      {/* Header and Actions */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center print:hidden">
        <div>
          <button
            onClick={() => router.push("/dashboard/invoices")}
            className="mb-3 text-sm text-slate-400 hover:text-white"
          >
            ← Back to Invoices
          </button>

          <h1 className="text-2xl font-semibold text-white">
            Invoice Details
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            {invoice.invoiceNumber}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => window.print()}
            className="app-button-secondary rounded-lg px-4 py-2.5 text-sm"
          >
            Print Invoice
          </button>
        </div>
      </div>

      {/* Invoice Status */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1E293B] bg-[#050914] p-4 print:hidden">
        <div>
          <p className="text-xs text-slate-400">Invoice Number</p>
          <p className="mt-1 font-semibold text-white">
            {invoice.invoiceNumber}
          </p>
        </div>

        <div>
          <p className="mb-1 text-xs text-slate-400">Current Status</p>
          <span
            className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${statusStyle(
              invoice.status
            )}`}
          >
            {invoice.status.replaceAll("_", " ")}
          </span>
        </div>

        <div>
          <p className="text-xs text-slate-400">Invoice Date</p>
          <p className="mt-1 text-sm text-white">
            {formatDate(invoice.issueDate)}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-400">Due Date</p>
          <p className="mt-1 text-sm text-white">
            {formatDate(invoice.dueDate)}
          </p>
        </div>
      </div>

      {/* Printable Invoice Document */}
      <div
        id="invoice-print-area"
        className={`invoice-print-page invoice-template-${invoiceTemplate} rounded-xl border border-[#1E293B] bg-white text-slate-900 shadow-sm print:border-0 print:rounded-none print:shadow-none`}
        style={{
          fontFamily: `"${letterhead.fontFamily || "Arial"}", sans-serif`,
          ...(invoiceTemplate === "modern"
            ? { borderTop: `6px solid ${letterhead.primaryColor}` }
            : invoiceTemplate === "minimal"
              ? { border: "none", boxShadow: "none" }
              : {}),
        }}
      >
        {/* Shared Letterhead Header */}
        <header
          className="relative flex w-full items-center overflow-hidden"
          style={{
            height: `${letterhead.letterheadHeaderHeight}px`,
            backgroundColor: letterhead.secondaryColor,
            justifyContent: logoAlignment,
          }}
        >
          {letterhead.headerImageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={letterhead.headerImageUrl}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}

          {showInvoiceLogo && logoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt="Agency logo"
              className="relative z-10 mx-5 object-contain"
              style={{
                width: `${logoWidth}px`,
                maxHeight: `${Math.max(
                  40,
                  letterhead.letterheadHeaderHeight - 16
                )}px`,
              }}
            />
          )}
        </header>

        <article
          className="invoice-print-content bg-white p-5 sm:p-8 lg:p-10"
          style={{
            paddingTop: `${letterhead.letterheadMarginTop}px`,
            paddingRight: `${letterhead.letterheadMarginRight}px`,
            paddingBottom: `${letterhead.letterheadMarginBottom}px`,
            paddingLeft: `${letterhead.letterheadMarginLeft}px`,
          }}
        >
          {/* Agency and Invoice Heading */}
          <div
            className="flex flex-col justify-between gap-6 border-b pb-7 sm:flex-row"
            style={{ borderColor: letterhead.accentColor }}
          >
            <div>
              {letterhead.letterheadShowAgencyDetails && (
                <>
                  <h2
                    className="text-xl font-bold"
                    style={{ color: letterhead.primaryColor }}
                  >
                    {invoice.agencyName}
                  </h2>

                  <div className="mt-2 space-y-1 text-sm text-slate-500">
                    {invoice.agencyAddress && (
                      <p>{invoice.agencyAddress}</p>
                    )}
                    {invoice.agencyEmail && (
                      <p>{invoice.agencyEmail}</p>
                    )}
                    {invoice.agencyPhone && (
                      <p>{invoice.agencyPhone}</p>
                    )}
                  </div>
                </>
              )}
            </div>

            <div className="sm:text-right">
              <h1
                className={`text-3xl font-bold uppercase ${
                  invoiceTemplate === "minimal" ? "tracking-normal" : "tracking-wide"
                }`}
                style={{
                  color: letterhead.primaryColor,
                  letterSpacing: invoiceTemplate === "modern" ? "0.12em" : undefined,
                }}
              >
                Invoice
              </h1>

              <p className="mt-3 font-semibold text-slate-900">
                {invoice.invoiceNumber}
              </p>

              <div className="mt-2 space-y-1 text-sm text-slate-500">
                <p>Issue Date: {formatDate(invoice.issueDate)}</p>
                <p>Due Date: {formatDate(invoice.dueDate)}</p>
              </div>

              <span className="mt-3 inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                {invoice.status.replaceAll("_", " ")}
              </span>
            </div>
          </div>

          {/* Customer Information */}
          <div
            className="grid gap-6 border-b py-7 sm:grid-cols-2"
            style={{ borderColor: letterhead.accentColor }}
          >
            <div>
              <p
                className="mb-3 text-xs font-bold uppercase tracking-wider"
                style={{ color: letterhead.primaryColor }}
              >
                Bill To
              </p>

              <h3 className="font-semibold text-slate-900">
                {invoice.customerName}
              </h3>

              <div className="mt-2 space-y-1 text-sm text-slate-500">
                {invoice.customerAddress && (
                  <p>{invoice.customerAddress}</p>
                )}
                {invoice.customerEmail && (
                  <p>{invoice.customerEmail}</p>
                )}
                {invoice.customerPhone && (
                  <p>{invoice.customerPhone}</p>
                )}
              </div>
            </div>

            <div>
              <p
                className="mb-3 text-xs font-bold uppercase tracking-wider"
                style={{ color: letterhead.primaryColor }}
              >
                Related Travel Information
              </p>

              {invoice.sourceItinerary ? (
                <div className="space-y-1 text-sm">
                  <p className="font-semibold text-slate-900">
                    {invoice.sourceItinerary.title}
                  </p>

                  <p className="text-slate-500">
                    Reference: {invoice.sourceItinerary.referenceCode}
                  </p>

                  <p className="text-slate-500">
                    Destination: {invoice.sourceItinerary.destination}
                  </p>

                  <p className="text-slate-500">
                    {formatDate(invoice.sourceItinerary.startDate)} –{" "}
                    {formatDate(invoice.sourceItinerary.endDate)}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-slate-400">
                  No itinerary linked.
                </p>
              )}

              {invoice.sourceQuotation && (
                <p className="mt-2 text-xs text-slate-500">
                  Quotation: {invoice.sourceQuotation.quotationNumber}
                </p>
              )}
            </div>
          </div>

          {/* Items Table */}
          <div className="py-7">
            <h3
              className="mb-4 text-sm font-bold uppercase tracking-wider"
              style={{ color: letterhead.primaryColor }}
            >
              Invoice Items
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead>
                  <tr
                    className="border-y bg-slate-50 text-xs uppercase tracking-wider text-slate-500"
                    style={{ borderColor: letterhead.accentColor }}
                  >
                    <th className="px-3 py-3 font-semibold">
                      Description
                    </th>
                    <th className="px-3 py-3 text-right font-semibold">
                      Qty
                    </th>
                    <th className="px-3 py-3 text-right font-semibold">
                      Unit Price
                    </th>
                    <th className="px-3 py-3 text-right font-semibold">
                      Amount
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {invoice.items.map((item) => (
                    <tr
                      key={item.id}
                      className="border-b border-slate-100"
                    >
                      <td className="px-3 py-4">
                        <p className="font-medium text-slate-900">
                          {item.name}
                        </p>

                        {item.category && (
                          <p className="mt-1 text-xs text-slate-400">
                            {item.category}
                          </p>
                        )}

                        {item.description && (
                          <p className="mt-1 text-xs text-slate-500">
                            {item.description}
                          </p>
                        )}
                      </td>

                      <td className="px-3 py-4 text-right text-slate-600">
                        {Number(item.quantity).toLocaleString()}
                      </td>

                      <td className="px-3 py-4 text-right text-slate-600">
                        {formatMoney(item.unitPrice, currency)}
                      </td>

                      <td className="px-3 py-4 text-right font-medium text-slate-900">
                        {formatMoney(item.lineTotal, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Financial Summary */}
          <div
            className="flex justify-end border-b pb-7"
            style={{ borderColor: letterhead.accentColor }}
          >
            <div className="w-full max-w-sm space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Subtotal</span>
                <span className="font-medium">
                  {formatMoney(invoice.subtotal, currency)}
                </span>
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Discount</span>
                <span>
                  - {formatMoney(invoice.discount, currency)}
                </span>
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Tax</span>
                <span>{formatMoney(invoice.tax, currency)}</span>
              </div>

              <div
                className="flex justify-between border-t pt-3 text-base font-bold"
                style={{ borderColor: letterhead.accentColor }}
              >
                <span>Total</span>
                <span>{formatMoney(invoice.totalAmount, currency)}</span>
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Amount Paid</span>
                <span className="text-emerald-700">
                  {formatMoney(invoice.amountPaid, currency)}
                </span>
              </div>

              <div className="flex justify-between rounded-lg bg-blue-50 px-4 py-3 text-sm font-bold">
                <span className="text-slate-800">Balance Due</span>
                <span style={{ color: letterhead.primaryColor }}>
                  {formatMoney(invoice.balanceDue, currency)}
                </span>
              </div>
            </div>
          </div>

          {/* Bank Details */}
          {(invoice.bankName ||
            invoice.accountNumber ||
            invoice.paymentInstructions) && (
            <div
              className="border-b py-7"
              style={{ borderColor: letterhead.accentColor }}
            >
              <h3
                className="mb-3 text-sm font-bold uppercase tracking-wider"
                style={{ color: letterhead.primaryColor }}
              >
                Payment Information
              </h3>

              <div className="grid gap-3 text-sm text-slate-600 sm:grid-cols-2">
                {invoice.bankName && (
                  <p>Bank: {invoice.bankName}</p>
                )}

                {invoice.bankBranch && (
                  <p>Branch: {invoice.bankBranch}</p>
                )}

                {invoice.accountName && (
                  <p>Account Name: {invoice.accountName}</p>
                )}

                {invoice.accountNumber && (
                  <p>Account Number: {invoice.accountNumber}</p>
                )}

                {invoice.swiftCode && (
                  <p>SWIFT Code: {invoice.swiftCode}</p>
                )}
              </div>

              {invoice.paymentInstructions && (
                <p className="mt-3 whitespace-pre-wrap text-sm text-slate-500">
                  {invoice.paymentInstructions}
                </p>
              )}
            </div>
          )}

          {/* Payment History */}
          {invoice.payments.length > 0 && (
            <div
              className="border-b py-7"
              style={{ borderColor: letterhead.accentColor }}
            >
              <h3
                className="mb-4 text-sm font-bold uppercase tracking-wider"
                style={{ color: letterhead.primaryColor }}
              >
                Payment History
              </h3>

              <div className="space-y-3">
                {invoice.payments.map((payment) => (
                  <div
                    key={payment.id}
                    className="flex flex-wrap justify-between gap-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-slate-800">
                        {formatDate(payment.paymentDate)}
                      </p>

                      <p className="text-xs text-slate-500">
                        {payment.paymentMethod || "Payment"}
                        {payment.reference
                          ? ` · ${payment.reference}`
                          : ""}
                      </p>

                      {payment.notes && (
                        <p className="mt-1 text-xs text-slate-400">
                          {payment.notes}
                        </p>
                      )}
                    </div>

                    <p className="font-semibold text-emerald-700">
                      {formatMoney(payment.amount, currency)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Notes and Terms */}
          {(invoice.notes || invoice.paymentTerms) && (
            <div className="grid gap-6 py-7 sm:grid-cols-2">
              {invoice.notes && (
                <div>
                  <h3
                    className="mb-2 text-xs font-bold uppercase tracking-wider"
                    style={{ color: letterhead.primaryColor }}
                  >
                    Notes
                  </h3>

                  <p className="whitespace-pre-wrap text-sm text-slate-600">
                    {invoice.notes}
                  </p>
                </div>
              )}

              {invoice.paymentTerms && (
                <div>
                  <h3
                    className="mb-2 text-xs font-bold uppercase tracking-wider"
                    style={{ color: letterhead.primaryColor }}
                  >
                    Payment Terms
                  </h3>

                  <p className="whitespace-pre-wrap text-sm text-slate-600">
                    {invoice.paymentTerms}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Invoice Footer */}
          {showInvoiceFooter && (
          <div
            className="border-t pt-6 text-center"
            style={{ borderColor: letterhead.accentColor }}
          >
            <p className="text-sm font-semibold text-slate-700">
              Thank you for choosing {invoice.agencyName}.
            </p>

            <p className="mt-1 text-xs text-slate-400">
              {letterhead.footerText ||
                "We appreciate your business."}
            </p>
          </div>
          )}
        </article>

        {/* Shared Letterhead Footer Image */}
        {showInvoiceFooter && letterhead.footerImageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={letterhead.footerImageUrl}
            alt=""
            className="w-full object-cover"
            style={{
              height: `${letterhead.letterheadFooterHeight}px`,
            }}
          />
        )}
      </div>

      {/* Payment Management - Not Included in Printed Invoice */}
      <section className="app-card space-y-5 rounded-xl border border-[#1E293B] p-5 sm:p-6 print:hidden">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Payment Management
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Record deposits, partial payments and final payments for this invoice.
          </p>

          {currentUserRole === "STAFF" && (
            <div className="mt-3 rounded-lg border border-blue-500/20 bg-blue-500/10 p-3">
              <p className="text-sm text-blue-300">
                You have view-only access to invoice payments. Contact your
                agency OWNER or ADMIN to record or manage payments.
              </p>
            </div>
          )}
        </div>

        {invoice.status === "DRAFT" ||
        invoice.status === "CANCELLED" ? (
          <div className="rounded-lg border border-amber-500/20 bg-amber-500/10 p-4">
            <p className="text-sm font-medium text-amber-400">
              Payments are unavailable for this invoice.
            </p>

            <p className="mt-1 text-xs text-slate-400">
              {invoice.status === "DRAFT"
                ? "Issue the invoice before recording payments."
                : "Cancelled invoices cannot receive payments."}
            </p>
          </div>
        ) : canManagePayments ? (
          <PaymentForm
            invoiceId={invoice.id}
            balanceDue={balanceDue}
            currencyCode={currency}
            onPaymentRecorded={loadInvoice}
          />
        ) : (
          <p className="text-sm text-slate-400">
            Payment records are available for viewing above. Only agency
            OWNER and ADMIN members can record payments.
          </p>
        )}
      </section>

      {/* Print Styling */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 0;
          }

          html,
          body {
            background: white !important;
            color: #111827 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          body * {
            visibility: hidden !important;
          }

          #invoice-print-area,
          #invoice-print-area * {
            visibility: visible !important;
          }

          #invoice-print-area {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 210mm !important;
            max-width: none !important;
            margin: 0 !important;
            border: none !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            background: white !important;
          }

          #invoice-print-area .invoice-print-content {
            box-sizing: border-box !important;
            width: 100% !important;
          }

          .print\\:hidden {
            display: none !important;
          }

          tr {
            break-inside: avoid;
          }

          img {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>
    </div>
  );
}
export default function InvoiceDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="app-page-container py-12 text-center text-sm text-slate-400">
          Loading invoice...
        </div>
      }
    >
      <InvoiceDetailsContent />
    </Suspense>
  );
}

