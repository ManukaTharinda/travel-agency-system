
"use client";

import { Search, SlidersHorizontal, X } from "lucide-react";

import {
  ITINERARY_STATUS_OPTIONS,
  type ItineraryFilters,
} from "./itinerary-types";

interface ItineraryFiltersProps {
  filters: ItineraryFilters;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onClearFilters: () => void;
}

export default function ItineraryFiltersSection({
  filters,
  onSearchChange,
  onStatusChange,
  onClearFilters,
}: ItineraryFiltersProps) {
  const hasActiveFilters =
    filters.search.trim().length > 0 ||
    filters.status !== "ALL";

  return (
    <section className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
      {/* Filter Header */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-primary">
            <SlidersHorizontal className="h-4 w-4" />
          </div>

          <div>
            <h2 className="text-sm font-semibold tracking-tight text-foreground">
              Find Itineraries
            </h2>

            <p className="mt-0.5 text-xs text-muted-foreground">
              Search and filter your travel plans
            </p>
          </div>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex h-9 items-center justify-center gap-1.5 self-start rounded-lg border border-border bg-secondary px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/30 hover:bg-accent hover:text-primary sm:self-auto"
          >
            <X className="h-3.5 w-3.5" />
            Clear filters
          </button>
        )}
      </div>

      {/* Search and Status Filters */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_240px]">
        {/* Search */}
        <div className="relative">
          <label
            htmlFor="itinerary-search"
            className="mb-2 block text-xs font-medium text-muted-foreground"
          >
            Search itineraries
          </label>

          <Search className="pointer-events-none absolute left-3.5 top-[calc(50%+8px)] h-4 w-4 -translate-y-1/2 text-muted-foreground" />

          <input
            id="itinerary-search"
            type="search"
            value={filters.search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search by itinerary, customer or destination..."
            className="h-11 w-full rounded-xl border border-input bg-background pl-10 pr-4 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground/70 focus:border-primary focus:ring-2 focus:ring-primary/10"
          />
        </div>

        {/* Status Filter */}
        <div>
          <label
            htmlFor="itinerary-status-filter"
            className="mb-2 block text-xs font-medium text-muted-foreground"
          >
            Filter by status
          </label>

          <select
            id="itinerary-status-filter"
            value={filters.status}
            onChange={(event) => onStatusChange(event.target.value)}
            className="h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/10"
            aria-label="Filter itineraries by status"
          >
            {ITINERARY_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </section>
  );
}
