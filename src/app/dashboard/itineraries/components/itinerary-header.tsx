
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  Compass,
  Plus,
  Sparkles,
} from "lucide-react";

export default function ItineraryHeader() {
  return (
    <section className="relative isolate overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-7 lg:p-8">
      {/* Decorative background */}
      <div className="pointer-events-none absolute -right-16 -top-20 -z-10 h-56 w-56 rounded-full bg-blue-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 left-1/3 -z-10 h-48 w-48 rounded-full bg-indigo-500/10 blur-3xl" />

      <div className="relative">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex items-center gap-2 text-xs sm:text-sm"
        >
          <Link
            href="/dashboard"
            className="text-muted-foreground transition-colors hover:text-primary"
          >
            Dashboard
          </Link>

          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50" />

          <span
            aria-current="page"
            className="font-medium text-foreground"
          >
            Itineraries
          </span>
        </nav>

        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          {/* Heading */}
          <div className="max-w-2xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              TRAVEL PLANNING WORKSPACE
            </div>

            <div className="flex items-center gap-3 sm:gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 sm:h-14 sm:w-14">
                <Compass className="h-6 w-6 text-primary sm:h-7 sm:w-7" />
              </div>

              <div className="min-w-0">
                <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl lg:text-3xl">
                  Itinerary Management
                </h1>

                <p className="mt-1 text-xs font-medium text-muted-foreground sm:text-sm">
                  Plan and organize your travel experiences
                </p>
              </div>
            </div>

            <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground">
              Create, organize, and manage personalized travel itineraries.
              Plan every journey with daily activities, accommodation,
              transportation, and travel details in one place.
            </p>
          </div>

          {/* Create button */}
          <div className="flex shrink-0">
            <Link
              href="/dashboard/itineraries/new"
              className="group inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-md shadow-primary/15 transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 hover:shadow-lg hover:shadow-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:w-auto"
            >
              <Plus className="h-4 w-4" />
              Create Itinerary
              <ArrowRight className="ml-1 h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
