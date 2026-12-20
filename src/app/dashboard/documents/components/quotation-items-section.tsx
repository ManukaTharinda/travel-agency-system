
"use client";

import {
  Plus,
  Trash2,
  Package,
  Calculator,
  ChevronDown,
  Coins,
} from "lucide-react";

import type { DocumentLineItem } from "./document-types";

interface QuotationItemsSectionProps {
  items: DocumentLineItem[];
  currencyCode: string;
  onCurrencyChange: (value: string) => void;
  onChange: (items: DocumentLineItem[]) => void;
}

const currencies = [
  { value: "LKR", label: "LKR - Sri Lankan Rupee" },
  { value: "USD", label: "USD - US Dollar" },
  { value: "EUR", label: "EUR - Euro" },
  { value: "GBP", label: "GBP - British Pound" },
  { value: "AUD", label: "AUD - Australian Dollar" },
  { value: "CAD", label: "CAD - Canadian Dollar" },
  { value: "NZD", label: "NZD - New Zealand Dollar" },
  { value: "INR", label: "INR - Indian Rupee" },
  { value: "AED", label: "AED - UAE Dirham" },
  { value: "SAR", label: "SAR - Saudi Riyal" },
  { value: "QAR", label: "QAR - Qatari Riyal" },
  { value: "KWD", label: "KWD - Kuwaiti Dinar" },
  { value: "SGD", label: "SGD - Singapore Dollar" },
  { value: "MYR", label: "MYR - Malaysian Ringgit" },
  { value: "THB", label: "THB - Thai Baht" },
  { value: "JPY", label: "JPY - Japanese Yen" },
  { value: "CNY", label: "CNY - Chinese Yuan" },
  { value: "CHF", label: "CHF - Swiss Franc" },
  { value: "ZAR", label: "ZAR - South African Rand" },
];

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
  "w-full rounded-xl border border-input bg-background px-3.5 py-3 text-sm text-foreground shadow-sm outline-none transition-all placeholder:text-muted-foreground hover:border-primary/40 focus:border-primary focus:ring-2 focus:ring-primary/15";

const labelClass =
  "mb-1.5 block text-xs font-medium text-foreground";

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

export default function QuotationItemsSection({
  items,
  currencyCode,
  onCurrencyChange,
  onChange,
}: QuotationItemsSectionProps) {
  const updateItem = (
    id: string,
    field: "name" | "description" | "unitPrice" | "category",
    value: string | number
  ) => {
    onChange(
      items.map((item) => {
        if (item.id !== id) return item;

        const updatedItem = {
          ...item,
          [field]: value,
        };

        if (field === "unitPrice") {
          updatedItem.lineTotal = Number(value);
          updatedItem.quantity = 1;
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
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm transition-colors sm:p-6">
      {/* Section Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-primary">
            <Package size={19} />
          </div>

          <div>
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              Quotation Items
            </h2>

            <p className="mt-1 text-xs text-muted-foreground">
              Select services and enter their prices.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Currency Selector */}
          <div className="flex h-10 items-center gap-2 rounded-xl border border-border bg-background px-3 shadow-sm">
            <Coins size={16} className="shrink-0 text-primary" />

            <select
              value={currencyCode}
              onChange={(event) =>
                onCurrencyChange(event.target.value)
              }
              aria-label="Select quotation currency"
              className="max-w-[155px] bg-transparent py-1 text-xs font-semibold text-foreground outline-none"
            >
              {currencies.map((currency) => (
                <option
                  key={currency.value}
                  value={currency.value}
                  className="bg-popover text-popover-foreground"
                >
                  {currency.value}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={addItem}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 hover:shadow-md"
          >
            <Plus size={16} />
            Add Item
          </button>
        </div>
      </div>

      {/* Quotation Items */}
      <div className="space-y-4">
        {items.map((item, index) => (
          <div
            key={item.id}
            className="rounded-xl border border-border bg-muted/30 p-4 transition-colors hover:border-primary/25 sm:p-5"
          >
            {/* Item Header */}
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">
                  {index + 1}
                </span>

                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Item {index + 1}
                </span>
              </div>

              <button
                type="button"
                onClick={() => removeItem(item.id)}
                disabled={items.length <= 1}
                title="Remove item"
                aria-label={`Remove item ${index + 1}`}
                className="rounded-lg border border-transparent p-2 text-muted-foreground transition-colors hover:border-destructive/20 hover:bg-destructive/10 hover:text-destructive disabled:cursor-not-allowed disabled:opacity-30"
              >
                <Trash2 size={16} />
              </button>
            </div>

            <div className="space-y-4">
              {/* Service */}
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
                        <option
                          key={value}
                          value={value}
                          className="bg-popover text-popover-foreground"
                        >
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
                  className={`${inputClass} resize-y`}
                />
              </div>

              {/* Price */}
              <div className="max-w-xs">
                <label className={labelClass}>
                  Price ({currencyCode}) *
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
                      Number(event.target.value)
                    )
                  }
                  placeholder="Enter price"
                  className={`${inputClass} [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`}
                />
              </div>
            </div>

            {/* Item Total */}
            <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4">
              <span className="text-xs font-medium text-muted-foreground">
                Item Total
              </span>

              <span className="text-base font-semibold tabular-nums text-foreground">
                {formatMoney(item.lineTotal, currencyCode)}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Subtotal */}
      <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Calculator size={17} className="text-primary" />
          Subtotal
        </div>

        <span className="text-lg font-bold tabular-nums text-foreground">
          {formatMoney(subtotal, currencyCode)}
        </span>
      </div>
    </section>
  );
}
