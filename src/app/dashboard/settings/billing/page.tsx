
"use client";

import { useEffect, useState } from "react";
import {
  Receipt,
  FileText,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Sparkles,
} from "lucide-react";

import { ThemeToggle } from "@/components/theme-toggle";

import {
  defaultBillingSettings,
  type BillingSettings,
  type DocumentType,
} from "./components/billing-types";

import { InvoiceConfigurationSection } from "./components/invoice-configuration-section";
import { BankPaymentSection } from "./components/bank-payment-section";
import { QuotationSection } from "./components/quotation-section";
import { BillingPreviewSection } from "./components/billing-preview-section";

type AgencyRole = "OWNER" | "ADMIN" | "STAFF";

function isAgencyRole(role: unknown): role is AgencyRole {
  return (
    role === "OWNER" ||
    role === "ADMIN" ||
    role === "STAFF"
  );
}

export default function BillingSettingsPage() {
  const [settings, setSettings] = useState<BillingSettings>(
    defaultBillingSettings
  );

  const [activeDocument, setActiveDocument] =
    useState<DocumentType>("invoice");

  const [currentUserRole, setCurrentUserRole] =
    useState<AgencyRole | null>(null);

  const canEdit =
    currentUserRole === "OWNER" ||
    currentUserRole === "ADMIN";

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Load billing settings and validate current user role
  useEffect(() => {
    let isMounted = true;

    async function loadSettings() {
      try {
        const response = await fetch(
          "/api/agency/billing-settings"
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.error || "Unable to load billing settings."
          );
        }

        if (!isAgencyRole(data.currentUserRole)) {
          throw new Error(
            "Unable to verify your agency permissions. Please refresh the page."
          );
        }

        const savedSettings = data.settings ?? data;

        if (isMounted) {
          setCurrentUserRole(data.currentUserRole);

          setSettings({
            ...defaultBillingSettings,
            bankName: savedSettings.bankName ?? "",
            bankBranch: savedSettings.bankBranch ?? "",
            accountName: savedSettings.accountName ?? "",
            accountNumber: savedSettings.accountNumber ?? "",
            swiftCode: savedSettings.swiftCode ?? "",
            paymentInstructions:
              savedSettings.paymentInstructions ?? "",
            defaultPaymentTerms:
              savedSettings.defaultPaymentTerms ??
              defaultBillingSettings.defaultPaymentTerms,
            defaultTaxRate: String(
              savedSettings.defaultTaxRate ??
                defaultBillingSettings.defaultTaxRate
            ),
            taxRegistrationNumber:
              savedSettings.taxRegistrationNumber ?? "",
            quotationValidityDays:
              savedSettings.quotationValidityDays ??
              defaultBillingSettings.quotationValidityDays,
            quotationTerms:
              savedSettings.quotationTerms ?? "",
          });
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load billing settings."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadSettings();

    return () => {
      isMounted = false;
    };
  }, []);

  // Update individual settings
  function updateField(
    field: keyof BillingSettings,
    value: string | number
  ) {
    if (!canEdit || saving) return;

    setSettings((previous) => ({
      ...previous,
      [field]: value,
    }));

    setMessage("");
    setError("");
  }

  // Save billing settings
  async function saveSettings() {
    if (!canEdit || saving) return;

    setSaving(true);
    setMessage("");
    setError("");

    try {
      if (
        !Number.isInteger(settings.quotationValidityDays) ||
        settings.quotationValidityDays < 1 ||
        settings.quotationValidityDays > 365
      ) {
        throw new Error(
          "Quotation validity must be between 1 and 365 whole days."
        );
      }

      const response = await fetch(
        "/api/agency/billing-settings",
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(settings),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to save billing settings."
        );
      }

      setMessage(
        "Your billing and quotation settings have been saved successfully."
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while saving."
      );
    } finally {
      setSaving(false);
    }
  }

  // Loading state
  if (loading) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-background px-4">
        <div className="flex w-full max-w-sm items-center gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>

          <div>
            <p className="text-sm font-semibold text-foreground">
              Loading billing settings
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Please wait while we retrieve your information.
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-background px-4 pb-32 pt-7 transition-colors duration-300 sm:px-6 lg:px-8">

      {/* Subtle Background Decoration */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -right-40 -top-40 h-[500px] w-[500px] rounded-full bg-primary/[0.05] blur-[110px]" />
        <div className="absolute -bottom-40 -left-40 h-[500px] w-[500px] rounded-full bg-blue-500/[0.04] blur-[110px]" />
      </div>

      <div className="relative mx-auto max-w-7xl space-y-8">

        {/* Page Header */}
        <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              <Sparkles className="h-4 w-4" />
              Workspace Settings
              <span className="text-muted-foreground">/</span>
              Billing & Documents
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl lg:text-4xl">
              Billing Configuration
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
              Manage invoice payment details, quotation validity
              and document terms for your travel agency.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />

            <button
              type="button"
              onClick={saveSettings}
              disabled={!canEdit || saving}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:opacity-90 hover:shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}

              {saving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </header>

        {/* STAFF Read-Only Notice */}
        {!canEdit && (
          <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-700 dark:text-amber-400">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />

            <div>
              <p className="font-semibold">
                View-only access
              </p>

              <p className="mt-1 text-muted-foreground">
                You can view billing and quotation settings, but only
                agency owners and administrators can make changes.
              </p>
            </div>
          </div>
        )}

        {/* Success Message */}
        {message && (
          <div
            role="status"
            className="flex items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-sm text-emerald-700 dark:text-emerald-400"
          >
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            {message}
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div
            role="alert"
            className="flex items-center gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive"
          >
            <AlertCircle className="h-5 w-5 shrink-0" />
            {error}
          </div>
        )}

        {/* Document Type Selector */}
        <section className="rounded-2xl border border-border bg-card p-2 shadow-sm">
          <div className="grid grid-cols-2 gap-2">

            <button
              type="button"
              onClick={() => {
                setActiveDocument("invoice");
                setMessage("");
                setError("");
              }}
              aria-pressed={activeDocument === "invoice"}
              className={`
                flex items-center justify-center gap-2 rounded-xl
                px-3 py-4 text-sm font-semibold
                transition-all duration-200 sm:gap-3
                ${
                  activeDocument === "invoice"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }
              `}
            >
              <Receipt className="h-5 w-5" />
              Invoice Settings
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveDocument("quotation");
                setMessage("");
                setError("");
              }}
              aria-pressed={activeDocument === "quotation"}
              className={`
                flex items-center justify-center gap-2 rounded-xl
                px-3 py-4 text-sm font-semibold
                transition-all duration-200 sm:gap-3
                ${
                  activeDocument === "quotation"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }
              `}
            >
              <FileText className="h-5 w-5" />
              Quotation Settings
            </button>
          </div>
        </section>

        {/* Document Description */}
        <div className="flex items-start gap-3 px-1">
          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-primary">
            {activeDocument === "invoice" ? (
              <Receipt className="h-5 w-5" />
            ) : (
              <FileText className="h-5 w-5" />
            )}
          </div>

          <div>
            <h2 className="text-base font-semibold text-foreground">
              {activeDocument === "invoice"
                ? "Invoice Configuration"
                : "Quotation Configuration"}
            </h2>

            <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
              {activeDocument === "invoice"
                ? "Configure payment information, tax details and default invoice terms."
                : "Configure quotation validity, customer acceptance conditions and quotation terms."}
            </p>
          </div>
        </div>

        {/* Main Settings Layout */}
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_0.95fr] lg:gap-7">

          {/* Left: Settings */}
          <fieldset
            disabled={!canEdit || saving}
            className="min-w-0 space-y-6 disabled:cursor-not-allowed"
          >
            {activeDocument === "invoice" ? (
              <>
                <InvoiceConfigurationSection
                  settings={settings}
                  updateField={updateField}
                />

                <BankPaymentSection
                  settings={settings}
                  updateField={updateField}
                />
              </>
            ) : (
              <QuotationSection
                settings={settings}
                updateField={updateField}
              />
            )}
          </fieldset>

          {/* Right: Live Preview */}
          <div className="min-w-0 space-y-5 lg:sticky lg:top-6">
            <BillingPreviewSection
              settings={settings}
              documentType={activeDocument}
            />
          </div>
        </div>
      </div>

      {/* Sticky Bottom Save Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-border bg-card/95 px-4 py-4 shadow-[0_-8px_30px_rgba(0,0,0,0.08)] backdrop-blur-xl sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 sm:flex-row sm:items-center">

          <div>
            <p className="text-sm font-semibold text-foreground">
              Billing configuration
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              Save your billing configuration to apply the changes.
            </p>
          </div>

          <button
            type="button"
            onClick={saveSettings}
            disabled={!canEdit || saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:opacity-90 hover:shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}

            {saving ? "Saving Settings..." : "Save All Settings"}
          </button>
        </div>
      </div>
    </main>
  );
}
