
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  UserPlus,
  User,
  Mail,
  Phone,
  Globe,
  StickyNote,
  Save,
  Loader2,
  AlertCircle,
} from "lucide-react";

interface CustomerForm {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  nationality: string;
  notes: string;
}

type AgencyRole = "OWNER" | "ADMIN" | "STAFF";

const INITIAL_FORM: CustomerForm = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  nationality: "",
  notes: "",
};

export default function NewCustomerPage() {
  const router = useRouter();

  const [form, setForm] = useState<CustomerForm>(INITIAL_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [checkingPermission, setCheckingPermission] = useState(true);
  const [permissionError, setPermissionError] = useState("");
  const [currentUserRole, setCurrentUserRole] =
    useState<AgencyRole | null>(null);

  // Verify the user's agency role before displaying the form.
  // OWNER, ADMIN and STAFF can create customers.
  useEffect(() => {
    let isMounted = true;

    const checkPermission = async () => {
      try {
        const response = await fetch("/api/customers", {
          method: "GET",
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.error || "Unable to verify your permissions."
          );
        }

        const role = data.currentUserRole as AgencyRole;

        if (
          role !== "OWNER" &&
          role !== "ADMIN" &&
          role !== "STAFF"
        ) {
          throw new Error(
            "You do not have permission to create customers."
          );
        }

        if (isMounted) {
          setCurrentUserRole(role);
        }
      } catch (err) {
        if (!isMounted) return;

        console.error("Customer permission check error:", err);

        setPermissionError(
          err instanceof Error
            ? err.message
            : "Unable to verify your permissions."
        );
      } finally {
        if (isMounted) {
          setCheckingPermission(false);
        }
      }
    };

    void checkPermission();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleChange = (
    field: keyof CustomerForm,
    value: string
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const validateForm = () => {
    if (!form.firstName.trim()) {
      return "Please enter the customer's first name.";
    }

    if (form.firstName.trim().length > 100) {
      return "First name cannot exceed 100 characters.";
    }

    if (form.lastName.trim().length > 100) {
      return "Last name cannot exceed 100 characters.";
    }

    if (
      form.email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
    ) {
      return "Please enter a valid email address.";
    }

    if (form.email.trim().length > 254) {
      return "Email address cannot exceed 254 characters.";
    }

    if (form.phone.trim().length > 30) {
      return "Phone number cannot exceed 30 characters.";
    }

    if (form.nationality.trim().length > 100) {
      return "Nationality cannot exceed 100 characters.";
    }

    if (form.notes.trim().length > 5000) {
      return "Notes cannot exceed 5000 characters.";
    }

    return "";
  };

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (isSubmitting) return;

    setError("");

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setIsSubmitting(true);

      const response = await fetch("/api/customers", {
        method: "POST",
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
        throw new Error(
          data.error || "Failed to create customer."
        );
      }

      router.push("/dashboard/customers");
      router.refresh();
    } catch (err) {
      console.error("Create customer error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while creating the customer."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    "h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15";

  const textareaClass =
    "w-full resize-y rounded-xl border border-input bg-background px-3 py-3 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15";

  // Permission loading screen
  if (checkingPermission) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />

          <p className="mt-3 text-sm text-muted-foreground">
            Verifying your permissions...
          </p>
        </div>
      </div>
    );
  }

  // Permission verification error
  if (permissionError || !currentUserRole) {
    return (
      <div className="mx-auto w-full max-w-4xl py-10">
        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-5">
          <div className="flex items-center gap-2 text-rose-400">
            <AlertCircle className="h-5 w-5" />

            <h2 className="font-semibold">
              Unable to access customer creation
            </h2>
          </div>

          <p className="mt-2 text-sm text-muted-foreground">
            {permissionError ||
              "Unable to verify your agency permissions."}
          </p>

          <Link
            href="/dashboard/customers"
            className="mt-4 inline-flex text-sm font-medium text-primary hover:text-blue-300"
          >
            Back to Customers →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-7 pb-10">

      {/* Header */}
      <div>
        <Link
          href="/dashboard/customers"
          className="mb-3 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Customers
        </Link>

        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
            <UserPlus className="h-5 w-5" />
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Add New Customer
            </h1>

            <p className="mt-1 text-sm text-muted-foreground">
              Register a customer for your travel agency.
            </p>
          </div>
        </div>
      </div>

      {/* STAFF Permission Notice */}
      {currentUserRole === "STAFF" && (
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
          <p className="text-sm text-blue-300">
            You can create new customer records. Editing and
            archiving existing customers are restricted to
            agency owners and administrators.
          </p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-500/20 bg-rose-500/5 p-4"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />

          <p className="text-sm text-rose-400">
            {error}
          </p>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-5">

        {/* Personal Information */}
        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center gap-2.5">
            <User className="h-4 w-4 text-primary" />

            <h2 className="text-base font-semibold tracking-tight text-foreground">
              Personal Information
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">

            {/* First Name */}
            <div>
              <label
                htmlFor="firstName"
                className="mb-2 block text-xs font-medium text-foreground"
              >
                First Name <span className="text-rose-400">*</span>
              </label>

              <input
                id="firstName"
                type="text"
                required
                maxLength={100}
                value={form.firstName}
                onChange={(e) =>
                  handleChange("firstName", e.target.value)
                }
                placeholder="Enter first name"
                className={inputClass}
              />
            </div>

            {/* Last Name */}
            <div>
              <label
                htmlFor="lastName"
                className="mb-2 block text-xs font-medium text-foreground"
              >
                Last Name
              </label>

              <input
                id="lastName"
                type="text"
                maxLength={100}
                value={form.lastName}
                onChange={(e) =>
                  handleChange("lastName", e.target.value)
                }
                placeholder="Enter last name"
                className={inputClass}
              />
            </div>

            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="mb-2 flex items-center gap-2 text-xs font-medium text-foreground"
              >
                <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                Email Address
              </label>

              <input
                id="email"
                type="email"
                maxLength={254}
                value={form.email}
                onChange={(e) =>
                  handleChange("email", e.target.value)
                }
                placeholder="customer@example.com"
                className={inputClass}
              />
            </div>

            {/* Phone */}
            <div>
              <label
                htmlFor="phone"
                className="mb-2 flex items-center gap-2 text-xs font-medium text-foreground"
              >
                <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                Phone Number
              </label>

              <input
                id="phone"
                type="tel"
                maxLength={30}
                value={form.phone}
                onChange={(e) =>
                  handleChange("phone", e.target.value)
                }
                placeholder="+94 77 123 4567"
                className={inputClass}
              />
            </div>

            {/* Nationality */}
            <div className="sm:col-span-2">
              <label
                htmlFor="nationality"
                className="mb-2 flex items-center gap-2 text-xs font-medium text-foreground"
              >
                <Globe className="h-3.5 w-3.5 text-muted-foreground" />
                Nationality
              </label>

              <input
                id="nationality"
                type="text"
                maxLength={100}
                value={form.nationality}
                onChange={(e) =>
                  handleChange("nationality", e.target.value)
                }
                placeholder="e.g. United Kingdom"
                className={inputClass}
              />
            </div>

          </div>
        </section>

        {/* Additional Notes */}
        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <StickyNote className="h-4 w-4 text-amber-400" />

            <h2 className="text-base font-semibold tracking-tight text-foreground">
              Additional Notes
            </h2>
          </div>

          <textarea
            id="notes"
            value={form.notes}
            onChange={(e) =>
              handleChange("notes", e.target.value)
            }
            rows={4}
            maxLength={5000}
            placeholder="Add customer preferences, special requirements, or other useful information..."
            className={textareaClass}
          />

          <p className="mt-2 text-right text-sm text-muted-foreground">
            {form.notes.length}/5000
          </p>
        </section>

        {/* Actions */}
        <section className="flex flex-col-reverse gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/dashboard/customers"
            className="inline-flex h-10 items-center justify-center rounded-lg border border-input bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving Customer...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save Customer
              </>
            )}
          </button>
        </section>

      </form>
    </div>
  );
}
