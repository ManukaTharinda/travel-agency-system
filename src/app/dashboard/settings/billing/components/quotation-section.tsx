
"use client";

import {
  FileText,
  CalendarDays,
  ShieldCheck,
  Clock,
  CheckCircle2,
} from "lucide-react";

import type { BillingSettings } from "./billing-types";

interface QuotationSectionProps {
  settings: BillingSettings;
  updateField: (
    field: keyof BillingSettings,
    value: string | number
  ) => void;
}

const inputClassName =
  "h-11 w-full rounded-xl border border-input bg-background pl-10 pr-4 text-sm text-foreground outline-none transition-all duration-200 placeholder:text-muted-foreground hover:border-primary/40 focus:border-primary focus:ring-4 focus:ring-primary/10";

export function QuotationSection({
  settings,
  updateField,
}: QuotationSectionProps) {
  return (
    <section
      id="quotation-settings"
      className="scroll-mt-28 overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-colors duration-300"
    >
      {/* Section Header */}
      <div className="border-b border-border px-5 py-5 sm:px-6 md:px-7">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-primary">
            <FileText className="h-5 w-5" />
          </div>

          <div>
            <h2 className="text-base font-semibold tracking-tight text-foreground sm:text-lg">
              Quotation Configuration
            </h2>

            <p className="mt-1 text-sm leading-5 text-muted-foreground">
              Configure quotation validity, terms and customer acceptance conditions.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-8 p-5 sm:p-6 md:p-7">

        {/* Validity Configuration */}
        <div>
          <div className="mb-5">
            <h3 className="text-sm font-semibold text-foreground">
              Quotation Validity
            </h3>

            <p className="mt-1 text-xs text-muted-foreground">
              Set how long your travel quotations remain valid for customers.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">

            {/* Validity Days */}
            <div className="space-y-2">
              <label
                htmlFor="quotation-validity"
                className="text-sm font-medium text-foreground"
              >
                Validity Period (Days)
              </label>

              <div className="relative">
                <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                <input
                  id="quotation-validity"
                  type="number"
                  min="1"
                  max="365"
                  step="1"
                  value={settings.quotationValidityDays}
                  onChange={(event) =>
                    updateField(
                      "quotationValidityDays",
                      Number(event.target.value)
                    )
                  }
                  placeholder="14"
                  className={inputClassName}
                />
              </div>

              <p className="text-xs text-muted-foreground">
                Choose between 1 and 365 days.
              </p>
            </div>

            {/* Expiry Preview */}
            <div className="flex items-center gap-3 rounded-xl border border-primary/15 bg-primary/5 p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-primary">
                <Clock className="h-5 w-5" />
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  Default validity
                </p>

                <p className="mt-1 text-lg font-semibold text-foreground">
                  {settings.quotationValidityDays || 0} Days
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Terms and Conditions */}
        <div className="border-t border-border pt-7">
          <div className="mb-5">
            <h3 className="text-sm font-semibold text-foreground">
              Terms & Conditions
            </h3>

            <p className="mt-1 text-xs text-muted-foreground">
              Add the standard conditions that should appear on your quotations.
            </p>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="quotation-terms"
              className="text-sm font-medium text-foreground"
            >
              Quotation Terms
            </label>

            <textarea
              id="quotation-terms"
              rows={7}
              value={settings.quotationTerms}
              onChange={(event) =>
                updateField("quotationTerms", event.target.value)
              }
              placeholder={`1. This quotation is valid for the specified validity period.

2. Prices are subject to availability at the time of confirmation.

3. Any changes to the travel itinerary may affect the final price.

4. The final invoice will be issued after quotation confirmation.`}
              className="w-full resize-y rounded-xl border border-input bg-background px-4 py-3 text-sm leading-6 text-foreground outline-none transition-all duration-200 placeholder:text-muted-foreground hover:border-primary/40 focus:border-primary focus:ring-4 focus:ring-primary/10"
            />

            <p className="text-xs text-muted-foreground">
              These terms will be used as defaults when creating new quotations.
            </p>
          </div>
        </div>

        {/* Confirmation Workflow */}
        <div className="border-t border-border pt-7">
          <div className="mb-5">
            <h3 className="text-sm font-semibold text-foreground">
              Quotation Confirmation Workflow
            </h3>

            <p className="mt-1 text-xs text-muted-foreground">
              Understand what happens when a customer accepts a quotation.
            </p>
          </div>

          <div className="space-y-3">

            {/* Step 1 */}
            <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/30 p-4 transition-colors hover:bg-muted/50">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-primary">
                <FileText className="h-4 w-4" />
              </div>

              <div>
                <h4 className="text-sm font-semibold text-foreground">
                  Quotation Created & Sent
                </h4>

                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  The agency prepares the quotation and shares it with the customer.
                </p>
              </div>
            </div>

            {/* Step 2 */}
            <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/30 p-4 transition-colors hover:bg-muted/50">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-500/15 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
              </div>

              <div>
                <h4 className="text-sm font-semibold text-foreground">
                  Customer Confirms Quotation
                </h4>

                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  The quotation status changes to Confirmed after customer acceptance is recorded.
                </p>
              </div>
            </div>

            {/* Step 3 */}
            <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/30 p-4 transition-colors hover:bg-muted/50">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-indigo-500/15 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                <ShieldCheck className="h-4 w-4" />
              </div>

              <div>
                <h4 className="text-sm font-semibold text-foreground">
                  Invoice Generation
                </h4>

                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  The agency generates an invoice using the confirmed quotation details. The original quotation remains unchanged.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bank Details Notice */}
        <div className="flex items-start gap-3 rounded-xl border border-primary/15 bg-primary/5 p-4 sm:p-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-primary">
            <ShieldCheck className="h-5 w-5" />
          </div>

          <div>
            <h3 className="text-sm font-semibold text-foreground">
              No Bank Details Required
            </h3>

            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Customer quotations display tour information, pricing, taxes,
              discounts and quotation terms. Bank account information and
              payment instructions are reserved for invoices.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
