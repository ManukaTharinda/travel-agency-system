
"use client";

import { Suspense, use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type CustomerStatus = "ACTIVE" | "INACTIVE" | "ARCHIVED";

type Customer = {
  id: string;
  firstName: string;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  nationality: string | null;
  notes: string | null;
  status: CustomerStatus;
  createdAt: string;
  updatedAt: string;
  itineraries: {
    id: string;
    referenceCode: string | null;
    title: string;
    destination: string | null;
    startDate: string;
    endDate: string;
    status: string;
  }[];
  invoices: {
    id: string;
    invoiceNumber: string;
    status: string;
    issueDate: string;
    dueDate: string | null;
    currencyCode: string;
    totalAmount: number | string;
    amountPaid: number | string;
    balanceDue: number | string;
  }[];
  quotations: {
    id: string;
    quotationNumber: string;
    status: string;
    issueDate: string;
    validUntil: string | null;
    currencyCode: string;
    totalAmount: number | string;
  }[];
};

type PageProps = {
  params: Promise<{ id: string }>;
};

type Tab = "overview" | "itineraries" | "invoices" | "quotations";

const formatDate = (value: string | null) => {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatMoney = (
  value: number | string,
  currency: string
) => {
  const amount = Number(value);

  return `${currency} ${Number.isFinite(amount)
    ? amount.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    : "0.00"}`;
};

const statusStyles: Record<string, string> = {
  ACTIVE: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  INACTIVE: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  ARCHIVED: "bg-slate-500/10 text-muted-foreground border-slate-500/20",
  DRAFT: "bg-slate-500/10 text-muted-foreground border-slate-500/20",
  SENT: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  CONFIRMED: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  REJECTED: "bg-red-500/10 text-red-400 border-red-500/20",
  CANCELLED: "bg-slate-500/10 text-muted-foreground border-slate-500/20",
  PAID: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  PARTIALLY_PAID: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  OVERDUE: "bg-red-500/10 text-red-400 border-red-500/20",
  ISSUED: "bg-blue-500/10 text-blue-400 border-blue-500/20",
};

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${
        statusStyles[status] ??
        "bg-slate-500/10 text-muted-foreground border-slate-500/20"
      }`}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}

function InfoItem({
  label,
  value,
}: {
  label: string;
  value: string | null | undefined;
}) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm text-foreground break-words">
        {value || "Not provided"}
      </p>
    </div>
  );
}

function CustomerDetailsContent({ params }: PageProps) {
  const { id } = use(params);
  const router = useRouter();

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("overview");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [isEditing, setIsEditing] = useState(false);
  const [showArchiveConfirm, setShowArchiveConfirm] = useState(false);

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    nationality: "",
    notes: "",
  });

  const canManage =
    currentUserRole === "OWNER" || currentUserRole === "ADMIN";

  const fullName = customer
    ? `${customer.firstName} ${customer.lastName ?? ""}`.trim()
    : "";

  const loadCustomer = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`/api/customers/${id}`, {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load customer.");
      }

      const record = data.customer as Customer;

      setCustomer(record);
      setCurrentUserRole(data.currentUserRole ?? null);

      setForm({
        firstName: record.firstName ?? "",
        lastName: record.lastName ?? "",
        email: record.email ?? "",
        phone: record.phone ?? "",
        nationality: record.nationality ?? "",
        notes: record.notes ?? "",
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadCustomer();
  }, [loadCustomer]);

  const updateForm = (
    field: keyof typeof form,
    value: string
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleSave = async () => {
    if (!canManage || !customer) return;

    if (!form.firstName.trim()) {
      setError("First name is required.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await fetch(`/api/customers/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim() || null,
          email: form.email.trim() || null,
          phone: form.phone.trim() || null,
          nationality: form.nationality.trim() || null,
          notes: form.notes.trim() || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to update customer.");
      }

      setIsEditing(false);
      setSuccess("Customer information updated successfully.");
      await loadCustomer();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save changes."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async () => {
    if (!canManage) return;

    try {
      setSaving(true);
      setError("");

      const response = await fetch(`/api/customers/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to archive customer.");
      }

      setShowArchiveConfirm(false);
      setSuccess("Customer archived successfully.");
      await loadCustomer();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to archive customer."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRestore = async () => {
    if (!canManage) return;

    try {
      setSaving(true);
      setError("");

      const response = await fetch(`/api/customers/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: "ACTIVE",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to restore customer.");
      }

      setSuccess("Customer restored successfully.");
      await loadCustomer();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to restore customer."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
          Loading customer...
        </div>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="app-page-container">
        <div className="app-card p-8 text-center">
          <h2 className="text-lg font-semibold text-foreground">
            Customer not found
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {error || "This customer may not exist or may not be accessible."}
          </p>
          <Link
            href="/dashboard/customers"
            className="app-button-primary inline-flex mt-5"
          >
            Back to Customers
          </Link>
        </div>
      </div>
    );
  }

  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: "overview", label: "Overview", count: 0 },
    {
      id: "itineraries",
      label: "Itineraries",
      count: customer.itineraries?.length ?? 0,
    },
    {
      id: "invoices",
      label: "Invoices",
      count: customer.invoices?.length ?? 0,
    },
    {
      id: "quotations",
      label: "Quotations",
      count: customer.quotations?.length ?? 0,
    },
  ];

  return (
    <div className="app-page-container space-y-7">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/dashboard/customers"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            ← Back to Customers
          </Link>

          <h1 className="mt-3 text-2xl font-bold text-foreground">
            Customer Details
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            View customer information and associated documents.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {customer.status === "ARCHIVED" ? (
            canManage && (
              <button
                onClick={handleRestore}
                disabled={saving}
                className="app-button-primary"
              >
                {saving ? "Restoring..." : "Restore Customer"}
              </button>
            )
          ) : (
            <>
              {canManage && !isEditing && (
                <>
                  <button
                    onClick={() => {
                      setError("");
                      setSuccess("");
                      setIsEditing(true);
                    }}
                    className="app-button-primary"
                  >
                    Edit Customer
                  </button>

                  <button
                    onClick={() => setShowArchiveConfirm(true)}
                    className="app-button-secondary text-red-400"
                  >
                    Archive
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">
          {success}
        </div>
      )}

      {customer.status === "ARCHIVED" && (
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-300">
          This customer is archived.
          {!canManage && " Contact an agency administrator if this customer needs to be restored."}
        </div>
      )}

      {/* Customer Summary */}
      <div className="app-card p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-2xl font-bold text-primary">
            {customer.firstName?.charAt(0).toUpperCase()}
            {customer.lastName?.charAt(0).toUpperCase() ?? ""}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-xl font-semibold text-foreground">
                {fullName}
              </h2>
              <StatusBadge status={customer.status} />
            </div>

            <p className="mt-1 text-sm text-muted-foreground">
              {customer.email || "No email address"}
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              Customer since {formatDate(customer.createdAt)}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 sm:min-w-[300px]">
            <div>
              <p className="text-xl font-semibold text-foreground">
                {customer.itineraries?.length ?? 0}
              </p>
              <p className="text-xs text-muted-foreground">Trips</p>
            </div>
            <div>
              <p className="text-xl font-semibold text-foreground">
                {customer.quotations?.length ?? 0}
              </p>
              <p className="text-xs text-muted-foreground">Quotations</p>
            </div>
            <div>
              <p className="text-xl font-semibold text-foreground">
                {customer.invoices?.length ?? 0}
              </p>
              <p className="text-xs text-muted-foreground">Invoices</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto border-b border-border">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`shrink-0 border-b-2 px-4 py-3 text-sm font-medium transition ${
              activeTab === tab.id
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab.label}
            {tab.id !== "overview" && (
              <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-xs">
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Overview */}
      {activeTab === "overview" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="app-card p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="font-semibold text-foreground">
                Personal Information
              </h3>
              {canManage && !isEditing && customer.status !== "ARCHIVED" && (
                <button
                  onClick={() => setIsEditing(true)}
                  className="text-sm text-primary hover:text-primary/80"
                >
                  Edit
                </button>
              )}
            </div>

            {isEditing ? (
              <div className="space-y-4">
                {(
                  [
                    ["firstName", "First Name", true],
                    ["lastName", "Last Name", false],
                    ["email", "Email Address", false],
                    ["phone", "Phone Number", false],
                    ["nationality", "Nationality", false],
                  ] as const
                ).map(([field, label, required]) => (
                  <div key={field}>
                    <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                      {label}{required ? " *" : ""}
                    </label>
                    <input
                      type="text"
                      value={form[field]}
                      onChange={(e) => updateForm(field, e.target.value)}
                      className="app-input w-full"
                    />
                  </div>
                ))}

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                    Notes
                  </label>
                  <textarea
                    value={form.notes}
                    onChange={(e) => updateForm("notes", e.target.value)}
                    rows={4}
                    className="app-input w-full resize-y"
                  />
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="app-button-primary"
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </button>

                  <button
                    onClick={() => {
                      setIsEditing(false);
                      setError("");
                      setForm({
                        firstName: customer.firstName ?? "",
                        lastName: customer.lastName ?? "",
                        email: customer.email ?? "",
                        phone: customer.phone ?? "",
                        nationality: customer.nationality ?? "",
                        notes: customer.notes ?? "",
                      });
                    }}
                    className="app-button-secondary"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2">
                <InfoItem label="First Name" value={customer.firstName} />
                <InfoItem label="Last Name" value={customer.lastName} />
                <InfoItem label="Email Address" value={customer.email} />
                <InfoItem label="Phone Number" value={customer.phone} />
                <InfoItem label="Nationality" value={customer.nationality} />
                <InfoItem
                  label="Customer Status"
                  value={customer.status}
                />
                <div className="sm:col-span-2">
                  <InfoItem label="Notes" value={customer.notes} />
                </div>
              </div>
            )}
          </div>

          <div className="app-card p-5 sm:p-6">
            <h3 className="mb-5 font-semibold text-foreground">
              Customer Activity
            </h3>

            <div className="space-y-4">
              {[
                {
                  label: "Customer Created",
                  date: customer.createdAt,
                },
                {
                  label: "Last Updated",
                  date: customer.updatedAt,
                },
              ].map((activity) => (
                <div
                  key={activity.label}
                  className="flex items-center justify-between gap-4 border-b border-border pb-4 last:border-0"
                >
                  <span className="text-sm text-muted-foreground">
                    {activity.label}
                  </span>
                  <span className="text-sm text-foreground">
                    {formatDate(activity.date)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-5 rounded-xl border border-border bg-muted/30 p-4">
              <p className="text-xs text-muted-foreground">Customer ID</p>
              <p className="mt-1 break-all font-mono text-xs text-foreground">
                {customer.id}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Itineraries */}
      {activeTab === "itineraries" && (
        <div className="app-card overflow-hidden">
          <div className="border-b border-border p-5">
            <h3 className="font-semibold text-foreground">Travel History</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Itineraries associated with this customer.
            </p>
          </div>

          {!customer.itineraries?.length ? (
            <div className="p-10 text-center text-sm text-muted-foreground">
              No itineraries found for this customer.
            </div>
          ) : (
            <div className="divide-y divide-border">
              {customer.itineraries.map((item) => (
                <Link
                  key={item.id}
                  href={`/dashboard/itineraries/${item.id}`}
                  className="flex flex-col gap-3 p-5 transition hover:bg-muted/40 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-medium text-foreground">{item.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {item.referenceCode || item.id}
                      {item.destination ? ` · ${item.destination}` : ""}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatDate(item.startDate)} – {formatDate(item.endDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={item.status} />
                    <span className="text-muted-foreground">→</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Invoices */}
      {activeTab === "invoices" && (
        <div className="app-card overflow-hidden">
          <div className="border-b border-border p-5">
            <h3 className="font-semibold text-foreground">Customer Invoices</h3>
          </div>

          {!customer.invoices?.length ? (
            <div className="p-10 text-center text-sm text-muted-foreground">
              No invoices found for this customer.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="bg-muted/50 text-xs text-muted-foreground">
                  <tr>
                    <th className="px-5 py-4">Invoice</th>
                    <th className="px-5 py-4">Issue Date</th>
                    <th className="px-5 py-4">Total</th>
                    <th className="px-5 py-4">Balance</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {customer.invoices.map((invoice) => (
                    <tr key={invoice.id} className="hover:bg-muted/30">
                      <td className="px-5 py-4 font-medium text-foreground">
                        {invoice.invoiceNumber}
                      </td>
                      <td className="px-5 py-4 text-muted-foreground">
                        {formatDate(invoice.issueDate)}
                      </td>
                      <td className="px-5 py-4 text-foreground">
                        {formatMoney(invoice.totalAmount, invoice.currencyCode)}
                      </td>
                      <td className="px-5 py-4 text-foreground">
                        {formatMoney(invoice.balanceDue, invoice.currencyCode)}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={invoice.status} />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Link
                          href={`/dashboard/invoices/${invoice.id}`}
                          className="text-primary hover:text-primary/80"
                        >
                          View →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Quotations */}
      {activeTab === "quotations" && (
        <div className="app-card overflow-hidden">
          <div className="border-b border-border p-5">
            <h3 className="font-semibold text-foreground">Customer Quotations</h3>
          </div>

          {!customer.quotations?.length ? (
            <div className="p-10 text-center text-sm text-muted-foreground">
              No quotations found for this customer.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="bg-muted/50 text-xs text-muted-foreground">
                  <tr>
                    <th className="px-5 py-4">Quotation</th>
                    <th className="px-5 py-4">Issue Date</th>
                    <th className="px-5 py-4">Valid Until</th>
                    <th className="px-5 py-4">Total</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {customer.quotations.map((quotation) => (
                    <tr key={quotation.id} className="hover:bg-muted/30">
                      <td className="px-5 py-4 font-medium text-foreground">
                        {quotation.quotationNumber}
                      </td>
                      <td className="px-5 py-4 text-muted-foreground">
                        {formatDate(quotation.issueDate)}
                      </td>
                      <td className="px-5 py-4 text-muted-foreground">
                        {formatDate(quotation.validUntil)}
                      </td>
                      <td className="px-5 py-4 text-foreground">
                        {formatMoney(quotation.totalAmount, quotation.currencyCode)}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={quotation.status} />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Link
                          href={`/dashboard/quotations/${quotation.id}`}
                          className="text-primary hover:text-primary/80"
                        >
                          View →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Archive Confirmation */}
      {showArchiveConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl">
            <h3 className="text-lg font-semibold text-foreground">
              Archive Customer?
            </h3>

            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Are you sure you want to archive {fullName}? The customer will
              remain in your records, but their status will change to archived.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setShowArchiveConfirm(false)}
                disabled={saving}
                className="app-button-secondary"
              >
                Cancel
              </button>

              <button
                onClick={handleArchive}
                disabled={saving}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-foreground hover:bg-red-500 disabled:opacity-50"
              >
                {saving ? "Archiving..." : "Archive Customer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CustomerDetailsLoading() {
  return (
    <div className="app-page-container space-y-6">
      <div className="animate-pulse space-y-6">
        <div className="h-8 w-56 rounded-lg bg-muted" />
        <div className="app-card h-36 p-5" />
        <div className="app-card h-64 p-5" />
      </div>
    </div>
  );
}

export default function CustomerDetailsPage({ params }: PageProps) {
  return (
    <Suspense fallback={<CustomerDetailsLoading />}>
      <CustomerDetailsContent params={params} />
    </Suspense>
  );
}
