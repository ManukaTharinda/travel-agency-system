
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { signUp } from "@/lib/auth-client";
import PasswordInput from "@/components/password-input";

function getSafeCallbackURL(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/dashboard";
  }

  return value;
}

export default function RegisterPage() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [callbackURL, setCallbackURL] = useState("/dashboard");
  const [callbackReady, setCallbackReady] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    agencyName: "",
    businessEmail: "",
    phone: "",
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    setCallbackURL(
      getSafeCallbackURL(params.get("callbackURL"))
    );

    setCallbackReady(true);
  }, []);

  const isInvitationRegistration =
    callbackURL === "/invite/accept" ||
    callbackURL.startsWith("/invite/accept?");

  const loginURL =
    callbackURL !== "/dashboard"
      ? `/login?callbackURL=${encodeURIComponent(callbackURL)}`
      : "/login";

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setError("");
    setMessage("");

    try {
      // Step 1: Register user with Better Auth.
      const result = await signUp.email({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        ...(isInvitationRegistration ? { callbackURL } : {}),
      });

      if (result.error) {
        throw new Error(
          result.error.message || "User registration failed."
        );
      }

      // Step 2: Invitation registration does not create a new agency.
      if (isInvitationRegistration) {
        window.location.assign(callbackURL);
        return;
      }

      // Step 3: Normal registration creates an agency and OWNER membership.
      const agencyResponse = await fetch("/api/agencies/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          agencyName: form.agencyName,
          businessEmail: form.businessEmail,
          phone: form.phone,
        }),
      });

      const agencyResult = await agencyResponse.json();

      if (!agencyResponse.ok) {
        throw new Error(
          agencyResult.message || "Agency creation failed."
        );
      }

      setMessage(
        "Your account and agency have been created successfully!"
      );

      setForm({
        name: "",
        email: "",
        password: "",
        agencyName: "",
        businessEmail: "",
        phone: "",
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  if (!callbackReady) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080d1a] text-slate-400">
        <p className="text-sm">Loading registration...</p>
      </main>
    );
  }

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-slate-600 hover:border-white/20 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";

  const labelClass =
    "mb-2 block text-sm font-medium text-slate-300";

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#080d1a] px-4 py-10 text-slate-100 sm:px-6">

      {/* Background decoration */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-blue-600/20 blur-[120px]" />
        <div className="absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-indigo-600/20 blur-[120px]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(30,64,175,0.12),transparent_45%)]" />
      </div>

      <div className="relative z-10 w-full max-w-xl">

        {/* Brand */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-400/20 bg-blue-500/10 shadow-lg shadow-blue-950/30">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-7 w-7 text-blue-400"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path
                d="M3 16.5L21 7.5M3 16.5L9.5 18L21 7.5M3 16.5L8 6L21 7.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M8 6L12 13"
                strokeLinecap="round"
              />
            </svg>
          </div>

          <p className="text-xs font-bold uppercase tracking-[0.25em] text-blue-400">
            Travel Agency Management
          </p>

          <h1 className="mt-3 text-3xl font-bold tracking-tight text-white">
            {isInvitationRegistration
              ? "Create your account"
              : "Create your agency account"}
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            {isInvitationRegistration
              ? "Create an account to join your invited agency."
              : "Manage your itineraries and invoices in one place."}
          </p>
        </div>

        {/* Registration Card */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#111a2b]/90 p-7 shadow-2xl shadow-black/30 backdrop-blur-xl sm:p-8">

          {isInvitationRegistration && (
            <div className="mb-6 rounded-xl border border-blue-500/20 bg-blue-500/10 p-4 text-sm text-blue-300">
              You're registering through an agency invitation.
              You will join the invited agency after your account
              is created and the invitation is accepted.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">

            {/* Personal Information */}
            <div>
              <h2 className="mb-5 text-base font-semibold text-white">
                Personal information
              </h2>

              <div className="space-y-4">
                <div>
                  <label className={labelClass}>
                    Full name
                  </label>

                  <input
                    name="name"
                    type="text"
                    required
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Email address
                  </label>

                  <input
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Password
                  </label>

                  <PasswordInput
                    name="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="Minimum 8 characters"
                  />
                </div>
              </div>
            </div>

            {/* Agency Information */}
            {!isInvitationRegistration && (
              <div className="border-t border-white/[0.08] pt-6">
                <h2 className="mb-5 text-base font-semibold text-white">
                  Agency information
                </h2>

                <div className="space-y-4">
                  <div>
                    <label className={labelClass}>
                      Agency name
                    </label>

                    <input
                      name="agencyName"
                      type="text"
                      required
                      minLength={2}
                      value={form.agencyName}
                      onChange={handleChange}
                      placeholder="Enter your agency name"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Business email
                    </label>

                    <input
                      name="businessEmail"
                      type="email"
                      required
                      value={form.businessEmail}
                      onChange={handleChange}
                      placeholder="business@example.com"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Contact number
                    </label>

                    <input
                      name="phone"
                      type="tel"
                      value={form.phone}
                      onChange={handleChange}
                      placeholder="Enter your contact number"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Messages */}
            {error && (
              <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
                {error}
              </div>
            )}

            {message && (
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300">
                {message}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center rounded-xl bg-blue-600 px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-950/40 transition hover:bg-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? "Creating account..."
                : isInvitationRegistration
                  ? "Create Account & Continue"
                  : "Create Agency Account"}
            </button>

          </form>

          <div className="my-6 border-t border-white/[0.08]" />

          <p className="text-center text-sm text-slate-400">
            Already have an account?{" "}
            <Link
              href={loginURL}
              className="font-semibold text-blue-400 transition hover:text-blue-300"
            >
              Sign in
            </Link>
          </p>
        </div>

        <p className="mt-7 text-center text-xs text-slate-600">
          Secure workspace for modern travel agencies
        </p>
      </div>
    </main>
  );
}
