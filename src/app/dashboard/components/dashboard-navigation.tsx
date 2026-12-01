
"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Map,
  FileText,
  Users,
  Settings,
  Menu,
  X,
  Plane,
  ChevronRight,
  Building2,
  ChevronDown,
  Loader2,
} from "lucide-react";

const navigation = [
  { title: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { title: "Itineraries", href: "/dashboard/itineraries", icon: Map },
  { title: "Documents", href: "/dashboard/documents", icon: FileText },
  { title: "Customers", href: "/dashboard/customers", icon: Users },
  { title: "Settings", href: "/dashboard/settings", icon: Settings },
];

interface Agency {
  id: string;
  name: string;
  slug: string;
  currencyCode: string;
  role: "OWNER" | "ADMIN" | "STAFF";
}

interface AgencySelectionResponse {
  agencies: Agency[];
  activeAgencyId: string | null;
  activeAgency: {
    id: string;
    name: string;
    role: "OWNER" | "ADMIN" | "STAFF";
  } | null;
}

function AgencySwitcher({
  agencies,
  activeAgencyId,
  loading,
  error,
  onChange,
}: {
  agencies: Agency[];
  activeAgencyId: string | null;
  loading: boolean;
  error: string;
  onChange: (agencyId: string) => void;
}) {
  const activeAgency = agencies.find(
    (agency) => agency.id === activeAgencyId
  );

  return (
    <div className="rounded-xl border border-[#1E293B] bg-[#080D19] p-3">
      <div className="mb-2 flex items-center gap-2">
        <Building2 className="h-4 w-4 text-blue-400" />

        <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">
          Active Agency
        </p>
      </div>

      <div className="relative">
        <select
          value={activeAgencyId ?? ""}
          onChange={(event) => onChange(event.target.value)}
          disabled={loading || agencies.length === 0}
          aria-label="Select active agency"
          className="w-full appearance-none rounded-lg border border-[#1E293B] bg-[#10192D] py-2.5 pl-3 pr-9 text-sm font-medium text-white outline-none transition hover:border-blue-500/50 focus:border-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <option value="" disabled>
            {loading
              ? "Loading agencies..."
              : agencies.length === 0
                ? "No agencies available"
                : "Select an agency"}
          </option>

          {agencies.map((agency) => (
            <option
              key={agency.id}
              value={agency.id}
              className="bg-[#10192D] text-white"
            >
              {agency.name}
            </option>
          ))}
        </select>

        {loading ? (
          <Loader2 className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-slate-400" />
        ) : (
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        )}
      </div>

      {activeAgency && (
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="text-[11px] text-slate-500">
            {activeAgency.currencyCode}
          </span>

          <span className="rounded-full border border-blue-500/20 bg-blue-500/10 px-2 py-0.5 text-[10px] font-semibold text-blue-400">
            {activeAgency.role}
          </span>
        </div>
      )}

      {error && (
        <p className="mt-2 text-xs text-red-400" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function DashboardNavigationContent() {
  const pathname = usePathname();
  const router = useRouter();

  const [mobileOpen, setMobileOpen] = useState(false);

  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [activeAgencyId, setActiveAgencyId] = useState<string | null>(
    null
  );

  const [agencyLoading, setAgencyLoading] = useState(true);
  const [agencyError, setAgencyError] = useState("");
  const [switchingAgency, setSwitchingAgency] = useState(false);

  // Load available agencies and the active selection.
  useEffect(() => {
    let cancelled = false;

    async function loadAgencies() {
      try {
        setAgencyLoading(true);
        setAgencyError("");

        const response = await fetch("/api/agency/selection", {
          method: "GET",
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.error || "Unable to load agencies."
          );
        }

        if (cancelled) return;

        const result = data as AgencySelectionResponse;

        setAgencies(result.agencies ?? []);
        setActiveAgencyId(result.activeAgencyId ?? null);
      } catch (error) {
        if (cancelled) return;

        setAgencyError(
          error instanceof Error
            ? error.message
            : "Unable to load agencies."
        );
      } finally {
        if (!cancelled) {
          setAgencyLoading(false);
        }
      }
    }

    loadAgencies();

    return () => {
      cancelled = true;
    };
  }, []);

  // Change the active agency.
  async function handleAgencyChange(agencyId: string) {
    if (
      !agencyId ||
      agencyId === activeAgencyId ||
      switchingAgency
    ) {
      return;
    }

    try {
      setSwitchingAgency(true);
      setAgencyError("");

      const response = await fetch("/api/agency/selection", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ agencyId }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to switch agency."
        );
      }

setActiveAgencyId(data.activeAgencyId);

// Notify client-side pages to reload their agency-specific data.
window.dispatchEvent(new Event("agency-changed"));

// Refresh server-rendered dashboard data.
router.refresh();
    } catch (error) {
      setAgencyError(
        error instanceof Error
          ? error.message
          : "Unable to switch agency."
      );
    } finally {
      setSwitchingAgency(false);
    }
  }

  const isActive = (href: string) =>
    href === "/dashboard"
      ? pathname === href
      : pathname === href || pathname.startsWith(`${href}/`);

  const NavigationLinks = () => (
    <nav className="space-y-1">
      {navigation.map((item) => {
        const Icon = item.icon;
        const active = isActive(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMobileOpen(false)}
            className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-sm font-medium transition ${
              active
                ? "border-blue-500/20 bg-blue-500/10 text-blue-400"
                : "border-transparent text-slate-400 hover:bg-[#10192D] hover:text-white"
            }`}
          >
            <span className="flex items-center gap-3">
              <Icon className="h-[18px] w-[18px]" />
              {item.title}
            </span>

            {active && <ChevronRight className="h-4 w-4" />}
          </Link>
        );
      })}
    </nav>
  );

  const AgencySelection = () => (
    <AgencySwitcher
      agencies={agencies}
      activeAgencyId={activeAgencyId}
      loading={agencyLoading || switchingAgency}
      error={agencyError}
      onChange={handleAgencyChange}
    />
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        aria-label="Open navigation"
        className="fixed left-4 top-3 z-40 flex h-9 w-9 items-center justify-center rounded-lg border border-[#1E293B] bg-[#10192D] text-slate-300 md:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#1E293B] bg-[#050914] md:flex">
        <div className="flex h-20 items-center gap-3 border-b border-[#1E293B] px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1760F5] text-white">
            <Plane className="h-5 w-5" />
          </div>

          <div>
            <h1 className="text-sm font-bold text-white">
              Travel Agency
            </h1>

            <p className="mt-0.5 text-xs text-slate-500">
              Management System
            </p>
          </div>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-4 py-6">
          <AgencySelection />

          <div>
            <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
              Workspace
            </p>

            <NavigationLinks />
          </div>
        </div>

        <div className="border-t border-[#1E293B] p-4">
          <div className="rounded-lg border border-[#1E293B] bg-[#080D19] p-3">
            <p className="text-xs font-medium text-slate-300">
              Travel Management
            </p>

            <p className="mt-1 text-[11px] text-slate-500">
              Version 1.0
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Close navigation overlay"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-black/70"
          />

          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-[#1E293B] bg-[#050914]">
            <div className="flex h-20 items-center justify-between border-b border-[#1E293B] px-5">
              <div className="flex items-center gap-3">
                <Plane className="h-5 w-5 text-blue-400" />

                <span className="text-sm font-bold text-white">
                  Travel Agency
                </span>
              </div>

              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className="rounded-lg p-2 text-slate-400 hover:bg-[#10192D]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto px-4 py-6">
              <AgencySelection />

              <NavigationLinks />
            </div>
          </aside>
        </div>
      )}
    </>
  );
}

export default function DashboardNavigation() {
  return (
    <Suspense
      fallback={
        <aside className="hidden w-64 shrink-0 border-r border-[#1E293B] bg-[#050914] md:block" />
      }
    >
      <DashboardNavigationContent />
    </Suspense>
  );
}
