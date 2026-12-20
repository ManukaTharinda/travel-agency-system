
"use client";

import { Eye, CalendarDays, UserRound, MapPin } from "lucide-react";

import type {
  DocumentCustomer,
  DocumentItinerary,
  DocumentLineItem,
} from "./document-types";

interface QuotationPreviewSectionProps {
  quotationNumber?: string;
  customer?: DocumentCustomer;
  itinerary?: DocumentItinerary;
  issueDate: string;
  validUntil: string;
  currencyCode: string;
  items: DocumentLineItem[];
  discount: number;
  taxRate: number;
  notes: string;
  terms: string;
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

export default function QuotationPreviewSection({
  quotationNumber,
  customer,
  itinerary,
  issueDate,
  validUntil,
  currencyCode,
  items,
  discount,
  taxRate,
  notes,
  terms,
}: QuotationPreviewSectionProps) {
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
    Number(taxRate) || 0
  );

  const taxableAmount = Math.max(0, subtotal - safeDiscount);

  const taxAmount = Number(
    ((taxableAmount * safeTaxRate) / 100).toFixed(2)
  );

  const totalAmount = Number(
    (taxableAmount + taxAmount).toFixed(2)
  );

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      {/* Dashboard Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border bg-muted/40 px-5 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
            <Eye size={19} />
          </div>

          <div>
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              Quotation Preview
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Review the quotation information before saving.
            </p>
          </div>
        </div>

        <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold tracking-wide text-blue-700 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-300">
          DRAFT
        </span>
      </div>

      {/* Customer-facing Quotation Document */}
      <div className="bg-muted/30 p-3 sm:p-5 lg:p-6">
        <div className="mx-auto max-w-5xl overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-900 shadow-sm">

          {/* Document Header */}
          <div className="space-y-6 p-5 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">
                  Quotation
                </p>

                <h3 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  {quotationNumber || "New Quotation"}
                </h3>

                <p className="mt-2 text-sm text-slate-500">
                  Quotation Details
                </p>
              </div>

              <div className="min-w-[145px] text-left text-sm sm:text-right">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Issue Date
                  </p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {formatDate(issueDate)}
                  </p>
                </div>

                <div className="mt-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Valid Until
                  </p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {formatDate(validUntil)}
                  </p>
                </div>
              </div>
            </div>

            <div className="h-px bg-slate-200" />

            {/* Customer and Travel Information */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <UserRound size={15} />
                  Customer
                </div>

                <p className="font-semibold text-slate-900">
                  {customer
                    ? `${customer.firstName} ${customer.lastName ?? ""}`.trim()
                    : "No customer selected"}
                </p>

                {customer?.email && (
                  <p className="mt-2 break-all text-sm text-slate-500">
                    {customer.email}
                  </p>
                )}

                {customer?.phone && (
                  <p className="mt-1 text-sm text-slate-500">
                    {customer.phone}
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <MapPin size={15} />
                  Travel Details
                </div>

                <p className="font-semibold text-slate-900">
                  {itinerary?.title || "No itinerary selected"}
                </p>

                {itinerary && (
                  <>
                    <p className="mt-2 text-sm text-slate-500">
                      {itinerary.destination || "Destination not specified"}
                    </p>

                    <p className="mt-2 text-sm text-slate-500">
                      {formatDate(itinerary.startDate)} –{" "}
                      {formatDate(itinerary.endDate)}
                    </p>
                  </>
                )}
              </div>
            </div>

            {/* Quotation Items */}
            <div>
              <h4 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-800">
                Quotation Breakdown
              </h4>

              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full min-w-[520px] text-left text-sm">
                  <thead className="bg-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Description</th>
                      <th className="px-4 py-3 text-right">Qty</th>
                      <th className="px-4 py-3 text-right">Unit Price</th>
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
                          No quotation items added yet.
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
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-bold text-slate-900">
                      Total
                    </span>

                    <span className="text-xl font-bold tabular-nums text-blue-700">
                      {formatMoney(totalAmount, currencyCode)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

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

            {/* Terms and Conditions */}
            {terms && (
              <div className="border-t border-slate-200 pt-5">
                <h4 className="mb-2 text-sm font-bold text-slate-800">
                  Terms & Conditions
                </h4>

                <p className="whitespace-pre-wrap text-sm leading-6 text-slate-600">
                  {terms}
                </p>
              </div>
            )}

            {/* Document Footer */}
            <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-5 text-xs text-slate-400">
              <CalendarDays size={14} />
              <span>
                This is a quotation preview. It is not yet an issued document.
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
