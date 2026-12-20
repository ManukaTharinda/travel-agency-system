
"use client";

import {
  Eye,
  CalendarDays,
  UserRound,
  MapPin,
  CreditCard,
  Building2,
} from "lucide-react";

import type {
  DocumentCustomer,
  DocumentItinerary,
  DocumentLineItem,
} from "./document-types";

interface InvoicePreviewSectionProps {
  invoiceNumber?: string;
  customer?: DocumentCustomer;
  itinerary?: DocumentItinerary;
  issueDate: string;
  dueDate: string;
  currencyCode: string;
  items: DocumentLineItem[];
  discount: number;
  taxRate: number;
  amountPaid: number;
  notes: string;
  paymentTerms: string;
  agencyName?: string;
  agencyEmail?: string;
  agencyPhone?: string;
  agencyAddress?: string;
  agencyLogoUrl?: string;
  bankName?: string;
  bankBranch?: string;
  accountName?: string;
  accountNumber?: string;
  swiftCode?: string;
  paymentInstructions?: string;
}

function formatMoney(value: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

function formatDate(value: string) {
  if (!value) return "Not selected";

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function InvoicePreviewSection({
  invoiceNumber,
  customer,
  itinerary,
  issueDate,
  dueDate,
  currencyCode,
  items,
  discount,
  taxRate,
  amountPaid,
  notes,
  paymentTerms,
  agencyName,
  agencyEmail,
  agencyPhone,
  agencyAddress,
  agencyLogoUrl,
  bankName,
  bankBranch,
  accountName,
  accountNumber,
  swiftCode,
  paymentInstructions,
}: InvoicePreviewSectionProps) {
  const subtotal = items.reduce(
    (total, item) => total + item.lineTotal,
    0
  );

  const safeDiscount = Math.max(
    0,
    Math.min(Number(discount) || 0, subtotal)
  );

  const safeTaxRate = Math.max(
    0,
    Math.min(Number(taxRate) || 0, 100)
  );

  const taxableAmount = Math.max(0, subtotal - safeDiscount);

  const taxAmount = Number(
    ((taxableAmount * safeTaxRate) / 100).toFixed(2)
  );

  const totalAmount = Number(
    (taxableAmount + taxAmount).toFixed(2)
  );

  const safeAmountPaid = Math.max(
    0,
    Math.min(Number(amountPaid) || 0, totalAmount)
  );

  const balanceDue = Number(
    Math.max(0, totalAmount - safeAmountPaid).toFixed(2)
  );

  const paymentStatus =
    balanceDue <= 0
      ? "PAID"
      : safeAmountPaid > 0
        ? "PARTIALLY PAID"
        : "UNPAID";

  const hasBankDetails = Boolean(
    bankName ||
      bankBranch ||
      accountName ||
      accountNumber ||
      swiftCode ||
      paymentInstructions
  );

  const statusClass =
    paymentStatus === "PAID"
      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
      : paymentStatus === "PARTIALLY PAID"
        ? "border-amber-200 bg-amber-50 text-amber-700"
        : "border-red-200 bg-red-50 text-red-700";

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">

      {/* Dashboard Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border bg-muted/40 px-5 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
            <Eye size={19} />
          </div>

          <div>
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              Invoice Preview
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Review invoice information before saving.
            </p>
          </div>
        </div>

        <span
          className={`rounded-full border px-3 py-1.5 text-xs font-semibold tracking-wide ${statusClass}`}
        >
          {paymentStatus}
        </span>
      </div>

      {/* Invoice Preview Area */}
      <div className="bg-muted/30 p-3 sm:p-5 lg:p-6">
        <div className="mx-auto max-w-5xl overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-900 shadow-sm">

          <div className="space-y-6 p-5 sm:p-8">

            {/* Agency and Invoice Header */}
            <div className="flex flex-wrap items-start justify-between gap-5">
              <div className="flex min-w-0 items-start gap-3">
                {agencyLogoUrl && (
                  <img
                    src={agencyLogoUrl}
                    alt="Agency logo"
                    className="h-14 w-14 shrink-0 rounded-lg border border-slate-200 bg-white object-contain p-1"
                  />
                )}

                <div className="min-w-0">
                  <p className="text-lg font-bold tracking-tight text-slate-900">
                    {agencyName || "Your Travel Agency"}
                  </p>

                  {agencyAddress && (
                    <p className="mt-2 max-w-xs whitespace-pre-wrap text-xs leading-5 text-slate-500">
                      {agencyAddress}
                    </p>
                  )}

                  {agencyEmail && (
                    <p className="mt-1 break-all text-xs text-slate-500">
                      {agencyEmail}
                    </p>
                  )}

                  {agencyPhone && (
                    <p className="mt-1 text-xs text-slate-500">
                      {agencyPhone}
                    </p>
                  )}
                </div>
              </div>

              <div className="min-w-[150px] text-left sm:text-right">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">
                  Invoice
                </p>

                <h3 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                  {invoiceNumber || "New Invoice"}
                </h3>

                <span className="mt-3 inline-flex rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[10px] font-bold tracking-wider text-slate-600">
                  {paymentStatus}
                </span>
              </div>
            </div>

            <div className="h-px bg-slate-200" />

            {/* Invoice Dates */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <CalendarDays size={14} />
                  Issue Date
                </div>

                <p className="mt-3 font-semibold text-slate-900">
                  {formatDate(issueDate)}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <CalendarDays size={14} />
                  Payment Due Date
                </div>

                <p className="mt-3 font-semibold text-slate-900">
                  {formatDate(dueDate)}
                </p>
              </div>
            </div>

            {/* Customer and Travel Details */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-4">
                <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <UserRound size={15} />
                  Bill To
                </div>

                <p className="font-semibold text-slate-900">
                  {customer
                    ? `${customer.firstName} ${customer.lastName ?? ""}`.trim()
                    : "No customer selected"}
                </p>

                {customer?.email && (
                  <p className="mt-2 break-all text-xs text-slate-500">
                    {customer.email}
                  </p>
                )}

                {customer?.phone && (
                  <p className="mt-1 text-xs text-slate-500">
                    {customer.phone}
                  </p>
                )}

                {customer?.address && (
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    {customer.address}
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <MapPin size={15} />
                  Travel Details
                </div>

                <p className="font-semibold text-slate-900">
                  {itinerary?.title || "No itinerary selected"}
                </p>

                {itinerary && (
                  <>
                    <p className="mt-2 text-xs text-slate-500">
                      {itinerary.destination || "Destination not specified"}
                    </p>

                    <p className="mt-2 text-xs text-slate-500">
                      {formatDate(itinerary.startDate)} –{" "}
                      {formatDate(itinerary.endDate)}
                    </p>
                  </>
                )}
              </div>
            </div>

            {/* Invoice Breakdown */}
            <div>
              <h4 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-800">
                Invoice Breakdown
              </h4>

              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full min-w-[520px] text-left text-sm">
                  <thead className="bg-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Description</th>
                      <th className="px-4 py-3 text-right">Qty</th>
                      <th className="px-4 py-3 text-right">
                        Unit Price
                      </th>
                      <th className="px-4 py-3 text-right">Total</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-200">
                    {items.map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">
                            {item.name || "Untitled item"}
                          </p>

                          {item.description && (
                            <p className="mt-1 text-xs leading-5 text-slate-500">
                              {item.description}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                          {item.quantity}
                        </td>

                        <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                          {formatMoney(item.unitPrice, currencyCode)}
                        </td>

                        <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900">
                          {formatMoney(item.lineTotal, currencyCode)}
                        </td>
                      </tr>
                    ))}

                    {items.length === 0 && (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-4 py-10 text-center text-sm text-slate-500"
                        >
                          No invoice items added yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Financial Summary */}
            <div className="flex justify-end">
              <div className="w-full space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:max-w-sm">
                <div className="flex justify-between gap-4 text-sm">
                  <span className="text-slate-500">
                    Subtotal
                  </span>

                  <span className="font-medium tabular-nums text-slate-900">
                    {formatMoney(subtotal, currencyCode)}
                  </span>
                </div>

                <div className="flex justify-between gap-4 text-sm">
                  <span className="text-slate-500">
                    Discount
                  </span>

                  <span className="font-medium tabular-nums text-red-600">
                    -{formatMoney(safeDiscount, currencyCode)}
                  </span>
                </div>

                <div className="flex justify-between gap-4 text-sm">
                  <span className="text-slate-500">
                    Tax ({safeTaxRate}%)
                  </span>

                  <span className="font-medium tabular-nums text-slate-900">
                    {formatMoney(taxAmount, currencyCode)}
                  </span>
                </div>

                <div className="border-t border-slate-200 pt-3">
                  <div className="flex justify-between gap-4">
                    <span className="font-bold text-slate-900">
                      Total Invoice Amount
                    </span>

                    <span className="text-lg font-bold tabular-nums text-blue-700">
                      {formatMoney(totalAmount, currencyCode)}
                    </span>
                  </div>
                </div>

                <div className="flex justify-between gap-4 text-sm">
                  <span className="text-slate-500">
                    Amount Paid
                  </span>

                  <span className="font-medium tabular-nums text-emerald-600">
                    -{formatMoney(safeAmountPaid, currencyCode)}
                  </span>
                </div>

                <div className="border-t border-slate-200 pt-3">
                  <div className="flex justify-between gap-4">
                    <span className="font-bold text-slate-900">
                      Balance Due
                    </span>

                    <span className="text-xl font-bold tabular-nums text-red-600">
                      {formatMoney(balanceDue, currencyCode)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bank and Payment Details */}
            {hasBankDetails && (
              <div className="border-t border-slate-200 pt-6">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600">
                    <Building2 size={17} />
                  </div>

                  <h4 className="text-sm font-bold text-slate-800">
                    Bank & Payment Details
                  </h4>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {bankName && (
                      <div>
                        <p className="text-xs font-medium text-slate-500">
                          Bank Name
                        </p>

                        <p className="mt-1 break-words text-sm font-semibold text-slate-900">
                          {bankName}
                        </p>
                      </div>
                    )}

                    {bankBranch && (
                      <div>
                        <p className="text-xs font-medium text-slate-500">
                          Branch
                        </p>

                        <p className="mt-1 break-words text-sm font-semibold text-slate-900">
                          {bankBranch}
                        </p>
                      </div>
                    )}

                    {accountName && (
                      <div>
                        <p className="text-xs font-medium text-slate-500">
                          Account Name
                        </p>

                        <p className="mt-1 break-words text-sm font-semibold text-slate-900">
                          {accountName}
                        </p>
                      </div>
                    )}

                    {accountNumber && (
                      <div>
                        <p className="text-xs font-medium text-slate-500">
                          Account Number
                        </p>

                        <p className="mt-1 break-all text-sm font-semibold text-slate-900">
                          {accountNumber}
                        </p>
                      </div>
                    )}

                    {swiftCode && (
                      <div>
                        <p className="text-xs font-medium text-slate-500">
                          SWIFT Code
                        </p>

                        <p className="mt-1 break-words text-sm font-semibold text-slate-900">
                          {swiftCode}
                        </p>
                      </div>
                    )}
                  </div>

                  {paymentInstructions && (
                    <div className="mt-4 border-t border-slate-200 pt-4">
                      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                        Payment Instructions
                      </p>

                      <p className="whitespace-pre-wrap text-sm leading-6 text-slate-600">
                        {paymentInstructions}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Additional Notes */}
            {notes && (
              <div className="border-t border-slate-200 pt-5">
                <h4 className="mb-2 text-sm font-bold text-slate-800">
                  Additional Notes
                </h4>

                <p className="whitespace-pre-wrap text-sm leading-6 text-slate-600">
                  {notes}
                </p>
              </div>
            )}

            {/* Payment Terms */}
            {paymentTerms && (
              <div className="border-t border-slate-200 pt-5">
                <h4 className="mb-2 text-sm font-bold text-slate-800">
                  Payment Terms
                </h4>

                <p className="whitespace-pre-wrap text-sm leading-6 text-slate-600">
                  {paymentTerms}
                </p>
              </div>
            )}

            {/* Document Footer */}
            <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-5 text-xs text-slate-400">
              <CreditCard size={14} />

              <span>
                This is an invoice preview. It is not yet an issued document.
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
