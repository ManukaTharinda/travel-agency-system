
import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col bg-white text-slate-900">
      <section className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <div className="mb-6 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <span className="text-xl font-semibold">T</span>
        </div>

        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Travel Agency Management System
        </h1>

        <p className="mt-3 max-w-md text-sm leading-6 text-slate-500">
          Manage your travel itineraries and invoices
          in one simple workspace.
        </p>

        <Link
          href="/login"
          className="mt-7 inline-flex items-center justify-center rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
        >
          Access your account
        </Link>

        <p className="mt-5 text-xs text-slate-400">
          Version 1.0
        </p>
      </section>

      <footer className="border-t border-slate-100 px-6 py-5 text-center">
        <p className="text-xs text-slate-400">
          Developed by{" "}
          <span className="font-medium text-slate-600">
            Code Scape Labs
          </span>
        </p>
      </footer>
    </main>
  );
}
