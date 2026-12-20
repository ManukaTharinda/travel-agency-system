
"use client";

import { Calculator, FileText, Percent } from "lucide-react";

interface QuotationFinancialSectionProps {
  currencyCode: string;
  discount: number;
  taxRate: number;
  notes: string;
  terms: string;
  subtotal: number;
  onDiscountChange: (value: number) => void;
  onTaxRateChange: (value: number) => void;
  onNotesChange: (value: string) => void;
  onTermsChange: (value: string) => void;
}

const inputClass =
  "w-full rounded-xl border border-input bg-background px-3.5 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15";

const labelClass =
  "mb-2 block text-sm font-medium text-foreground";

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

export default function QuotationFinancialSection({
  currencyCode,
  discount,
  taxRate,
  notes,
  terms,
  subtotal,
  onDiscountChange,
  onTaxRateChange,
  onNotesChange,
  onTermsChange,
}: QuotationFinancialSectionProps) {
  const safeSubtotal = Number.isFinite(subtotal)
    ? Math.max(0, subtotal)
    : 0;

  const safeDiscount = Number.isFinite(discount)
    ? Math.max(0, Math.min(discount, safeSubtotal))
    : 0;

  const safeTaxRate = Number.isFinite(taxRate)
    ? Math.max(0, Math.min(taxRate, 100))
    : 0;

  const taxableAmount = Math.max(0, safeSubtotal - safeDiscount);

  const taxAmount = Number(
    ((taxableAmount * safeTaxRate) / 100).toFixed(2)
  );

  const totalAmount = Number(
    (taxableAmount + taxAmount).toFixed(2)
  );

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      {/* Section Header */}
      <div className="mb-6 flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
          <Calculator size={19} />
        </div>

        <div className="min-w-0">
          <h2 className="text-base font-semibold tracking-tight text-foreground">
            Financial Details
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Configure discounts, taxes and quotation terms.
          </p>
        </div>
      </div>

      {/* Discount and Tax */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div>
          <label className={labelClass}>
            Discount Amount
          </label>

          <input
            type="number"
            min="0"
            max={safeSubtotal}
            step="0.01"
            value={discount}
            onChange={(event) =>
              onDiscountChange(Number(event.target.value))
            }
            className={inputClass}
          />

          <p className="mt-2 text-xs text-muted-foreground">
            Maximum discount:{" "}
            <span className="font-medium text-foreground">
              {formatMoney(safeSubtotal, currencyCode)}
            </span>
          </p>
        </div>

        <div>
          <label className={labelClass}>
            <span className="inline-flex items-center gap-2">
              <Percent size={15} className="text-muted-foreground" />
              Tax Rate (%)
            </span>
          </label>

          <input
            type="number"
            min="0"
            max="100"
            step="0.01"
            value={taxRate}
            onChange={(event) =>
              onTaxRateChange(Number(event.target.value))
            }
            className={inputClass}
          />

          <p className="mt-2 text-xs text-muted-foreground">
            Enter 0 if no tax applies.
          </p>
        </div>
      </div>

      {/* Quotation Summary */}
      <div className="mt-7 rounded-2xl border border-border bg-muted/40 p-4 sm:p-5">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Quotation Summary
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Financial breakdown of this quotation.
            </p>
          </div>

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground">
            <Calculator size={17} />
          </div>
        </div>

        <div className="space-y-3.5 text-sm">
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">
              Subtotal
            </span>

            <span className="font-medium tabular-nums text-foreground">
              {formatMoney(safeSubtotal, currencyCode)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">
              Discount
            </span>

            <span className="font-medium tabular-nums text-red-600 dark:text-red-400">
              -{formatMoney(safeDiscount, currencyCode)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">
              Tax ({safeTaxRate}%)
            </span>

            <span className="font-medium tabular-nums text-foreground">
              {formatMoney(taxAmount, currencyCode)}
            </span>
          </div>

          <div className="border-t border-border pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-semibold text-foreground">
                Total Quotation Amount
              </span>

              <span className="text-xl font-bold tabular-nums tracking-tight text-primary">
                {formatMoney(totalAmount, currencyCode)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Notes and Terms */}
      <div className="mt-7 space-y-6">
        <div>
          <label className={labelClass}>
            <span className="inline-flex items-center gap-2">
              <FileText size={15} className="text-muted-foreground" />
              Additional Notes
            </span>
          </label>

          <textarea
            value={notes}
            onChange={(event) => onNotesChange(event.target.value)}
            rows={3}
            maxLength={2000}
            placeholder="Add additional information for the customer..."
            className={`${inputClass} min-h-[100px] resize-y leading-6`}
          />

          <p className="mt-2 text-right text-xs text-muted-foreground">
            {notes.length}/2000
          </p>
        </div>

        <div>
          <label className={labelClass}>
            Terms & Conditions
          </label>

          <textarea
            value={terms}
            onChange={(event) => onTermsChange(event.target.value)}
            rows={4}
            maxLength={5000}
            placeholder="Enter quotation terms, cancellation policies, payment conditions and other important details..."
            className={`${inputClass} min-h-[125px] resize-y leading-6`}
          />

          <p className="mt-2 text-right text-xs text-muted-foreground">
            {terms.length}/5000
          </p>
        </div>
      </div>
    </section>
  );
}
