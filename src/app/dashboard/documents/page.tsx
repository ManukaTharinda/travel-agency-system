"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FileText,
  Loader2,
  RefreshCw,
  Sparkles,
  Receipt,
  Printer,
} from "lucide-react";

import DocumentTypeSwitcher from "./components/document-type-switcher";

import QuotationCustomerSection from "./components/quotation-customer-section";
import QuotationItemsSection from "./components/quotation-items-section";
import QuotationFinancialSection from "./components/quotation-financial-section";
import QuotationFormActions from "./components/quotation-form-actions";
import QuotationPreviewSection from "./components/quotation-preview-section";

import InvoiceCustomerSection from "./components/invoice-customer-section";
import InvoiceItemsSection from "./components/invoice-items-section";
import InvoiceFinancialSection from "./components/invoice-financial-section";
import InvoicePreviewSection from "./components/invoice-preview-section";
import InvoiceFormActions from "./components/invoice-form-actions";

import {
  defaultDocumentLineItem,
  type DocumentCustomer,
  type DocumentItinerary,
  type DocumentLineItem,
  type DocumentType,
  type QuotationRecord,
} from "./components/document-types";

interface FormOptionsResponse {
  customers: DocumentCustomer[];
  itineraries: DocumentItinerary[];
}

interface ApiErrorResponse {
  error?: string;
}

interface AgencyProfile {
  name?: string;
  email?: string | null;
  phone?: string | null;
  logoUrl?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  postalCode?: string | null;
  country?: string | null;
}

interface LetterheadSettings {
  letterheadUrl: string | null;
  letterheadMarginTop: number;
  letterheadMarginRight: number;
  letterheadMarginBottom: number;
  letterheadMarginLeft: number;
}

const defaultLetterheadSettings: LetterheadSettings = {
  letterheadUrl: null,
  letterheadMarginTop: 110,
  letterheadMarginRight: 24,
  letterheadMarginBottom: 50,
  letterheadMarginLeft: 24,
};

interface BillingSettings {
  bankName?: string | null;
  bankBranch?: string | null;
  accountName?: string | null;
  accountNumber?: string | null;
  swiftCode?: string | null;
  paymentInstructions?: string | null;
  defaultPaymentTerms?: string | null;
  defaultTaxRate?: string | number | null;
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
  items: Array<{
    id: string;
    category: string | null;
    name: string;
    description: string | null;
    quantity: number | string;
    unitPrice: number | string;
    lineTotal: number | string;
  }>;
}

function inputDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatInputDate(value: string | Date) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toISOString().slice(0, 10);
}

function getDefaultValidUntil(issueDate: string) {
  const date = new Date(`${issueDate}T00:00:00`);
  date.setDate(date.getDate() + 14);

  return inputDate(date);
}

