
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  Send,
  XCircle,
} from "lucide-react";

import type { ItineraryStatistics } from "./itinerary-types";

interface ItineraryStatisticsProps {
  statistics: ItineraryStatistics;
  loading?: boolean;
}

export default function ItineraryStatisticsSection({
  statistics,
  loading = false,
}: ItineraryStatisticsProps) {
  const cards = [
    {
      label: "Total Itineraries",
      value: statistics.total,
      icon: CalendarDays,
      iconStyle: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
      accent: "group-hover:border-blue-500/30",
    },
    {
      label: "Draft",
      value: statistics.draft,
      icon: FileText,
      iconStyle: "bg-slate-500/10 text-slate-600 dark:text-slate-400",
      accent: "group-hover:border-slate-500/30",
    },
    {
      label: "Ready",
      value: statistics.ready,
      icon: CheckCircle2,
      iconStyle: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
      accent: "group-hover:border-emerald-500/30",
    },
    {
      label: "Sent",
      value: statistics.sent,
      icon: Send,
      iconStyle: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
      accent: "group-hover:border-violet-500/30",
    },
    {
      label: "Confirmed",
      value: statistics.confirmed,
      icon: Clock3,
      iconStyle: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400",
      accent: "group-hover:border-cyan-500/30",
    },
    {
      label: "Cancelled",
      value: statistics.cancelled,
      icon: XCircle,
      iconStyle: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
      accent: "group-hover:border-rose-500/30",
    },
  ];

  return (
    <section>
      {/* Section Heading */}
      <div className="mb-4">
        <h2 className="text-base font-semibold tracking-tight text-foreground">
          Overview
        </h2>

        <p className="mt-1 text-sm text-muted-foreground">
          A quick summary of your travel itineraries.
        </p>
      </div>

      {/* Statistics Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.label}
              className={`group rounded-xl border border-border bg-card p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${card.accent}`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-muted-foreground">
                    {card.label}
                  </p>

                  {loading ? (
                    <div className="mt-3 h-8 w-16 animate-pulse rounded-md bg-muted" />
                  ) : (
                    <p className="mt-2 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                      {card.value.toLocaleString()}
                    </p>
                  )}
                </div>

                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${card.iconStyle}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
