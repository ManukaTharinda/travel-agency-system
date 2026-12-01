
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { signIn } from "@/lib/auth-client";
import PasswordInput from "@/components/password-input";

function getSafeCallbackURL(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/dashboard";
  }

  return value;
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [passwordResetSuccess, setPasswordResetSuccess] = useState(false);
  const [callbackURL, setCallbackURL] = useState("/dashboard");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    if (params.get("passwordReset") === "success") {
      setPasswordResetSuccess(true);
    }

    setCallbackURL(
      getSafeCallbackURL(params.get("callbackURL"))
    );
  }, []);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const { error } = await signIn.email({
        email,
        password,
        callbackURL,
      });

      if (error) {
        setError(error.message || "Login failed. Please try again.");
        setLoading(false);
      }
    } catch {
      setError("Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  const registerURL =
    callbackURL !== "/dashboard"
      ? `/register?callbackURL=${encodeURIComponent(callbackURL)}`
      : "/register";

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#080d1a] px-4 py-10 text-slate-100 sm:px-6">

      {/* Background decoration */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-blue-600/20 blur-[120px]" />
        <div className="absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-indigo-600/20 blur-[120px]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(30,64,175,0.12),transparent_45%)]" />
      </div>

      <div className="relative z-10 w-full max-w-md">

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
            Welcome back
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Sign in to access your agency workspace.
          </p>
        </div>

        {/* Login Card */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#111a2b]/90 p-7 shadow-2xl shadow-black/30 backdrop-blur-xl sm:p-8">

          {passwordResetSuccess && (
            <div className="mb-6 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300">
              <div className="flex items-center gap-2 font-semibold">
                <span>✓</span>
                Password reset successful!
              </div>

              <p className="mt-1 text-emerald-300/80">
                Your password has been updated. Please sign in using your new password.
              </p>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">
                Email address
              </label>

              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-slate-600 hover:border-white/20 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">
                Password
              </label>

              <PasswordInput
                name="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-slate-600 hover:border-white/20 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
              />
            </div>

            <div className="flex justify-end">
              <Link
                href="/forgot-password"
                className="text-sm font-medium text-blue-400 transition hover:text-blue-300"
              >
                Forgot password?
              </Link>
            </div>

            {error && (
              <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center rounded-xl bg-blue-600 px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-950/40 transition hover:bg-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <div className="my-6 border-t border-white/[0.08]" />

          <p className="text-center text-sm text-slate-400">
            Don't have an account?{" "}
            <Link
              href={registerURL}
              className="font-semibold text-blue-400 transition hover:text-blue-300"
            >
              Create an account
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