export default function DocumentsPage() {
  const [documentType, setDocumentType] =
    useState<DocumentType>("quotation");

  // Shared agency data
  const [customers, setCustomers] = useState<DocumentCustomer[]>([]);
  const [itineraries, setItineraries] = useState<DocumentItinerary[]>([]);
  const [quotations, setQuotations] = useState<QuotationRecord[]>([]);

  const [agencyProfile, setAgencyProfile] =
    useState<AgencyProfile | null>(null);

  const [billingSettings, setBillingSettings] =
    useState<BillingSettings | null>(null);

  const [letterheadSettings, setLetterheadSettings] =
    useState<LetterheadSettings>(defaultLetterheadSettings);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // --------------------------------------------------
  // QUOTATION FORM STATE
  // --------------------------------------------------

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

  // --------------------------------------------------
  // INVOICE FORM STATE
  // --------------------------------------------------

  const [invoiceCustomerId, setInvoiceCustomerId] = useState("");
  const [invoiceQuotationId, setInvoiceQuotationId] =
    useState<string | null>(null);

  const [invoiceItineraryId, setInvoiceItineraryId] =
    useState<string | null>(null);

const [invoiceIssueDate, setInvoiceIssueDate] = useState("");
  const [invoiceDueDate, setInvoiceDueDate] = useState("");

  const [invoiceCurrencyCode, setInvoiceCurrencyCode] =
    useState("LKR");

  const [invoiceItems, setInvoiceItems] = useState<DocumentLineItem[]>([
    defaultDocumentLineItem(),
  ]);

  const [invoiceDiscount, setInvoiceDiscount] = useState(0);
  const [invoiceTaxRate, setInvoiceTaxRate] = useState(0);
  const [amountPaid, setAmountPaid] = useState(0);
  const [invoiceNotes, setInvoiceNotes] = useState("");
  const [paymentTerms, setPaymentTerms] = useState("");

  // --------------------------------------------------
  // LOAD FORM DATA
  // --------------------------------------------------

  const loadFormOptions = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const [
        optionsResponse,
        quotationsResponse,
        profileResponse,
        billingResponse,
        documentSettingsResponse,
      ] = await Promise.all([
        fetch("/api/quotations/form-options", {
          cache: "no-store",
        }),

        fetch("/api/quotations?status=CONFIRMED", {
          cache: "no-store",
        }),

        fetch("/api/agency/profile", {
          cache: "no-store",
        }),

        fetch("/api/agency/billing-settings", {
          cache: "no-store",
        }),

        fetch("/api/agency/document-settings", {
          cache: "no-store",
        }),
      ]);

      const optionsData = await optionsResponse.json();
      const quotationsData = await quotationsResponse.json();

      if (!optionsResponse.ok) {
        throw new Error(
          optionsData.error || "Unable to load agency data."
        );
      }

      if (!quotationsResponse.ok) {
        throw new Error(
          quotationsData.error || "Unable to load confirmed quotations."
        );
      }

      const options = optionsData as FormOptionsResponse;

      setCustomers(options.customers ?? []);
      setItineraries(options.itineraries ?? []);

      const quotationRecords = (quotationsData.quotations ?? []).map(
        (quotation: QuotationRecord) => ({
          ...quotation,
          totalAmount: Number(quotation.totalAmount),
        })
      );

      setQuotations(quotationRecords);

      if (profileResponse.ok) {
        const profileData = await profileResponse.json();

        setAgencyProfile(profileData.agency ?? null);
      }

      if (documentSettingsResponse.ok) {
        const documentSettingsData = await documentSettingsResponse.json();
        if (documentSettingsData.settings) {
          setLetterheadSettings({
            ...defaultLetterheadSettings,
            letterheadUrl: documentSettingsData.settings.letterheadUrl ?? null,
            letterheadMarginTop: Number(documentSettingsData.settings.letterheadMarginTop ?? 110),
            letterheadMarginRight: Number(documentSettingsData.settings.letterheadMarginRight ?? 24),
            letterheadMarginBottom: Number(documentSettingsData.settings.letterheadMarginBottom ?? 50),
            letterheadMarginLeft: Number(documentSettingsData.settings.letterheadMarginLeft ?? 24),
          });
        }
      }

      if (billingResponse.ok) {
        const billingData = await billingResponse.json();

        const settings: BillingSettings =
          billingData.settings ?? {};

        setBillingSettings(settings);

        setInvoiceTaxRate((current) =>
          current === 0
            ? Number(settings.defaultTaxRate ?? 0)
            : current
        );

        setPaymentTerms((current) =>
          current || settings.defaultPaymentTerms || ""
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load document data."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFormOptions();
  }, [loadFormOptions]);

  // Reload agency-specific data and clear form selections when the
  // dashboard agency switcher changes the active agency.
  useEffect(() => {
    const handleAgencyChange = () => {
      const today = inputDate(new Date());

      setCustomers([]);
      setItineraries([]);
      setQuotations([]);
      setAgencyProfile(null);
      setBillingSettings(null);
      setLetterheadSettings(defaultLetterheadSettings);

      setCustomerId("");
      setItineraryId("");
      setIssueDate(today);
      setValidUntil(getDefaultValidUntil(today));
      setCurrencyCode("LKR");
      setItems([defaultDocumentLineItem()]);
      setDiscount(0);
      setTaxRate(0);
      setNotes("");
      setTerms("");

      setInvoiceCustomerId("");
      setInvoiceQuotationId(null);
      setInvoiceItineraryId(null);
      setInvoiceIssueDate(today);
      setInvoiceDueDate("");
      setInvoiceCurrencyCode("LKR");
      setInvoiceItems([defaultDocumentLineItem()]);
      setInvoiceDiscount(0);
      setInvoiceTaxRate(0);
      setAmountPaid(0);
      setInvoiceNotes("");
      setPaymentTerms("");

      setError("");
      setSuccess("");

      void loadFormOptions();
    };

    window.addEventListener("agency-changed", handleAgencyChange);

    return () => {
      window.removeEventListener("agency-changed", handleAgencyChange);
    };
  }, [loadFormOptions]);

  // Initialize document dates after the page mounts in the browser.
  useEffect(() => {
    const today = inputDate(new Date());

    setIssueDate(today);
    setValidUntil(getDefaultValidUntil(today));
    setInvoiceIssueDate(today);
  }, []);

  // --------------------------------------------------
  // QUOTATION CALCULATIONS
  // --------------------------------------------------

  const selectedCustomer = useMemo(
    () => customers.find((customer) => customer.id === customerId),
    [customers, customerId]
  );

  const selectedItinerary = useMemo(
    () => itineraries.find((itinerary) => itinerary.id === itineraryId),
    [itineraries, itineraryId]
  );

  const subtotal = useMemo(
    () => items.reduce((total, item) => total + item.lineTotal, 0),
    [items]
  );

  // --------------------------------------------------
  // INVOICE CALCULATIONS
  // --------------------------------------------------

  const selectedInvoiceCustomer = useMemo(
    () =>
      customers.find(
        (customer) => customer.id === invoiceCustomerId
      ),
    [customers, invoiceCustomerId]
  );

  const selectedInvoiceItinerary = useMemo(
    () =>
      itineraries.find(
        (itinerary) => itinerary.id === invoiceItineraryId
      ),
    [itineraries, invoiceItineraryId]
  );

  const invoiceSubtotal = useMemo(
    () =>
      invoiceItems.reduce(
        (total, item) => total + item.lineTotal,
        0
      ),
    [invoiceItems]
  );

  const agencyAddress = [
    agencyProfile?.addressLine1,
    agencyProfile?.addressLine2,
    agencyProfile?.city,
    agencyProfile?.postalCode,
    agencyProfile?.country,
  ]
    .filter(Boolean)
    .join(", ");

  // --------------------------------------------------
  // RESET QUOTATION FORM
  // --------------------------------------------------

  const resetForm = () => {
    const today = inputDate(new Date());

    setCustomerId("");
    setItineraryId("");
    setIssueDate(today);
    setValidUntil(getDefaultValidUntil(today));
    setCurrencyCode("LKR");

    setItems([defaultDocumentLineItem()]);

    setDiscount(0);
    setTaxRate(0);
    setNotes("");
    setTerms("");

    setError("");
    setSuccess("");
  };

  const handleCustomerChange = (value: string) => {
    setCustomerId(value);
    setItineraryId("");
  };

  const handleIssueDateChange = (value: string) => {
    setIssueDate(value);

    if (value && (!validUntil || validUntil < value)) {
      setValidUntil(getDefaultValidUntil(value));
    }
  };

  // --------------------------------------------------
  // SAVE QUOTATION
  // --------------------------------------------------

  const handleSaveDraft = async () => {
    setError("");
    setSuccess("");

    if (!customerId) {
      setError("Please select a customer.");
      return;
    }

    if (!issueDate || !validUntil || validUntil < issueDate) {
      setError("Please provide valid quotation dates.");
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
      const response = await fetch("/api/quotations", {
        method: "POST",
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
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          (data as ApiErrorResponse).error ||
            "Unable to save quotation."
        );
      }

      setSuccess(
        `Quotation ${data.quotation.quotationNumber} saved successfully as a draft.`
      );

      resetForm();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while saving."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveAndSend = () => {
    setError(
      "Email delivery is not available yet. Save the quotation as a draft for now."
    );
  };

  // --------------------------------------------------
  // RESET INVOICE FORM
  // --------------------------------------------------

  const resetInvoiceForm = () => {
    const today = inputDate(new Date());

    setInvoiceCustomerId("");
    setInvoiceQuotationId(null);
    setInvoiceItineraryId(null);

    setInvoiceIssueDate(today);
    setInvoiceDueDate("");

    setInvoiceCurrencyCode("LKR");

    setInvoiceItems([defaultDocumentLineItem()]);

    setInvoiceDiscount(0);
    setInvoiceTaxRate(
      Number(billingSettings?.defaultTaxRate ?? 0)
    );

    setAmountPaid(0);
    setInvoiceNotes("");
    setPaymentTerms(
      billingSettings?.defaultPaymentTerms ?? ""
    );

    setError("");
    setSuccess("");
  };

  // --------------------------------------------------
  // INVOICE CUSTOMER CHANGE
  // --------------------------------------------------

  const handleInvoiceCustomerChange = (value: string) => {
    setInvoiceCustomerId(value);
    setInvoiceQuotationId(null);
    setInvoiceItineraryId(null);
  };

  // --------------------------------------------------
  // LOAD CONFIRMED QUOTATION DETAILS
  // --------------------------------------------------

  const handleInvoiceQuotationChange = async (value: string) => {
    setError("");
    setSuccess("");

    if (!value) {
      setInvoiceQuotationId(null);
      return;
    }

    setInvoiceQuotationId(value);

    try {
      const response = await fetch(
        `/api/quotations/${encodeURIComponent(value)}`,
        {
          method: "GET",
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to load quotation details."
        );
      }

      if (data.alreadyConverted) {
        throw new Error(
          `This quotation has already been converted into invoice ${data.existingInvoice?.invoiceNumber ?? ""}.`
        );
      }

      const quotation = data.quotation as QuotationDetail;

      if (quotation.status !== "CONFIRMED") {
        throw new Error(
          "Only confirmed quotations can be converted."
        );
      }

      const quotationSubtotal = Number(quotation.subtotal);
      const quotationDiscount = Number(quotation.discount);
      const quotationTax = Number(quotation.tax);

      const taxableAmount = Math.max(
        0,
        quotationSubtotal - quotationDiscount
      );

      const quotationTaxRate =
        taxableAmount > 0
          ? (quotationTax / taxableAmount) * 100
          : 0;

      setInvoiceCustomerId(quotation.customerId);

      setInvoiceItineraryId(
        quotation.sourceItineraryId ?? null
      );

      setInvoiceIssueDate(
        formatInputDate(quotation.issueDate)
      );

      setInvoiceCurrencyCode(quotation.currencyCode);

      setInvoiceItems(
        quotation.items.map((item) => ({
          id: item.id,
          category: item.category ?? "OTHER",
          name: item.name,
          description: item.description ?? "",
          quantity: Number(item.quantity),
          unitPrice: Number(item.unitPrice),
          lineTotal: Number(item.lineTotal),
        }))
      );

      setInvoiceDiscount(quotationDiscount);
      setInvoiceTaxRate(quotationTaxRate);

      setAmountPaid(0);
      setInvoiceNotes(quotation.notes ?? "");

      setPaymentTerms(
        quotation.termsAndConditions ??
          billingSettings?.defaultPaymentTerms ??
          ""
      );

      setSuccess(
        `Quotation ${quotation.quotationNumber} loaded successfully. Review the invoice details before saving.`
      );
    } catch (err) {
      setInvoiceQuotationId(null);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load quotation."
      );
    }
  };

  // --------------------------------------------------
  // INVOICE ISSUE DATE CHANGE
  // --------------------------------------------------

  const handleInvoiceIssueDateChange = (value: string) => {
    setInvoiceIssueDate(value);

    if (invoiceDueDate && value && invoiceDueDate < value) {
      setInvoiceDueDate("");
    }
  };

  // --------------------------------------------------
  // SAVE INVOICE
  // --------------------------------------------------

  const handleSaveInvoice = async (
    action: "DRAFT" | "ISSUE"
  ) => {
    setError("");
    setSuccess("");

    if (!invoiceCustomerId && !invoiceQuotationId) {
      setError("Please select a customer or confirmed quotation.");
      return;
    }

    if (!invoiceIssueDate) {
      setError("Please provide an invoice issue date.");
      return;
    }

    if (
      invoiceDueDate &&
      invoiceDueDate < invoiceIssueDate
    ) {
      setError("Payment due date cannot be before the issue date.");
      return;
    }

    if (
      invoiceItems.length === 0 ||
      invoiceItems.some(
        (item) =>
          !item.name.trim() ||
          !Number.isFinite(item.quantity) ||
          !Number.isFinite(item.unitPrice) ||
          item.quantity <= 0 ||
          item.unitPrice < 0
      )
    ) {
      setError("Please check your invoice items and prices.");
      return;
    }

    if (
      !Number.isFinite(invoiceDiscount) ||
      invoiceDiscount < 0 ||
      invoiceDiscount > invoiceSubtotal
    ) {
      setError("Discount cannot exceed the invoice subtotal.");
      return;
    }

    if (
      !Number.isFinite(invoiceTaxRate) ||
      invoiceTaxRate < 0 ||
      invoiceTaxRate > 100
    ) {
      setError("Please enter a valid tax rate.");
      return;
    }

    const taxableAmount = Math.max(
      0,
      invoiceSubtotal - invoiceDiscount
    );

    const calculatedTotal =
      taxableAmount +
      (taxableAmount * invoiceTaxRate) / 100;

    if (
      !Number.isFinite(amountPaid) ||
      amountPaid < 0 ||
      amountPaid > calculatedTotal
    ) {
      setError("Amount paid cannot exceed the invoice total.");
      return;
    }

    setIsSaving(true);

    try {
      const response = await fetch("/api/invoices", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customerId: invoiceCustomerId || undefined,
          quotationId: invoiceQuotationId,
          itineraryId: invoiceItineraryId,
          issueDate: invoiceIssueDate,
          dueDate: invoiceDueDate || null,
          currencyCode: invoiceCurrencyCode,

          items: invoiceItems.map((item) => ({
            category: item.category,
            name: item.name,
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
          })),

          discount: invoiceDiscount,
          taxRate: invoiceTaxRate,
          amountPaid,
          notes: invoiceNotes,
          paymentTerms,
          action,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          (data as ApiErrorResponse).error ||
            "Unable to save invoice."
        );
      }

      const invoiceNumber = data.invoice.invoiceNumber;

      setSuccess(
        action === "DRAFT"
          ? `Invoice ${invoiceNumber} saved successfully as a draft.`
          : `Invoice ${invoiceNumber} saved successfully.`
      );

      resetInvoiceForm();

      // Refresh confirmed quotations so converted quotations
      // can no longer be selected.
      void loadFormOptions();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while saving the invoice."
      );
    } finally {
      setIsSaving(false);
    }
  };

  // --------------------------------------------------
  // PAGE
  // --------------------------------------------------

  return (
    <>
      <style jsx global>{`
        @media print {
          @page { size: A4 portrait; margin: 0; }

          html, body {
            width: 210mm !important;
            min-height: 297mm !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          body * { visibility: hidden !important; }
          #quotation-print-area, #quotation-print-area *,
          #invoice-print-area, #invoice-print-area * { visibility: visible !important; }

          #quotation-print-area, #invoice-print-area {
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            display: block !important;
            box-sizing: border-box !important;
            width: 210mm !important;
            min-height: 297mm !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: visible !important;
            border: 0 !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            background: transparent !important;
            color: #1f2937 !important;
          }

          /* Full-page uploaded A4 letterhead. */
          .document-letterhead-print-background {
            position: fixed !important;
            inset: 0 !important;
            z-index: 0 !important;
            display: block !important;
            width: 210mm !important;
            height: 297mm !important;
            object-fit: fill !important;
            border: 0 !important;
            background: transparent !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          /* Move content safely below the logo/header artwork. */
          .document-letterhead-print-content {
            position: relative !important;
            z-index: 1 !important;
            box-sizing: border-box !important;
            width: 210mm !important;
            min-height: 297mm !important;
            margin: 0 auto !important;
            padding-top: calc(${letterheadSettings.letterheadMarginTop}px + 55px) !important;
            padding-right: ${letterheadSettings.letterheadMarginRight}px !important;
            padding-bottom: ${letterheadSettings.letterheadMarginBottom}px !important;
            padding-left: ${letterheadSettings.letterheadMarginLeft}px !important;
            background: transparent !important;
          }

          /* Hide only the interactive preview title and draft/payment badge. */
          #quotation-print-area .document-letterhead-print-content > section > div:first-child,
          #invoice-print-area .document-letterhead-print-content > section > div:first-child {
            display: none !important;
          }

          /* Main printable content: centred and without an outer frame. */
          #quotation-print-area .document-letterhead-print-content > section,
          #invoice-print-area .document-letterhead-print-content > section {
            display: block !important;
            box-sizing: border-box !important;
            width: 100% !important;
            max-width: 170mm !important;
            margin: 0 auto !important;
            padding: 0 !important;
            border: 0 !important;
            border-radius: 0 !important;
            outline: 0 !important;
            box-shadow: none !important;
            background: transparent !important;
          }

          /* Rounded frames around each main content section. */
          #quotation-print-area .document-letterhead-print-content > section .space-y-6 > div,
          #invoice-print-area .document-letterhead-print-content > section .space-y-6 > div {
            box-sizing: border-box !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 0 12px !important;
            padding: 12px 14px !important;
            border: 1px solid #cbd5e1 !important;
            border-radius: 10px !important;
            background: #ffffff !important;
            box-shadow: none !important;
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }

          /* Customer and travel panels remain side by side on A4. */
          #quotation-print-area .document-letterhead-print-content > section .space-y-6 .grid > div,
          #invoice-print-area .document-letterhead-print-content > section .space-y-6 .grid > div {
            min-width: 0 !important;
            box-sizing: border-box !important;
            border: 1px solid #cbd5e1 !important;
            border-radius: 9px !important;
            padding: 10px 12px !important;
            background: #ffffff !important;
          }

          /* Remove decorative rules outside tables; retain table row separators. */
          #quotation-print-area hr, #invoice-print-area hr {
            display: none !important;
          }
          #quotation-print-area .border-b, #invoice-print-area .border-b,
          #quotation-print-area .border-t, #invoice-print-area .border-t {
            border-color: transparent !important;
          }

          /* Readable table: white header, visible headings, thin row rules. */
          #quotation-print-area table, #invoice-print-area table {
            width: 100% !important;
            border-collapse: collapse !important;
            table-layout: fixed !important;
            background: #ffffff !important;
            border: 1px solid #cbd5e1 !important;
            border-radius: 8px !important;
            overflow: hidden !important;
          }
          #quotation-print-area thead, #quotation-print-area tbody,
          #quotation-print-area tr, #quotation-print-area th,
          #quotation-print-area td, #invoice-print-area thead,
          #invoice-print-area tbody, #invoice-print-area tr,
          #invoice-print-area th, #invoice-print-area td {
            background: #ffffff !important;
            color: #1f2937 !important;
            opacity: 1 !important;
          }
          #quotation-print-area th, #quotation-print-area td,
          #invoice-print-area th, #invoice-print-area td {
            padding: 8px 7px !important;
            border: 0 !important;
            border-bottom: 1px solid #d1d5db !important;
            text-align: left !important;
            vertical-align: top !important;
            overflow-wrap: anywhere !important;
          }
          #quotation-print-area th, #invoice-print-area th {
            font-weight: 700 !important;
            color: #111827 !important;
            border-bottom: 1px solid #9ca3af !important;
          }
          #quotation-print-area td:last-child, #quotation-print-area th:last-child,
          #invoice-print-area td:last-child, #invoice-print-area th:last-child {
            text-align: right !important;
          }

          /* Force every date, label and value to print in readable ink. */
          #quotation-print-area .document-letterhead-print-content *,
          #invoice-print-area .document-letterhead-print-content * {
            opacity: 1 !important;
            text-shadow: none !important;
            visibility: visible !important;
          }
          #quotation-print-area .document-letterhead-print-content p,
          #quotation-print-area .document-letterhead-print-content span,
          #quotation-print-area .document-letterhead-print-content div,
          #quotation-print-area .document-letterhead-print-content h1,
          #quotation-print-area .document-letterhead-print-content h2,
          #quotation-print-area .document-letterhead-print-content h3,
          #quotation-print-area .document-letterhead-print-content td,
          #quotation-print-area .document-letterhead-print-content th,
          #invoice-print-area .document-letterhead-print-content p,
          #invoice-print-area .document-letterhead-print-content span,
          #invoice-print-area .document-letterhead-print-content div,
          #invoice-print-area .document-letterhead-print-content h1,
          #invoice-print-area .document-letterhead-print-content h2,
          #invoice-print-area .document-letterhead-print-content h3,
          #invoice-print-area .document-letterhead-print-content td,
          #invoice-print-area .document-letterhead-print-content th {
            color: #273444 !important;
            -webkit-text-fill-color: #273444 !important;
          }
          #quotation-print-area .document-letterhead-print-content h1,
          #quotation-print-area .document-letterhead-print-content h2,
          #quotation-print-area .document-letterhead-print-content h3,
          #quotation-print-area .document-letterhead-print-content strong,
          #quotation-print-area .document-letterhead-print-content b,
          #invoice-print-area .document-letterhead-print-content h1,
          #invoice-print-area .document-letterhead-print-content h2,
          #invoice-print-area .document-letterhead-print-content h3,
          #invoice-print-area .document-letterhead-print-content strong,
          #invoice-print-area .document-letterhead-print-content b {
            color: #111827 !important;
            -webkit-text-fill-color: #111827 !important;
          }

          .print\:hidden { display: none !important; }
        }
      `}</style>

      <main className="mx-auto w-full max-w-[1440px] space-y-7 px-3 pb-10 sm:px-5 lg:px-7">

      {/* Page Header */}
      <header className="flex flex-col justify-between gap-5 rounded-2xl border border-border bg-card p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl border border-primary/20 bg-primary/10 p-3.5 text-primary">
            <FileText size={22} />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Document Generator
              </h1>

              <span className="rounded-md border border-primary/20 bg-primary/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-primary">
                V1
              </span>
            </div>

            <p className="mt-1.5 text-sm text-muted-foreground">
              Create and manage your travel documents.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadFormOptions}
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto"
        >
          <RefreshCw
            size={14}
            className={isLoading ? "animate-spin" : ""}
          />
          Refresh Data
        </button>
      </header>

      {/* Document Switcher */}
      <div className="max-w-[480px]">
        <DocumentTypeSwitcher
          value={documentType}
          onChange={(value) => {
            setDocumentType(value);
            setError("");
            setSuccess("");
          }}
        />
      </div>

      {/* Feedback */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/25 bg-destructive/10 px-4 py-3.5 text-sm font-medium text-destructive"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3.5 text-sm font-medium text-emerald-700 dark:text-emerald-300"
        >
          {success}
        </div>
      )}

      {/* Loading */}
      {isLoading ? (
        <div className="flex min-h-72 items-center justify-center rounded-2xl border border-border bg-card shadow-sm">
          <div className="flex items-center gap-3 text-sm font-medium text-muted-foreground">
            <Loader2 size={18} className="animate-spin" />
            Loading your agency data...
          </div>
        </div>
      ) : documentType === "quotation" ? (

        /* ==========================================
           QUOTATION WORKSPACE
        ========================================== */
        <>
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
            <div>
              <div className="flex items-center gap-2.5">
                <Sparkles size={16} className="text-blue-500" />

                <h2 className="text-lg font-semibold tracking-tight text-foreground">
                  Create New Quotation
                </h2>
              </div>

              <p className="mt-1.5 text-sm text-muted-foreground">
                Complete the details and review your document.
              </p>
            </div>

            <button
              type="button"
              onClick={resetForm}
              disabled={isSaving}
              className="rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
            >
              Reset Form
            </button>
          </div>

          <div className="grid grid-cols-1 items-start gap-5 2xl:grid-cols-[minmax(0,1.35fr)_minmax(360px,0.85fr)] 2xl:gap-6">

            {/* Left: Quotation Form */}
            <div className="min-w-0 space-y-5">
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
                onCurrencyChange={setCurrencyCode}
                onChange={setItems}
              />

              <QuotationFinancialSection
                currencyCode={currencyCode}
                discount={discount}
                taxRate={taxRate}
                notes={notes}
                terms={terms}
                subtotal={subtotal}
                onDiscountChange={setDiscount}
                onTaxRateChange={setTaxRate}
                onNotesChange={setNotes}
                onTermsChange={setTerms}
              />
            </div>

            {/* Right: Quotation Preview */}
            <aside className="min-w-0 2xl:sticky 2xl:top-5">
              <div id="quotation-print-area" className="relative overflow-hidden rounded-2xl border border-border bg-white text-slate-900 shadow-sm">
                {letterheadSettings.letterheadUrl && (
                  letterheadSettings.letterheadUrl.toLowerCase().split("?")[0].endsWith(".pdf") ? (
                    <iframe title="Agency A4 letterhead" src={letterheadSettings.letterheadUrl} className="document-letterhead-print-background pointer-events-none absolute inset-0 hidden h-full w-full border-0 print:block" aria-hidden="true" />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={letterheadSettings.letterheadUrl} alt="" className="document-letterhead-print-background pointer-events-none absolute inset-0 hidden h-full w-full object-fill print:block" />
                  )
                )}
                <div className="document-letterhead-print-content relative z-10">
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
                </div>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                disabled={!customerId || isSaving}
                className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm font-semibold text-foreground shadow-sm transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50 print:hidden"
              >
                <Printer size={16} />
                Print Quotation Preview
              </button>

              <div className="mt-3 rounded-xl border border-primary/20 bg-primary/5 p-4 print:hidden">
                <div className="flex items-start gap-2">
                  <Sparkles
                    size={15}
                    className="mt-0.5 shrink-0 text-primary"
                  />

                  <p className="text-sm leading-relaxed text-foreground/80">
                    Your preview updates as you change customer details,
                    services and financial information.
                  </p>
                </div>
              </div>
            </aside>
          </div>

          <QuotationFormActions
            isSaving={isSaving}
            onSaveDraft={handleSaveDraft}
            onSaveAndSend={handleSaveAndSend}
            onCancel={resetForm}
          />
        </>

      ) : (

        /* ==========================================
           INVOICE WORKSPACE
        ========================================== */
        <>
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
            <div>
              <div className="flex items-center gap-2.5">
                <Receipt size={17} className="text-blue-500" />

                <h2 className="text-lg font-semibold tracking-tight text-foreground">
                  Create New Invoice
                </h2>
              </div>

              <p className="mt-1.5 text-sm text-muted-foreground">
                Create an invoice or convert a confirmed quotation.
              </p>
            </div>

            <button
              type="button"
              onClick={resetInvoiceForm}
              disabled={isSaving}
              className="rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
            >
              Reset Form
            </button>
          </div>

          <div className="grid grid-cols-1 items-start gap-5 2xl:grid-cols-[minmax(0,1.35fr)_minmax(360px,0.85fr)] 2xl:gap-6">

            {/* Left: Invoice Form */}
            <div className="min-w-0 space-y-5">
              <InvoiceCustomerSection
                customers={customers}
                itineraries={itineraries}
                quotations={quotations}
                customerId={invoiceCustomerId}
                quotationId={invoiceQuotationId}
                itineraryId={invoiceItineraryId}
                issueDate={invoiceIssueDate}
                dueDate={invoiceDueDate}
                onCustomerChange={handleInvoiceCustomerChange}
                onQuotationChange={handleInvoiceQuotationChange}
                onItineraryChange={setInvoiceItineraryId}
                onIssueDateChange={handleInvoiceIssueDateChange}
                onDueDateChange={setInvoiceDueDate}
              />

              <InvoiceItemsSection
                items={invoiceItems}
                currencyCode={invoiceCurrencyCode}
                onChange={setInvoiceItems}
              />

              <InvoiceFinancialSection
                currencyCode={invoiceCurrencyCode}
                discount={invoiceDiscount}
                taxRate={invoiceTaxRate}
                amountPaid={amountPaid}
                notes={invoiceNotes}
                paymentTerms={paymentTerms}
                subtotal={invoiceSubtotal}
                onCurrencyChange={setInvoiceCurrencyCode}
                onDiscountChange={setInvoiceDiscount}
                onTaxRateChange={setInvoiceTaxRate}
                onAmountPaidChange={setAmountPaid}
                onNotesChange={setInvoiceNotes}
                onPaymentTermsChange={setPaymentTerms}
              />
            </div>

            {/* Right: Invoice Preview */}
            <aside className="min-w-0 2xl:sticky 2xl:top-5">
              <div id="invoice-print-area" className="relative overflow-hidden rounded-2xl border border-border bg-white text-slate-900 shadow-sm">
                {letterheadSettings.letterheadUrl && (
                  letterheadSettings.letterheadUrl.toLowerCase().split("?")[0].endsWith(".pdf") ? (
                    <iframe title="Agency A4 letterhead" src={letterheadSettings.letterheadUrl} className="document-letterhead-print-background pointer-events-none absolute inset-0 hidden h-full w-full border-0 print:block" aria-hidden="true" />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={letterheadSettings.letterheadUrl} alt="" className="document-letterhead-print-background pointer-events-none absolute inset-0 hidden h-full w-full object-fill print:block" />
                  )
                )}
                <div className="document-letterhead-print-content relative z-10">
              <InvoicePreviewSection
                customer={selectedInvoiceCustomer}
                itinerary={selectedInvoiceItinerary}
                issueDate={invoiceIssueDate}
                dueDate={invoiceDueDate}
                currencyCode={invoiceCurrencyCode}
                items={invoiceItems}
                discount={invoiceDiscount}
                taxRate={invoiceTaxRate}
                amountPaid={amountPaid}
                notes={invoiceNotes}
                paymentTerms={paymentTerms}
                agencyName={agencyProfile?.name}
                agencyEmail={agencyProfile?.email ?? undefined}
                agencyPhone={agencyProfile?.phone ?? undefined}
                agencyAddress={agencyAddress}
                agencyLogoUrl={agencyProfile?.logoUrl ?? undefined}
                bankName={billingSettings?.bankName ?? undefined}
                bankBranch={billingSettings?.bankBranch ?? undefined}
                accountName={billingSettings?.accountName ?? undefined}
                accountNumber={billingSettings?.accountNumber ?? undefined}
                swiftCode={billingSettings?.swiftCode ?? undefined}
                paymentInstructions={
                  billingSettings?.paymentInstructions ?? undefined
                }
              />
                </div>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                disabled={!invoiceCustomerId && !invoiceQuotationId}
                className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm font-semibold text-foreground shadow-sm transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50 print:hidden"
              >
                <Printer size={16} />
                Print Invoice Preview
              </button>

              <div className="mt-3 rounded-xl border border-primary/20 bg-primary/5 p-4 print:hidden">
                <div className="flex items-start gap-2">
                  <Sparkles
                    size={15}
                    className="mt-0.5 shrink-0 text-primary"
                  />

                  <p className="text-sm leading-relaxed text-foreground/80">
                    Your invoice preview includes your agency profile and
                    configured payment details. Review everything before
                    saving the invoice.
                  </p>
                </div>
              </div>
            </aside>
          </div>

          {/* Invoice Actions */}
          <InvoiceFormActions
            isSaving={isSaving}
            onSaveDraft={() => handleSaveInvoice("DRAFT")}
            onSaveInvoice={() => handleSaveInvoice("ISSUE")}
            onCancel={resetInvoiceForm}
          />
        </>
      )}
      </main>
    </>
  );
}