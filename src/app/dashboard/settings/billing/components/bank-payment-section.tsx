
"use client";

import {
  Banknote,
  Building2,
  CreditCard,
  Hash,
  Landmark,
  Wallet,
} from "lucide-react";

import type { BillingSettings } from "./billing-types";

interface BankPaymentSectionProps {
  settings: BillingSettings;
  updateField: (
    field: keyof BillingSettings,
    value: string | number
  ) => void;
}

const inputClassName =
  "h-11 w-full rounded-xl border border-input bg-background pl-10 pr-4 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground hover:border-primary/40 focus:border-primary focus:ring-4 focus:ring-primary/10";

export function BankPaymentSection({
  settings,
  updateField,
}: BankPaymentSectionProps) {
  return (
    <section
      id="bank-payment"
      className="scroll-mt-28 overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-colors duration-300"
    >
      {/* Section Header */}
      <div className="border-b border-border px-5 py-5 sm:px-6 md:px-7">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-primary">
            <Banknote className="h-5 w-5" />
          </div>

          <div className="min-w-0">
            <h2 className="text-base font-semibold tracking-tight text-foreground sm:text-lg">
              Bank & Payment Details
            </h2>

            <p className="mt-1 text-sm leading-5 text-muted-foreground">
              Manage the bank account and payment information displayed on your invoices.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-8 p-5 sm:p-6 md:p-7">

        {/* Bank Information */}
        <div>
          <div className="mb-5">
            <h3 className="text-sm font-semibold text-foreground">
              Bank Account Information
            </h3>

            <p className="mt-1 text-xs text-muted-foreground">
              Enter the official bank account details of your agency.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">

            {/* Bank Name */}
            <div className="space-y-2">
              <label
                htmlFor="bank-name"
                className="text-sm font-medium text-foreground"
              >
                Bank Name
              </label>

              <div className="relative">
                <Landmark className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                <input
                  id="bank-name"
                  type="text"
                  value={settings.bankName}
                  onChange={(event) =>
                    updateField("bankName", event.target.value)
                  }
                  placeholder="e.g. Commercial Bank"
                  className={inputClassName}
                />
              </div>
            </div>

            {/* Branch */}
            <div className="space-y-2">
              <label
                htmlFor="bank-branch"
                className="text-sm font-medium text-foreground"
              >
                Bank Branch
              </label>

              <div className="relative">
                <Building2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                <input
                  id="bank-branch"
                  type="text"
                  value={settings.bankBranch}
                  onChange={(event) =>
                    updateField("bankBranch", event.target.value)
                  }
                  placeholder="e.g. Colombo Main Branch"
                  className={inputClassName}
                />
              </div>
            </div>

            {/* Account Holder */}
            <div className="space-y-2">
              <label
                htmlFor="account-name"
                className="text-sm font-medium text-foreground"
              >
                Account Holder Name
              </label>

              <div className="relative">
                <Wallet className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                <input
                  id="account-name"
                  type="text"
                  value={settings.accountName}
                  onChange={(event) =>
                    updateField("accountName", event.target.value)
                  }
                  placeholder="Enter account holder name"
                  className={inputClassName}
                />
              </div>
            </div>

            {/* Account Number */}
            <div className="space-y-2">
              <label
                htmlFor="account-number"
                className="text-sm font-medium text-foreground"
              >
                Account Number
              </label>

              <div className="relative">
                <CreditCard className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                <input
                  id="account-number"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  value={settings.accountNumber}
                  onChange={(event) =>
                    updateField("accountNumber", event.target.value)
                  }
                  placeholder="Enter bank account number"
                  className={inputClassName}
                />
              </div>
            </div>

            {/* SWIFT Code */}
            <div className="space-y-2 md:col-span-2">
              <label
                htmlFor="swift-code"
                className="text-sm font-medium text-foreground"
              >
                SWIFT / BIC Code
              </label>

              <div className="relative">
                <Hash className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                <input
                  id="swift-code"
                  type="text"
                  value={settings.swiftCode}
                  onChange={(event) =>
                    updateField("swiftCode", event.target.value)
                  }
                  placeholder="Enter SWIFT or BIC code"
                  className={inputClassName}
                />
              </div>

              <p className="text-xs text-muted-foreground">
                Optional. Useful for international bank transfers.
              </p>
            </div>
          </div>
        </div>

        {/* Payment Instructions */}
        <div className="border-t border-border pt-7">
          <div className="mb-5">
            <h3 className="text-sm font-semibold text-foreground">
              Payment Instructions
            </h3>

            <p className="mt-1 text-xs text-muted-foreground">
              Provide clear payment instructions for your customers.
            </p>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="payment-instructions"
              className="text-sm font-medium text-foreground"
            >
              Instructions
            </label>

            <textarea
              id="payment-instructions"
              rows={5}
              value={settings.paymentInstructions}
              onChange={(event) =>
                updateField(
                  "paymentInstructions",
                  event.target.value
                )
              }
              placeholder="Please transfer the payment to the bank account mentioned above and share the payment receipt with our agency..."
              className="w-full resize-y rounded-xl border border-input bg-background px-4 py-3 text-sm leading-6 text-foreground outline-none transition-all placeholder:text-muted-foreground hover:border-primary/40 focus:border-primary focus:ring-4 focus:ring-primary/10"
            />

            <p className="text-xs text-muted-foreground">
              These instructions will appear on generated invoices.
            </p>
          </div>
        </div>

        {/* Information Notice */}
        <div className="flex items-start gap-3 rounded-xl border border-primary/15 bg-primary/5 p-4 sm:p-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-primary">
            <Banknote className="h-5 w-5" />
          </div>

          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Invoice Payment Information
            </h3>

            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Bank information and payment instructions are used only
              when generating invoices. They are not displayed on
              customer quotations.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
