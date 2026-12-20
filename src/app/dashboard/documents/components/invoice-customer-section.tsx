
"use client";

import {
  CalendarDays,
  UserRound,
  MapPin,
  FileText,
} from "lucide-react";

import type {
  DocumentCustomer,
  DocumentItinerary,
  QuotationRecord,
} from "./document-types";

interface InvoiceCustomerSectionProps {
  customers: DocumentCustomer[];
  itineraries: DocumentItinerary[];
  quotations: QuotationRecord[];

  customerId: string;
  quotationId: string | null;
  itineraryId: string | null;
  issueDate: string;
  dueDate: string;

  onCustomerChange: (value: string) => void;
  onQuotationChange: (value: string) => void;
  onItineraryChange: (value: string) => void;
  onIssueDateChange: (value: string) => void;
  onDueDateChange: (value: string) => void;
}

const inputClass =
  "mt-2 w-full rounded-xl border border-input bg-background px-3.5 py-3 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-50";

const labelClass =
  "text-sm font-medium text-foreground";

export default function InvoiceCustomerSection({
  customers,
  itineraries,
  quotations,
  customerId,
  quotationId,
  itineraryId,
  issueDate,
  dueDate,
  onCustomerChange,
  onQuotationChange,
  onItineraryChange,
  onIssueDateChange,
  onDueDateChange,
}: InvoiceCustomerSectionProps) {
  const selectedCustomer = customers.find(
    (customer) => customer.id === customerId
  );

  const selectedQuotation = quotations.find(
    (quotation) => quotation.id === quotationId
  );

  const filteredItineraries = itineraries.filter(
    (itinerary) => itinerary.customerId === customerId
  );

  const selectedItinerary = filteredItineraries.find(
    (itinerary) => itinerary.id === itineraryId
  );

  const confirmedQuotations = quotations.filter(
    (quotation) => quotation.status === "CONFIRMED"
  );

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      {/* Section Header */}
      <div className="mb-6 flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
          <UserRound size={19} />
        </div>

        <div className="min-w-0">
          <h2 className="text-base font-semibold tracking-tight text-foreground">
            Customer & Invoice Details
          </h2>

          <p className="mt-1 text-sm leading-5 text-muted-foreground">
            Select a customer, optionally convert a confirmed quotation,
            and set invoice dates.
          </p>
        </div>
      </div>

      {/* Invoice Form Fields */}
      <div className="grid grid-cols-1 gap-x-5 gap-y-6 md:grid-cols-2">
        <div>
          <label className={labelClass}>
            Customer <span className="text-red-500">*</span>
          </label>

          <select
            value={customerId}
            onChange={(event) => onCustomerChange(event.target.value)}
            className={inputClass}
            required
          >
            <option value="">Select a customer</option>

            {customers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.firstName} {customer.lastName ?? ""}
                {customer.email ? ` — ${customer.email}` : ""}
              </option>
            ))}
          </select>

          {customers.length === 0 && (
            <p className="mt-2 text-xs leading-5 text-amber-600 dark:text-amber-400">
              No active customers found. Add a customer before creating an invoice.
            </p>
          )}
        </div>

        <div>
          <label className={labelClass}>
            <span className="inline-flex items-center gap-2">
              <FileText size={15} className="text-muted-foreground" />
              Convert Confirmed Quotation
            </span>
          </label>

          <select
            value={quotationId ?? ""}
            onChange={(event) => onQuotationChange(event.target.value)}
            className={inputClass}
          >
            <option value="">Create a new invoice</option>

            {confirmedQuotations.map((quotation) => (
              <option key={quotation.id} value={quotation.id}>
                {quotation.quotationNumber} — {quotation.customerName}
              </option>
            ))}
          </select>

          {confirmedQuotations.length === 0 && (
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              No confirmed quotations available for conversion.
            </p>
          )}
        </div>

        <div>
          <label className={labelClass}>
            Related Itinerary
          </label>

          <select
            value={itineraryId ?? ""}
            onChange={(event) => onItineraryChange(event.target.value)}
            className={inputClass}
            disabled={!customerId || filteredItineraries.length === 0}
          >
            <option value="">No itinerary selected</option>

            {filteredItineraries.map((itinerary) => (
              <option key={itinerary.id} value={itinerary.id}>
                {itinerary.title}
                {itinerary.referenceCode
                  ? ` (${itinerary.referenceCode})`
                  : ""}
              </option>
            ))}
          </select>

          {customerId && filteredItineraries.length === 0 && (
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              No itineraries are available for this customer.
            </p>
          )}
        </div>

        <div>
          <label className={labelClass}>
            <span className="inline-flex items-center gap-2">
              <CalendarDays size={15} className="text-muted-foreground" />
              Issue Date
            </span>
          </label>

          <input
            type="date"
            value={issueDate}
            onChange={(event) => onIssueDateChange(event.target.value)}
            className={inputClass}
            required
          />
        </div>

        <div>
          <label className={labelClass}>
            <span className="inline-flex items-center gap-2">
              <CalendarDays size={15} className="text-muted-foreground" />
              Payment Due Date
            </span>
          </label>

          <input
            type="date"
            value={dueDate}
            min={issueDate || undefined}
            onChange={(event) => onDueDateChange(event.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      {/* Selected Customer */}
      {selectedCustomer && (
        <div className="mt-6 rounded-xl border border-border bg-muted/40 p-4">
          <div className="mb-3 flex items-center gap-2">
            <UserRound size={15} className="text-muted-foreground" />

            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Selected Customer
            </p>
          </div>

          <p className="font-semibold text-foreground">
            {selectedCustomer.firstName} {selectedCustomer.lastName ?? ""}
          </p>

          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
            {selectedCustomer.email && (
              <span>{selectedCustomer.email}</span>
            )}

            {selectedCustomer.phone && (
              <span>{selectedCustomer.phone}</span>
            )}

            {selectedCustomer.nationality && (
              <span>{selectedCustomer.nationality}</span>
            )}
          </div>
        </div>
      )}

      {/* Selected Quotation */}
      {selectedQuotation && (
        <div className="mt-4 rounded-xl border border-primary/20 bg-primary/5 p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <FileText size={18} />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">
                {selectedQuotation.quotationNumber}
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                Confirmed quotation · {selectedQuotation.customerName}
              </p>

              <p className="mt-2 text-base font-bold text-primary">
                {selectedQuotation.currencyCode}{" "}
                {selectedQuotation.totalAmount.toLocaleString()}
              </p>

              <p className="mt-2 text-xs leading-5 text-muted-foreground">
                Selecting this quotation should load its approved items and pricing into the invoice.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Selected Itinerary */}
      {selectedItinerary && (
        <div className="mt-4 rounded-xl border border-primary/20 bg-primary/5 p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <MapPin size={18} />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">
                {selectedItinerary.title}
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                {selectedItinerary.destination || "Destination not specified"}
              </p>

              <p className="mt-2 text-xs leading-5 text-muted-foreground">
                {new Date(selectedItinerary.startDate).toLocaleDateString()} –{" "}
                {new Date(selectedItinerary.endDate).toLocaleDateString()}
                {" · "}
                {selectedItinerary.adults} Adults
                {selectedItinerary.children > 0 &&
                  ` · ${selectedItinerary.children} Children`}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
