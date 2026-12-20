
import Link from "next/link";
import {
  Compass,
  Plus,
  Search,
  Sparkles,
  ArrowRight,
} from "lucide-react";

interface ItineraryEmptyStateProps {
  hasFilters?: boolean;
  onClearFilters?: () => void;
}

export default function ItineraryEmptyState({
  hasFilters = false,
  onClearFilters,
}: ItineraryEmptyStateProps) {
  return (
    <div className="relative flex min-h-[360px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-border bg-card px-6 py-14 text-center shadow-sm">
      {/* Decorative background */}
      <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-primary/[0.04] blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -left-20 h-56 w-56 rounded-full bg-primary/[0.04] blur-3xl" />

      {/* Icon */}
      <div className="relative mb-7">
        <div className="flex h-20 w-20 items-center justify-center rounded-3xl border border-primary/15 bg-primary/10">
          {hasFilters ? (
            <Search className="h-9 w-9 text-primary" strokeWidth={1.7} />
          ) : (
            <Compass className="h-9 w-9 text-primary" strokeWidth={1.7} />
          )}
        </div>

        <div className="absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-background shadow-sm">
          <Sparkles className="h-4 w-4 text-primary" />
        </div>
      </div>

      {/* Content */}
      <div className="relative z-10 max-w-lg">
        <h3 className="text-xl font-semibold tracking-tight text-foreground">
          {hasFilters
            ? "No matching itineraries"
            : "Your travel planning starts here"}
        </h3>

        <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-muted-foreground">
          {hasFilters
            ? "We couldn't find any itineraries matching your search or selected filters. Try adjusting your search criteria or clearing the filters."
            : "You haven't created any itineraries yet. Start planning your first journey by creating a personalized travel itinerary."}
        </p>
      </div>

      {/* Actions */}
      <div className="relative z-10 mt-7 flex flex-wrap items-center justify-center gap-3">
        {hasFilters ? (
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-background px-5 text-sm font-medium text-foreground transition-all hover:border-primary/40 hover:bg-accent"
          >
            <Search className="h-4 w-4" />
            Clear filters
          </button>
        ) : (
          <Link
            href="/dashboard/itineraries/new"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 hover:shadow-md"
          >
            <Plus className="h-4 w-4" />
            Create your first itinerary
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>
    </div>
  );
}
