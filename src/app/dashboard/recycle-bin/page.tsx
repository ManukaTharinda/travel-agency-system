"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArchiveRestore,
  ArrowLeft,
  FileText,
  Loader2,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Trash2,
  CalendarDays,
  Clock3,
  ReceiptText,
} from "lucide-react";

type DocumentType = "ITINERARY" | "QUOTATION";

interface RecycleBinDocument {
  id: string;
  type: DocumentType;
  reference: string;
  customerName: string;
  status: string;
  deletedAt: string;
  daysRemaining: number;
  hasLinkedInvoice: boolean;
  invoiceNumber?: string | null;
}

interface RecycleBinResponse {
  documents: RecycleBinDocument[];
  total: number;
  retentionDays: number;
}

export default function RecycleBinPage() {
  const [documents, setDocuments] = useState<RecycleBinDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [retentionDays, setRetentionDays] = useState(30);

  const loadDocuments = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/recycle-bin", {
        method: "GET",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load Recycle Bin.");
      }

      const result = data as RecycleBinResponse;

      setDocuments(result.documents ?? []);
      setRetentionDays(result.retentionDays ?? 30);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load Recycle Bin.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDocuments();
  }, [loadDocuments]);

  async function handleAction(
    document: RecycleBinDocument,
    action: "RESTORE" | "PERMANENT_DELETE",
  ) {
    if (actionLoading) return;

    if (action === "RESTORE") {
      const confirmed = window.confirm(
        `Restore ${document.reference}?\n\nThe document will return to your active documents.`,
      );

      if (!confirmed) return;
    }

    if (action === "PERMANENT_DELETE") {
      if (document.hasLinkedInvoice) {
        window.alert(
          "This document cannot be permanently deleted because it is linked to an invoice. The invoice and its payment records are protected.",
        );
        return;
      }

      const confirmed = window.confirm(
        `Permanently delete ${document.reference}?\n\nThis action cannot be undone.`,
      );

      if (!confirmed) return;
    }

    const actionKey = `${document.type}-${document.id}`;

    try {
      setActionLoading(actionKey);
      setError("");

      const response = await fetch("/api/recycle-bin", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action,
          documentType: document.type,
          documentId: document.id,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to complete the requested action.",
        );
      }

      await loadDocuments();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to complete the requested action.",
      );
    } finally {
      setActionLoading(null);
    }
  }

  const itineraryCount = documents.filter(
    (document) => document.type === "ITINERARY",
  ).length;

  const quotationCount = documents.filter(
    (document) => document.type === "QUOTATION",
  ).length;

  return (
    <div className="app-page-container space-y-6 pb-24">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
            <Link
              href="/dashboard"
              className="transition-colors hover:text-foreground"
            >
              Dashboard
            </Link>
            <span>/</span>
            <span className="text-foreground">Recycle Bin</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
              <Trash2 className="h-5 w-5" />
            </div>

            <div>
              <h1 className="app-page-title">Recycle Bin</h1>
              <p className="app-page-description">
                Manage deleted itineraries and quotations.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadDocuments()}
          disabled={loading}
          className="app-button-secondary inline-flex items-center justify-center gap-2"
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
          />
          Refresh
        </button>
      </div>

      {/* Retention information */}
      <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-primary" />

          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Document retention policy
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Deleted itineraries and quotations are retained for{" "}
              <strong className="text-foreground">
                {retentionDays} days
              </strong>
              . Restore documents before the retention period expires.
              Permanent deletion cannot be undone. Documents linked to
              invoices are protected.
            </p>
          </div>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="app-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Total deleted documents
            </p>
            <Trash2 className="h-5 w-5 text-muted-foreground" />
          </div>

          <p className="mt-3 text-2xl font-semibold text-foreground">
            {documents.length}
          </p>
        </div>

        <div className="app-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Deleted itineraries
            </p>
            <FileText className="h-5 w-5 text-blue-500" />
          </div>

          <p className="mt-3 text-2xl font-semibold text-foreground">
            {itineraryCount}
          </p>
        </div>

        <div className="app-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Deleted quotations
            </p>
            <ReceiptText className="h-5 w-5 text-amber-500" />
          </div>

          <p className="mt-3 text-2xl font-semibold text-foreground">
            {quotationCount}
          </p>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* Document list */}
      <div className="app-card overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-border p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Deleted documents
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Restore documents or permanently delete them.
            </p>
          </div>

          <span className="w-fit rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
            {documents.length} documents
          </span>
        </div>

        {loading ? (
          <div className="flex min-h-52 items-center justify-center gap-3 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading deleted documents...
          </div>
        ) : documents.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <ArchiveRestore className="h-6 w-6" />
            </div>

            <h3 className="mt-4 font-semibold text-foreground">
              Your Recycle Bin is empty
            </h3>

            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              Documents moved to the Recycle Bin will appear here.
            </p>

            <Link
              href="/dashboard"
              className="app-button-secondary mt-5 inline-flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {documents.map((document) => {
              const actionKey = `${document.type}-${document.id}`;
              const isBusy = actionLoading === actionKey;

              return (
                <div
                  key={actionKey}
                  className="p-5 transition-colors hover:bg-muted/20"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                            document.type === "ITINERARY"
                              ? "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                              : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                          }`}
                        >
                          {document.type === "ITINERARY"
                            ? "Itinerary"
                            : "Quotation"}
                        </span>

                        <span className="text-sm font-semibold text-foreground">
                          {document.reference}
                        </span>

                        <span className="rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground">
                          {document.status}
                        </span>
                      </div>

                      <p className="mt-2 text-sm font-medium text-foreground">
                        {document.customerName || "Unknown customer"}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays className="h-3.5 w-3.5" />
                          Deleted:{" "}
                          {new Date(document.deletedAt).toLocaleDateString()}
                        </span>

                        <span className="inline-flex items-center gap-1.5">
                          <Clock3 className="h-3.5 w-3.5" />
                          {document.daysRemaining > 0
                            ? `${document.daysRemaining} days remaining`
                            : "Retention period expired"}
                        </span>
                      </div>

                      {document.hasLinkedInvoice && (
                        <div className="mt-3 inline-flex flex-wrap items-center gap-2 rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-xs text-amber-700 dark:text-amber-400">
                          <ShieldAlert className="h-4 w-4 shrink-0" />
                          <span>
                            Protected: linked to invoice{" "}
                            {document.invoiceNumber || ""}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row">
                      <button
                        type="button"
                        onClick={() =>
                          void handleAction(document, "RESTORE")
                        }
                        disabled={isBusy || !!actionLoading}
                        className="app-button-secondary inline-flex items-center justify-center gap-2"
                      >
                        {isBusy ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <RotateCcw className="h-4 w-4" />
                        )}
                        Restore
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          void handleAction(document, "PERMANENT_DELETE")
                        }
                        disabled={
                          isBusy ||
                          !!actionLoading ||
                          document.hasLinkedInvoice
                        }
                        title={
                          document.hasLinkedInvoice
                            ? "Cannot delete a document linked to an invoice"
                            : "Permanently delete document"
                        }
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-destructive/30 px-4 py-2 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 className="h-4 w-4" />
                        Delete permanently
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}