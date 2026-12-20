
"use client";

import {
  Calculator,
  FileText,
  Percent,
  Coins,
  Wallet,
} from "lucide-react";

interface InvoiceFinancialSectionProps {
  currencyCode: string;
  discount: number;
  taxRate: number;
  amountPaid: number;
  notes: string;
  paymentTerms: string;
  subtotal: number;
  onCurrencyChange: (value: string) => void;
  onDiscountChange: (value: number) => void;
  onTaxRateChange: (value: number) => void;
  onAmountPaidChange: (value: number) => void;
  onNotesChange: (value: string) => void;
  onPaymentTermsChange: (value: string) => void;
}

const currencies = [
  { value: "LKR", label: "Sri Lankan Rupee (LKR)" },
  { value: "USD", label: "US Dollar (USD)" },
  { value: "EUR", label: "Euro (EUR)" },
  { value: "GBP", label: "British Pound (GBP)" },
  { value: "AUD", label: "Australian Dollar (AUD)" },
  { value: "CAD", label: "Canadian Dollar (CAD)" },
  { value: "INR", label: "Indian Rupee (INR)" },
  { value: "AED", label: "UAE Dirham (AED)" },
];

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

export default function InvoiceFinancialSection({
  currencyCode,
  discount,
  taxRate,
  amountPaid,
  notes,
  paymentTerms,
  subtotal,
  onCurrencyChange,
  onDiscountChange,
  onTaxRateChange,
  onAmountPaidChange,
  onNotesChange,
  onPaymentTermsChange,
}: InvoiceFinancialSectionProps) {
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

  const safeAmountPaid = Number.isFinite(amountPaid)
    ? Math.max(0, Math.min(amountPaid, totalAmount))
    : 0;

  const balanceDue = Number(
    Math.max(0, totalAmount - safeAmountPaid).toFixed(2)
  );

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      {/* Section Header */}
      <div className="mb-6 flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
          <Calculator size={19} />
        </div>

        <div>
          <h2 className="text-base font-semibold tracking-tight text-foreground">
            Invoice Financial Details
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Configure currency, discounts, taxes and payment information.
          </p>
        </div>
      </div>

      {/* Currency, Discount and Tax */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        <div>
          <label className={labelClass}>
            <span className="inline-flex items-center gap-2">
              <Coins size={15} className="text-muted-foreground" />
              Currency
            </span>
          </label>

          <select
            value={currencyCode}
            onChange={(event) => onCurrencyChange(event.target.value)}
            className={inputClass}
          >
            {currencies.map((currency) => (
              <option key={currency.value} value={currency.value}>
                {currency.label}
              </option>
            ))}
          </select>
        </div>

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
              onDiscountChange(Math.max(0, Number(event.target.value)))
            }
            className={inputClass}
          />

          <p className="mt-2 text-xs text-muted-foreground">
            Maximum:{" "}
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
              onTaxRateChange(
                Math.max(0, Math.min(100, Number(event.target.value)))
              )
            }
            className={inputClass}
          />

          <p className="mt-2 text-xs text-muted-foreground">
            Enter 0 if no tax applies.
          </p>
        </div>
      </div>

      {/* Payment Input */}
      <div className="mt-7 rounded-xl border border-border bg-muted/30 p-4 sm:p-5">
        <div className="mb-4 flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground">
            <Wallet size={17} />
          </div>

          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Payment Information
            </h3>

            <p className="mt-0.5 text-xs text-muted-foreground">
              Record any amount already received from the customer.
            </p>
          </div>
        </div>

        <div className="max-w-md">
          <label className={labelClass}>
            Amount Already Paid
          </label>

          <input
            type="number"
            min="0"
            max={totalAmount}
            step="0.01"
            value={amountPaid}
            onChange={(event) =>
              onAmountPaidChange(Math.max(0, Number(event.target.value)))
            }
            className={inputClass}
          />

          <p className="mt-2 text-xs text-muted-foreground">
            Enter 0 if the customer has not made a payment yet.
          </p>
        </div>
      </div>

      {/* Invoice Summary */}
      <div className="mt-7 rounded-2xl border border-border bg-muted/40 p-4 sm:p-5">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Invoice Summary
            </h3>

            <p className="mt-1 text-xs text-muted-foreground">
              Payment and outstanding balance breakdown.
            </p>
          </div>

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground">
            <Calculator size={17} />
          </div>
        </div>

        <div className="space-y-3.5 text-sm">
          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">
              Subtotal
            </span>

            <span className="font-medium tabular-nums text-foreground">
              {formatMoney(safeSubtotal, currencyCode)}
            </span>
          </div>

          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">
              Discount
            </span>

            <span className="font-medium tabular-nums text-red-600 dark:text-red-400">
              -{formatMoney(safeDiscount, currencyCode)}
            </span>
          </div>

          <div className="flex justify-between gap-4">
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
                Total Invoice Amount
              </span>

              <span className="text-xl font-bold tabular-nums tracking-tight text-primary">
                {formatMoney(totalAmount, currencyCode)}
              </span>
            </div>
          </div>

          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">
              Amount Paid
            </span>

            <span className="font-medium tabular-nums text-emerald-600 dark:text-emerald-400">
              -{formatMoney(safeAmountPaid, currencyCode)}
            </span>
          </div>

          <div className="border-t border-border pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-semibold text-foreground">
                Balance Due
              </span>

              <span className="text-xl font-bold tabular-nums text-red-600 dark:text-red-400">
                {formatMoney(balanceDue, currencyCode)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Notes and Payment Terms */}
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
            Payment Terms
          </label>

          <textarea
            value={paymentTerms}
            onChange={(event) => onPaymentTermsChange(event.target.value)}
            rows={4}
            maxLength={5000}
            placeholder="Enter payment conditions, bank transfer instructions and other payment information..."
            className={`${inputClass} min-h-[125px] resize-y leading-6`}
          />

          <p className="mt-2 text-right text-xs text-muted-foreground">
            {paymentTerms.length}/5000
          </p>
        </div>
      </div>
    </section>
  );
}
