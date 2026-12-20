
"use client";

import { Plus, Trash2, Package, Calculator, ChevronDown } from "lucide-react";
import type { DocumentLineItem } from "./document-types";

interface InvoiceItemsSectionProps {
  items: DocumentLineItem[];
  currencyCode: string;
  onChange: (items: DocumentLineItem[]) => void;
}

const services = [
  "Tour Package",
  "Accommodation",
  "Transportation",
  "Airport Transfer",
  "Tour Guide",
  "Safari",
  "Sightseeing & Excursions",
  "Meals",
  "Entrance Tickets",
  "Other Services",
];

const inputClass =
  "w-full rounded-xl border border-input bg-background px-3.5 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15";

const labelClass =
  "mb-2 block text-xs font-medium text-foreground";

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

export default function InvoiceItemsSection({
  items,
  currencyCode,
  onChange,
}: InvoiceItemsSectionProps) {
  const updateItem = (
    id: string,
    field: "name" | "description" | "quantity" | "unitPrice" | "category",
    value: string | number
  ) => {
    onChange(
      items.map((item) => {
        if (item.id !== id) return item;

        const updatedItem = {
          ...item,
          [field]: value,
        };

        if (field === "quantity" || field === "unitPrice") {
          updatedItem.lineTotal =
            Number(updatedItem.quantity) * Number(updatedItem.unitPrice);
        }

        return updatedItem;
      })
    );
  };

  const addItem = () => {
    onChange([
      ...items,
      {
        id: crypto.randomUUID(),
        category: "OTHER",
        name: "",
        description: "",
        quantity: 1,
        unitPrice: 0,
        lineTotal: 0,
      },
    ]);
  };

  const removeItem = (id: string) => {
    if (items.length <= 1) return;
    onChange(items.filter((item) => item.id !== id));
  };

  const subtotal = items.reduce(
    (total, item) => total + item.lineTotal,
    0
  );

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      {/* Section Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
            <Package size={19} />
          </div>

          <div>
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              Invoice Items
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Add services, quantities and unit prices.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={addItem}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <Plus size={16} />
          Add Item
        </button>
      </div>

      {/* Invoice Item Cards */}
      <div className="space-y-4">
        {items.map((item, index) => (
          <div
            key={item.id}
            className="rounded-xl border border-border bg-muted/30 p-4 transition-colors hover:border-primary/20 sm:p-5"
          >
            {/* Item Header */}
            <div className="mb-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-card text-xs font-semibold text-muted-foreground">
                  {index + 1}
                </span>

                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Invoice Item
                </span>
              </div>

              <button
                type="button"
                onClick={() => removeItem(item.id)}
                disabled={items.length <= 1}
                title="Remove item"
                aria-label={`Remove item ${index + 1}`}
                className="rounded-lg border border-transparent p-2 text-muted-foreground transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-30 dark:hover:border-red-900/50 dark:hover:bg-red-950/30 dark:hover:text-red-400"
              >
                <Trash2 size={16} />
              </button>
            </div>

            <div className="space-y-4">
              {/* Service Category */}
              <div>
                <label className={labelClass}>
                  Select Service *
                </label>

                <div className="relative">
                  <select
                    value={item.category}
                    onChange={(event) => {
                      const selectedService = services.find(
                        (service) =>
                          service.toUpperCase().replace(/[^A-Z0-9]+/g, "_") ===
                          event.target.value
                      );

                      updateItem(item.id, "category", event.target.value);

                      if (selectedService) {
                        updateItem(item.id, "name", selectedService);
                      }
                    }}
                    className={`${inputClass} appearance-none pr-10`}
                  >
                    <option value="">Choose a service</option>

                    {services.map((service) => {
                      const value = service
                        .toUpperCase()
                        .replace(/[^A-Z0-9]+/g, "_");

                      return (
                        <option key={value} value={value}>
                          {service}
                        </option>
                      );
                    })}
                  </select>

                  <ChevronDown
                    size={16}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                  />
                </div>
              </div>

              {/* Item Name */}
              <div>
                <label className={labelClass}>
                  Item Name *
                </label>

                <input
                  type="text"
                  value={item.name}
                  onChange={(event) =>
                    updateItem(item.id, "name", event.target.value)
                  }
                  placeholder="Enter item name"
                  maxLength={200}
                  className={inputClass}
                  required
                />
              </div>

              {/* Description */}
              <div>
                <label className={labelClass}>
                  Description
                </label>

                <textarea
                  value={item.description}
                  onChange={(event) =>
                    updateItem(item.id, "description", event.target.value)
                  }
                  placeholder="Enter service details..."
                  rows={2}
                  className={`${inputClass} min-h-[80px] resize-y leading-6`}
                />
              </div>

              {/* Quantity and Unit Price */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>
                    Quantity *
                  </label>

                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={item.quantity}
                    onChange={(event) =>
                      updateItem(
                        item.id,
                        "quantity",
                        Math.max(0, Number(event.target.value))
                      )
                    }
                    className={`${inputClass} [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`}
                    required
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Unit Price ({currencyCode}) *
                  </label>

                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={item.unitPrice}
                    onChange={(event) =>
                      updateItem(
                        item.id,
                        "unitPrice",
                        Math.max(0, Number(event.target.value))
                      )
                    }
                    placeholder="Enter price"
                    className={`${inputClass} [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`}
                    required
                  />
                </div>
              </div>
            </div>

            {/* Line Total */}
            <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4">
              <span className="text-sm font-medium text-muted-foreground">
                Line Total
              </span>

              <span className="text-base font-bold tabular-nums text-foreground">
                {formatMoney(item.lineTotal, currencyCode)}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Subtotal */}
      <div className="mt-6 rounded-xl border border-primary/20 bg-primary/5 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Calculator size={18} />
            </div>

            <span className="text-sm font-semibold text-foreground">
              Invoice Subtotal
            </span>
          </div>

          <span className="text-xl font-bold tabular-nums tracking-tight text-primary">
            {formatMoney(subtotal, currencyCode)}
          </span>
        </div>
      </div>
    </section>
  );
}
