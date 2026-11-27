
"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, FileText, Loader2, Save } from "lucide-react";
import { useParams, useRouter } from "next/navigation";

import QuotationCustomerSection from "@/app/dashboard/documents/components/quotation-customer-section";
import QuotationItemsSection from "@/app/dashboard/documents/components/quotation-items-section";
import QuotationFinancialSection from "@/app/dashboard/documents/components/quotation-financial-section";
import QuotationPreviewSection from "@/app/dashboard/documents/components/quotation-preview-section";

import {
  defaultDocumentLineItem,
  type DocumentCustomer,
  type DocumentItinerary,
  type DocumentLineItem,
} from "@/app/dashboard/documents/components/document-types";

interface FormOptionsResponse {
  customers: DocumentCustomer[];
  itineraries: DocumentItinerary[];
}

interface QuotationItemResponse {
  id: string;
  category: string | null;
  name: string;
  description: string | null;
  quantity: number | string;
  unitPrice: number | string;
  lineTotal: number | string;
}

interface QuotationDetail {
  id: string;
  quotationNumber: string;
  status: string;
  customerId: string;
  sourceItineraryId: string | null;
  issueDate: string;
  validUntil: string;
  currencyCode: string;
  subtotal: number | string;
  discount: number | string;
  tax: number | string;
  totalAmount: number | string;
  notes: string | null;
  termsAndConditions: string | null;
  items: QuotationItemResponse[];
}

interface QuotationResponse {
  quotation: QuotationDetail;
  alreadyConverted: boolean;
  existingInvoice: {
    id: string;
    invoiceNumber: string;
    status: string;
  } | null;
}

interface ApiErrorResponse {
  error?: string;
}

function formatInputDate(value: string | Date) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toISOString().slice(0, 10);
}

function EditQuotationContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const quotationId = params.id;

  const [customers, setCustomers] = useState<DocumentCustomer[]>([]);
  const [itineraries, setItineraries] = useState<DocumentItinerary[]>([]);

  const [quotationNumber, setQuotationNumber] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [itineraryId, setItineraryId] = useState("");

  const [issueDate, setIssueDate] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [currencyCode, setCurrencyCode] = useState("LKR");

  const [items, setItems] = useState<DocumentLineItem[]>([
    defaultDocumentLineItem(),
  ]);

  const [discount, setDiscount] = useState(0);
  const [taxRate, setTaxRate] = useState(0);
  const [notes, setNotes] = useState("");
  const [terms, setTerms] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [error, setError] = useState("");

  // ------------------------------------------
  // LOAD QUOTATION AND FORM OPTIONS
  // ------------------------------------------

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const [optionsResponse, quotationResponse] =
        await Promise.all([
          fetch("/api/quotations/form-options", {
            method: "GET",
            cache: "no-store",
          }),

          fetch(
            `/api/quotations/${encodeURIComponent(quotationId)}`,
            {
              method: "GET",
              cache: "no-store",
            }
          ),
        ]);

      const optionsData = await optionsResponse.json();
      const quotationData = await quotationResponse.json();

      if (!optionsResponse.ok) {
        throw new Error(
          (optionsData as ApiErrorResponse).error ||
            "Unable to load agency form options."
        );
      }

      if (!quotationResponse.ok) {
        throw new Error(
          (quotationData as ApiErrorResponse).error ||
            "Unable to load quotation."
        );
      }

      const options = optionsData as FormOptionsResponse;
      const result = quotationData as QuotationResponse;

      if (!result.quotation) {
        throw new Error("Quotation details were not found.");
      }

      const quotation = result.quotation;

      if (quotation.status !== "DRAFT") {
        throw new Error(
          "Only draft quotations can be edited."
        );
      }

      if (result.alreadyConverted) {
        throw new Error(
          "This quotation has already been converted into an invoice."
        );
      }

      setCustomers(options.customers ?? []);
      setItineraries(options.itineraries ?? []);

      setQuotationNumber(quotation.quotationNumber);
      setCustomerId(quotation.customerId);
      setItineraryId(quotation.sourceItineraryId ?? "");

      setIssueDate(formatInputDate(quotation.issueDate));
      setValidUntil(formatInputDate(quotation.validUntil));

      setCurrencyCode(quotation.currencyCode);

      setItems(
        quotation.items.length > 0
          ? quotation.items.map((item) => ({
              id: item.id,
              category: item.category ?? "OTHER",
              name: item.name,
              description: item.description ?? "",
              quantity: Number(item.quantity),
              unitPrice: Number(item.unitPrice),
              lineTotal: Number(item.lineTotal),
            }))
          : [defaultDocumentLineItem()]
      );

      const quotationSubtotal = Number(quotation.subtotal);
      const quotationDiscount = Number(quotation.discount);
      const quotationTax = Number(quotation.tax);

      const taxableAmount = Math.max(
        0,
        quotationSubtotal - quotationDiscount
      );

      const calculatedTaxRate =
        taxableAmount > 0
          ? (quotationTax / taxableAmount) * 100
          : 0;

      setDiscount(quotationDiscount);
      setTaxRate(calculatedTaxRate);

      setNotes(quotation.notes ?? "");
      setTerms(quotation.termsAndConditions ?? "");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load quotation details."
      );
    } finally {
      setIsLoading(false);
    }
  }, [quotationId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // ------------------------------------------
  // SELECTED CUSTOMER AND ITINERARY
  // ------------------------------------------

  const selectedCustomer = useMemo(
    () => customers.find((customer) => customer.id === customerId),
    [customers, customerId]
  );

  const selectedItinerary = useMemo(
    () =>
      itineraries.find(
        (itinerary) => itinerary.id === itineraryId
      ),
    [itineraries, itineraryId]
  );

  // ------------------------------------------
  // FINANCIAL CALCULATIONS
  // ------------------------------------------

  const subtotal = useMemo(
    () =>
      items.reduce(
        (total, item) => total + item.lineTotal,
        0
      ),
    [items]
  );

  const handleCustomerChange = (value: string) => {
    setCustomerId(value);
    setItineraryId("");
  };

  const handleIssueDateChange = (value: string) => {
    setIssueDate(value);

    if (value && validUntil && validUntil < value) {
      setValidUntil(value);
    }
  };

  // ------------------------------------------
  // SAVE UPDATED QUOTATION
  // ------------------------------------------

  const handleSave = async () => {
    setError("");

    if (!customerId) {
      setError("Please select a customer.");
      return;
    }

    if (
      !issueDate ||
      !validUntil ||
      validUntil < issueDate
    ) {
      setError("Please provide valid quotation dates.");
      return;
    }

    if (!/^[A-Z]{3}$/.test(currencyCode)) {
      setError("Please provide a valid currency code.");
      return;
    }

    if (
      items.length === 0 ||
      items.some(
        (item) =>
          !item.name.trim() ||
          !Number.isFinite(item.quantity) ||
          !Number.isFinite(item.unitPrice) ||
          item.quantity <= 0 ||
          item.unitPrice < 0
      )
    ) {
      setError("Please check your quotation items and prices.");
      return;
    }

    if (
      !Number.isFinite(discount) ||
      discount < 0 ||
      discount > subtotal
    ) {
      setError("Discount cannot exceed the subtotal.");
      return;
    }

    if (
      !Number.isFinite(taxRate) ||
      taxRate < 0 ||
      taxRate > 100
    ) {
      setError("Please enter a valid tax rate.");
      return;
    }

    setIsSaving(true);

    try {
      const response = await fetch(
        `/api/quotations/${encodeURIComponent(quotationId)}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            customerId,
            itineraryId: itineraryId || null,
            issueDate,
            validUntil,
            currencyCode,
            items: items.map((item) => ({
              category: item.category,
              name: item.name,
              description: item.description,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
            })),
            discount,
            taxRate,
            notes,
            terms,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          (data as ApiErrorResponse).error ||
            "Unable to update quotation."
        );
      }

      router.push(`/dashboard/quotations/${quotationId}`);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while updating the quotation."
      );
    } finally {
      setIsSaving(false);
    }
  };

  // ------------------------------------------
  // PAGE
  // ------------------------------------------

  return (
    <main className="mx-auto w-full max-w-[1320px] space-y-5 px-3 pb-8 sm:px-5 lg:px-6">

      {/* Header */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-blue-500/20 bg-blue-500/10 p-3 text-blue-400">
            <FileText size={22} />
          </div>

          <div>
            <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              Edit Quotation
            </h1>

            <p className="mt-1 text-xs text-slate-400 sm:text-sm">
              {quotationNumber
                ? `Update quotation ${quotationNumber}`
                : "Update your quotation details."}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            router.push(`/dashboard/quotations/${quotationId}`)
          }
          disabled={isSaving}
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 disabled:opacity-50 sm:self-auto"
        >
          <ArrowLeft size={15} />
          Back to Quotation
        </button>
      </header>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-900/60 bg-red-950/30 px-4 py-3 text-sm text-red-300"
        >
          {error}
        </div>
      )}

      {/* Loading */}
      {isLoading ? (
        <div className="flex min-h-64 items-center justify-center rounded-2xl border border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-3 text-sm text-slate-400">
            <Loader2 size={18} className="animate-spin" />
            Loading quotation details...
          </div>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-6">
          <p className="text-sm text-slate-400">
            This quotation cannot be edited.
          </p>

          <button
            type="button"
            onClick={() =>
              router.push(`/dashboard/quotations/${quotationId}`)
            }
            className="mt-4 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-500"
          >
            Return to Quotation
          </button>
        </div>
      ) : (
        <>
          {/* Form and Preview */}
          <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(340px,0.85fr)]">

            {/* Form */}
            <div className="min-w-0 space-y-4">
              <QuotationCustomerSection
                customers={customers}
                itineraries={itineraries}
                customerId={customerId}
                itineraryId={itineraryId}
                issueDate={issueDate}
                validUntil={validUntil}
                onCustomerChange={handleCustomerChange}
                onItineraryChange={setItineraryId}
                onIssueDateChange={handleIssueDateChange}
                onValidUntilChange={setValidUntil}
              />

              <QuotationItemsSection
                items={items}
                currencyCode={currencyCode}
                onChange={setItems}
              />

              <QuotationFinancialSection
                currencyCode={currencyCode}
                discount={discount}
                taxRate={taxRate}
                notes={notes}
                terms={terms}
                subtotal={subtotal}
                onCurrencyChange={setCurrencyCode}
                onDiscountChange={setDiscount}
                onTaxRateChange={setTaxRate}
                onNotesChange={setNotes}
                onTermsChange={setTerms}
              />
            </div>

            {/* Live Preview */}
            <aside className="min-w-0 xl:sticky xl:top-5">
              <QuotationPreviewSection
                customer={selectedCustomer}
                itinerary={selectedItinerary}
                issueDate={issueDate}
                validUntil={validUntil}
                currencyCode={currencyCode}
                items={items}
                discount={discount}
                taxRate={taxRate}
                notes={notes}
                terms={terms}
              />

              <div className="mt-3 rounded-xl border border-blue-900/50 bg-blue-950/20 p-3">
                <p className="text-xs leading-relaxed text-blue-300">
                  Your quotation preview updates automatically as you
                  change customer details, services and financial
                  information.
                </p>
              </div>
            </aside>
          </div>

          {/* Actions */}
          <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-800 pt-5 sm:flex-row">
            <button
              type="button"
              onClick={() =>
                router.push(`/dashboard/quotations/${quotationId}`)
              }
              disabled={isSaving}
              className="rounded-xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-medium text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSaving ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}

              {isSaving ? "Saving Changes..." : "Save Changes"}
            </button>
          </div>
        </>
      )}
    </main>
  );
}
export default function EditQuotationPage() {
  return (
    <Suspense
      fallback={
        <div className="app-page-container py-12 text-center text-sm text-slate-400">
          Loading quotation editor...
        </div>
      }
    >
      <EditQuotationContent />
    </Suspense>
  );
}