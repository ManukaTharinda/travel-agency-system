
"use client";

import { FileText, Receipt } from "lucide-react";
import type { DocumentType } from "./document-types";

interface DocumentTypeSwitcherProps {
  value: DocumentType;
  onChange: (value: DocumentType) => void;
}

export default function DocumentTypeSwitcher({
  value,
  onChange,
}: DocumentTypeSwitcherProps) {
  return (
    <div className="grid grid-cols-2 gap-2 rounded-2xl border border-border bg-muted/40 p-2">
      <button
        type="button"
        onClick={() => onChange("quotation")}
        aria-pressed={value === "quotation"}
        className={`flex items-center justify-center gap-3 rounded-xl px-4 py-3.5 text-sm font-semibold transition-all duration-200 ${
          value === "quotation"
            ? "bg-primary text-primary-foreground shadow-sm"
            : "text-muted-foreground hover:bg-card hover:text-foreground"
        }`}
      >
        <FileText size={19} />
        Quotation
      </button>

      <button
        type="button"
        onClick={() => onChange("invoice")}
        aria-pressed={value === "invoice"}
        className={`flex items-center justify-center gap-3 rounded-xl px-4 py-3.5 text-sm font-semibold transition-all duration-200 ${
          value === "invoice"
            ? "bg-primary text-primary-foreground shadow-sm"
            : "text-muted-foreground hover:bg-card hover:text-foreground"
        }`}
      >
        <Receipt size={19} />
        Invoice
      </button>
    </div>
  );
}
