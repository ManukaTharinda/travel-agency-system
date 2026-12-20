
"use client";

import { Loader2, Save, FileCheck, RotateCcw } from "lucide-react";

interface InvoiceFormActionsProps {
  isSaving: boolean;
  onSaveDraft: () => void;
  onSaveInvoice: () => void;
  onCancel: () => void;
}

export default function InvoiceFormActions({
  isSaving,
  onSaveDraft,
  onSaveInvoice,
  onCancel,
}: InvoiceFormActionsProps) {
  return (
    <div className="sticky bottom-0 z-20 -mx-4 border-t border-border bg-card/95 px-4 py-4 shadow-[0_-8px_24px_rgba(15,23,42,0.05)] backdrop-blur-xl sm:-mx-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSaving}
          className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RotateCcw size={16} />
          Cancel
        </button>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onSaveDraft}
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSaving ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}
            Save as Draft
          </button>

          <button
            type="button"
            onClick={onSaveInvoice}
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSaving ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <FileCheck size={16} />
            )}
            Save Invoice
          </button>
        </div>
      </div>
    </div>
  );
}
