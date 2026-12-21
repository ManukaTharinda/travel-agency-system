
"use client";

import {
  Receipt,
  Percent,
  FileText,
  Hash,
} from "lucide-react";

import type { BillingSettings } from "./billing-types";

interface InvoiceConfigurationSectionProps {
  settings: BillingSettings;
  updateField: (
    field: keyof BillingSettings,
    value: string | number
  ) => void;
}

const inputClassName =
  "h-11 w-full rounded-xl border border-input bg-background pl-10 pr-4 text-sm text-foreground outline-none transition-all duration-200 placeholder:text-muted-foreground hover:border-primary/40 focus:border-primary focus:ring-4 focus:ring-primary/10";

export function InvoiceConfigurationSection({
  settings,
  updateField,
}: InvoiceConfigurationSectionProps) {
  return (
    <section
      id="invoice-configuration"
      className="scroll-mt-28 overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-colors duration-300"
    >
      {/* Section Header */}
      <div className="border-b border-border px-5 py-5 sm:px-6 md:px-7">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-primary">
            <Receipt className="h-5 w-5" />
          </div>

          <div>
            <h2 className="text-base font-semibold tracking-tight text-foreground sm:text-lg">
              Invoice Configuration
            </h2>

            <p className="mt-1 text-sm leading-5 text-muted-foreground">
              Manage your agency&apos;s default invoice and financial preferences.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-8 p-5 sm:p-6 md:p-7">

        {/* Invoice Information */}
        <div>
          <div className="mb-5">
            <h3 className="text-sm font-semibold text-foreground">
              Invoice Payment Preferences
            </h3>

            <p className="mt-1 text-xs text-muted-foreground">
              Set the default payment conditions displayed on your invoices.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">

            {/* Payment Terms */}
            <div className="space-y-2">
              <label
                htmlFor="default-payment-terms"
                className="text-sm font-medium text-foreground"
              >
                Default Payment Terms
              </label>

              <div className="relative">
                <FileText className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                <input
                  id="default-payment-terms"
                  type="text"
                  value={settings.defaultPaymentTerms}
                  onChange={(event) =>
                    updateField(
                      "defaultPaymentTerms",
                      event.target.value
                    )
                  }
                  placeholder="Payment due within 7 days"
                  className={inputClassName}
                />
              </div>

              <p className="text-xs text-muted-foreground">
                Example: Full payment required within 7 days.
              </p>
            </div>

            {/* Tax Rate */}
            <div className="space-y-2">
              <label
                htmlFor="default-tax-rate"
                className="text-sm font-medium text-foreground"
              >
                Default Tax Rate (%)
              </label>

              <div className="relative">
                <Percent className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                <input
                  id="default-tax-rate"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={settings.defaultTaxRate}
                  onChange={(event) =>
                    updateField(
                      "defaultTaxRate",
                      event.target.value
                    )
                  }
                  placeholder="0"
                  className={inputClassName}
                />
              </div>

              <p className="text-xs text-muted-foreground">
                Enter a percentage between 0 and 100.
              </p>
            </div>

            {/* Tax Registration Number */}
            <div className="space-y-2 md:col-span-2">
              <label
                htmlFor="tax-registration-number"
                className="text-sm font-medium text-foreground"
              >
                Tax Registration Number
              </label>

              <div className="relative">
                <Hash className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                <input
                  id="tax-registration-number"
                  type="text"
                  value={settings.taxRegistrationNumber}
                  onChange={(event) =>
                    updateField(
                      "taxRegistrationNumber",
                      event.target.value
                    )
                  }
                  placeholder="Enter your tax registration number"
                  className={inputClassName}
                />
              </div>

              <p className="text-xs text-muted-foreground">
                Optional. Displayed on invoices when provided.
              </p>
            </div>
          </div>
        </div>

        {/* Invoice Numbering Information */}
        <div className="rounded-xl border border-primary/15 bg-primary/5 p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-primary">
              <Hash className="h-5 w-5" />
            </div>

            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Automatic Invoice Numbering
              </h3>

              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Invoice prefixes and sequential numbering are managed
                separately through your agency numbering configuration.
                Each generated invoice will receive its own unique number.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
