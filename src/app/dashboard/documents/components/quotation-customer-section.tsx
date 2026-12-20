
"use client";

import { CalendarDays, UserRound, MapPin } from "lucide-react";

import type {
  DocumentCustomer,
  DocumentItinerary,
} from "./document-types";

interface QuotationCustomerSectionProps {
  customers: DocumentCustomer[];
  itineraries: DocumentItinerary[];
  customerId: string;
  itineraryId: string;
  issueDate: string;
  validUntil: string;
  onCustomerChange: (value: string) => void;
  onItineraryChange: (value: string) => void;
  onIssueDateChange: (value: string) => void;
  onValidUntilChange: (value: string) => void;
}

const inputClass =
  "mt-2 w-full rounded-xl border border-input bg-background px-3.5 py-3 text-sm text-foreground shadow-sm outline-none transition-all placeholder:text-muted-foreground hover:border-primary/40 focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-50";

const labelClass =
  "text-sm font-medium text-foreground";

export default function QuotationCustomerSection({
  customers,
  itineraries,
  customerId,
  itineraryId,
  issueDate,
  validUntil,
  onCustomerChange,
  onItineraryChange,
  onIssueDateChange,
  onValidUntilChange,
}: QuotationCustomerSectionProps) {
  const selectedCustomer = customers.find(
    (customer) => customer.id === customerId
  );

  const filteredItineraries = itineraries.filter(
    (itinerary) => itinerary.customerId === customerId
  );

  const selectedItinerary = filteredItineraries.find(
    (itinerary) => itinerary.id === itineraryId
  );

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm transition-colors sm:p-6">
      {/* Section Header */}
      <div className="mb-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-primary">
            <UserRound size={19} />
          </div>

          <div>
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              Customer & Trip Details
            </h2>

            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Select the customer and travel itinerary for this quotation.
            </p>
          </div>
        </div>
      </div>

      {/* Form Fields */}
      <div className="grid grid-cols-1 gap-x-5 gap-y-5 md:grid-cols-2">
        <div className="min-w-0">
          <label className={labelClass}>
            Customer <span className="text-destructive">*</span>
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
            <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
              No active customers found. Add a customer before creating a quotation.
            </p>
          )}
        </div>

        <div className="min-w-0">
          <label className={labelClass}>
            Related Itinerary
          </label>

          <select
            value={itineraryId}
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
            <p className="mt-2 text-xs text-muted-foreground">
              No itineraries are available for this customer.
            </p>
          )}
        </div>

        <div className="min-w-0">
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

        <div className="min-w-0">
          <label className={labelClass}>
            <span className="inline-flex items-center gap-2">
              <CalendarDays size={15} className="text-muted-foreground" />
              Valid Until
            </span>
          </label>

          <input
            type="date"
            value={validUntil}
            min={issueDate || undefined}
            onChange={(event) => onValidUntilChange(event.target.value)}
            className={inputClass}
            required
          />
        </div>
      </div>

      {/* Selected Customer */}
      {selectedCustomer && (
        <div className="mt-6 rounded-xl border border-border bg-muted/50 p-4">
          <div className="mb-3 flex items-center gap-2">
            <UserRound size={14} className="text-primary" />

            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Selected Customer
            </p>
          </div>

          <p className="font-semibold text-foreground">
            {selectedCustomer.firstName} {selectedCustomer.lastName ?? ""}
          </p>

          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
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

      {/* Selected Itinerary */}
      {selectedItinerary && (
        <div className="mt-4 flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <MapPin size={17} />
          </div>

          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              {selectedItinerary.title}
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              {selectedItinerary.destination || "Destination not specified"}
            </p>

            <p className="mt-2 text-xs text-muted-foreground">
              {new Date(selectedItinerary.startDate).toLocaleDateString()} –{" "}
              {new Date(selectedItinerary.endDate).toLocaleDateString()}
              {" · "}
              {selectedItinerary.adults} Adults
              {selectedItinerary.children > 0 &&
                ` · ${selectedItinerary.children} Children`}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
