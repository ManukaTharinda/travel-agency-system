
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSession } from "@/lib/auth-client";

type InvitationStatus =
  | "loading"
  | "login-required"
  | "accepting"
  | "success"
  | "error";

export default function AcceptInvitationPage() {
  const { data: session, isPending } = useSession();

  const [token, setToken] = useState("");
  const [tokenReady, setTokenReady] = useState(false);
  const [status, setStatus] = useState<InvitationStatus>("loading");
  const [message, setMessage] = useState("");

  const acceptanceStarted = useRef(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const invitationToken = params.get("token");

    if (!invitationToken) {
      setMessage("The invitation link is missing its token.");
      setStatus("error");
    } else {
      setToken(invitationToken);
    }

    setTokenReady(true);
  }, []);

  const callbackURL = token
    ? `/invite/accept?token=${encodeURIComponent(token)}`
    : "/invite/accept";

  const loginURL =
    `/login?callbackURL=${encodeURIComponent(callbackURL)}`;

  const registerURL =
    `/register?callbackURL=${encodeURIComponent(callbackURL)}`;

  useEffect(() => {
    if (!tokenReady || isPending || !token) {
      return;
    }

    if (!session?.user) {
      setStatus("login-required");
      return;
    }

    if (acceptanceStarted.current) {
      return;
    }

    acceptanceStarted.current = true;

    async function acceptInvitation() {
      setStatus("accepting");
      setMessage("Verifying your invitation...");

      try {
        const response = await fetch(
          "/api/agency/invitations/accept",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ token }),
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message ||
              result.error ||
              "Unable to accept this invitation."
          );
        }

        setStatus("success");
        setMessage(
          result.message ||
            "Your invitation has been accepted successfully."
        );

        window.setTimeout(() => {
          window.location.assign("/dashboard");
        }, 2000);
      } catch (error) {
        setStatus("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "Something went wrong while accepting the invitation."
        );
      }
    }

    void acceptInvitation();
  }, [tokenReady, token, isPending, session]);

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
                d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="10" cy="7" r="4" />
              <path
                d="M20 8v6m-3-3h6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <p className="text-xs font-bold uppercase tracking-[0.25em] text-blue-400">
            Travel Agency Management
          </p>

          <h1 className="mt-3 text-3xl font-bold tracking-tight text-white">
            Agency Invitation
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Join your team and start managing travel operations together.
          </p>
        </div>

        {/* Invitation Card */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#111a2b]/90 p-7 text-center shadow-2xl shadow-black/30 backdrop-blur-xl sm:p-8">

          {/* Loading */}
          {(status === "loading" || status === "accepting") && (
            <div className="py-5">
              <div className="mx-auto mb-5 h-12 w-12 animate-spin rounded-full border-4 border-blue-500/20 border-t-blue-500" />

              <h2 className="text-lg font-semibold text-white">
                {status === "accepting"
                  ? "Accepting invitation..."
                  : "Checking invitation..."}
              </h2>

              <p className="mt-2 text-sm text-slate-400">
                {message || "Please wait while we verify your invitation."}
              </p>
            </div>
          )}

          {/* Login Required */}
          {status === "login-required" && (
            <div className="py-3">
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-blue-500/20 bg-blue-500/10 text-blue-400">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-7 w-7"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <path
                    d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M10 17l5-5-5-5m5 5H3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              <h2 className="text-lg font-semibold text-white">
                Sign in to continue
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-400">
                You need to sign in or create an account using the email
                address that received this invitation.
              </p>

              <div className="mt-7 space-y-3">
                <Link
                  href={loginURL}
                  className="flex w-full items-center justify-center rounded-xl bg-blue-600 px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-950/40 transition hover:bg-blue-500"
                >
                  Sign In
                </Link>

                <Link
                  href={registerURL}
                  className="flex w-full items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3.5 text-sm font-semibold text-slate-200 transition hover:bg-white/[0.07]"
                >
                  Create an Account
                </Link>
              </div>
            </div>
          )}

          {/* Success */}
          {status === "success" && (
            <div className="py-5">
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-7 w-7"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    d="M5 12l4 4L19 6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              <h2 className="text-lg font-semibold text-white">
                Invitation Accepted!
              </h2>

              <p className="mt-2 text-sm leading-6 text-emerald-300">
                {message}
              </p>

              <p className="mt-4 text-xs text-slate-500">
                Redirecting you to your dashboard...
              </p>
            </div>
          )}

          {/* Error */}
          {status === "error" && (
            <div className="py-4">
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-red-500/20 bg-red-500/10 text-red-400">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-7 w-7"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <path
                    d="M12 9v4m0 4h.01M10.3 3.86L1.82 18a2 2 0 0 0 1.72 3h16.92a2 2 0 0 0 1.72-3L13.7 3.86a2 2 0 0 0-3.4 0Z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              <h2 className="text-lg font-semibold text-white">
                Invitation Could Not Be Accepted
              </h2>

              <p className="mt-2 text-sm leading-6 text-red-300">
                {message}
              </p>

              <div className="mt-7 space-y-3">
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="w-full rounded-xl bg-blue-600 px-4 py-3.5 text-sm font-semibold text-white transition hover:bg-blue-500"
                >
                  Try Again
                </button>

                <Link
                  href="/login"
                  className="block text-sm font-medium text-slate-400 transition hover:text-white"
                >
                  Return to Sign In
                </Link>
              </div>
            </div>
          )}
        </div>

        <p className="mt-7 text-center text-xs text-slate-600">
          Secure workspace for modern travel agencies
        </p>
      </div>
    </main>
  );
}
