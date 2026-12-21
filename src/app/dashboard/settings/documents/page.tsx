
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Palette,
  Type,
  Search,
  Check,
  Save,
  Loader2,
  Sparkles,
  FileText,
  Receipt,
  CheckCircle2,
  AlertCircle,
  Eye,
  Paintbrush,
  Upload,
  X,
} from "lucide-react";

import { ThemeToggle } from "@/components/theme-toggle";

type BrandingSettings = {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  fontFamily: string;
  logoUrl: string;
  headerImageUrl: string;
  footerImageUrl: string;
  letterheadUrl: string;
  itineraryTemplateId: string;
  itineraryShowLogo: boolean;
  itineraryShowFooter: boolean;
  invoiceTemplateId: string;
  invoiceShowLogo: boolean;
  invoiceShowFooter: boolean;
  quotationTemplateId: string;
  quotationShowLogo: boolean;
  quotationShowFooter: boolean;
  footerText: string;
  letterheadLogoPosition: "left" | "center" | "right";
  letterheadLogoSize: "small" | "medium" | "large";
  letterheadHeaderHeight: number;
  letterheadFooterHeight: number;
  letterheadMarginTop: number;
  letterheadMarginRight: number;
  letterheadMarginBottom: number;
  letterheadMarginLeft: number;
  letterheadShowAgencyDetails: boolean;
};

const defaultSettings: BrandingSettings = {
  primaryColor: "#2563EB",
  secondaryColor: "#0F172A",
  accentColor: "#F59E0B",
  fontFamily: "Poppins",
  logoUrl: "",
  headerImageUrl: "",
  footerImageUrl: "",
  letterheadUrl: "",
  itineraryTemplateId: "classic",
  itineraryShowLogo: true,
  itineraryShowFooter: true,
  invoiceTemplateId: "classic",
  invoiceShowLogo: true,
  invoiceShowFooter: true,
  quotationTemplateId: "classic",
  quotationShowLogo: true,
  quotationShowFooter: true,
  footerText: "Thank you for choosing our travel agency!",
  letterheadLogoPosition: "left",
  letterheadLogoSize: "medium",
  letterheadHeaderHeight: 120,
  letterheadFooterHeight: 70,
  letterheadMarginTop: 24,
  letterheadMarginRight: 24,
  letterheadMarginBottom: 24,
  letterheadMarginLeft: 24,
  letterheadShowAgencyDetails: true,
};

const palettes = [
  {
    name: "Ocean Blue",
    primaryColor: "#2563EB",
    secondaryColor: "#0F172A",
    accentColor: "#F59E0B",
  },
  {
    name: "Forest Green",
    primaryColor: "#166534",
    secondaryColor: "#14532D",
    accentColor: "#D4A373",
  },
  {
    name: "Luxury Gold",
    primaryColor: "#B08D57",
    secondaryColor: "#1C1917",
    accentColor: "#E7C873",
  },
  {
    name: "Tropical",
    primaryColor: "#0891B2",
    secondaryColor: "#164E63",
    accentColor: "#F97316",
  },
  {
    name: "Royal Purple",
    primaryColor: "#7C3AED",
    secondaryColor: "#2E1065",
    accentColor: "#F0ABFC",
  },
  {
    name: "Sunset",
    primaryColor: "#EA580C",
    secondaryColor: "#431407",
    accentColor: "#FACC15",
  },
];

const googleFonts = [
  { name: "Poppins", category: "Sans Serif", weights: [400, 500, 600, 700] },
  { name: "Montserrat", category: "Sans Serif", weights: [400, 500, 600, 700] },
  { name: "Roboto", category: "Sans Serif", weights: [400, 500, 700] },
  { name: "Open Sans", category: "Sans Serif", weights: [400, 600, 700] },
  { name: "Lato", category: "Sans Serif", weights: [400, 700] },
  { name: "Nunito", category: "Sans Serif", weights: [400, 600, 700] },
  { name: "Raleway", category: "Sans Serif", weights: [400, 600, 700] },
  { name: "Inter", category: "Sans Serif", weights: [400, 500, 600, 700] },
  { name: "Oswald", category: "Display", weights: [400, 500, 700] },
  { name: "Playfair Display", category: "Serif", weights: [400, 500, 600, 700] },
  { name: "Merriweather", category: "Serif", weights: [400, 700] },
  { name: "Lora", category: "Serif", weights: [400, 500, 700] },
  { name: "Bebas Neue", category: "Display", weights: [400] },
  { name: "Dancing Script", category: "Handwriting", weights: [400, 500, 700] },
  { name: "Pacifico", category: "Handwriting", weights: [400] },
  { name: "Roboto Mono", category: "Monospace", weights: [400, 500, 700] },
];

const fontCategories = [
  "All",
  "Sans Serif",
  "Serif",
  "Display",
  "Handwriting",
  "Monospace",
];

const colorFields = [
  {
    key: "primaryColor" as const,
    label: "Primary Colour",
    description: "Main brand colour for headings and buttons.",
  },
  {
    key: "secondaryColor" as const,
    label: "Secondary Colour",
    description: "Used for backgrounds and document sections.",
  },
  {
    key: "accentColor" as const,
    label: "Accent Colour",
    description: "Highlights, decorative elements and details.",
  },
];

// Theme-aware application surfaces.
const panelClass = `
  overflow-hidden rounded-2xl
  border border-border bg-card
  shadow-sm
  transition-colors duration-300
`;

const inputClass = `
  h-11 w-full rounded-xl
  border border-input bg-background
  px-4 text-sm text-foreground outline-none
  transition-all placeholder:text-muted-foreground
  hover:border-primary/40
  focus:border-primary focus:ring-4 focus:ring-primary/10
`;

const sectionHeaderClass =
  "flex items-center gap-3 border-b border-border px-5 py-5 sm:px-6";

const sectionIconClass =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary";

const mutedPanelClass =
  "rounded-xl border border-border bg-muted/30 p-4";

const accentPanelClass =
  "rounded-2xl border border-primary/20 bg-primary/5 p-4 sm:p-5";

function SectionHeader({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof Palette;
  title: string;
  description: string;
}) {
  return (
    <div className={sectionHeaderClass}>
      <div className={sectionIconClass}>
        <Icon className="h-5 w-5" />
      </div>

      <div>
        <h2 className="text-base font-semibold text-foreground">
          {title}
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          {description}
        </p>
      </div>
    </div>
  );
}

export default function DocumentSettingsPage() {
  const [settings, setSettings] =
    useState<BrandingSettings>(defaultSettings);

  const [fontSearch, setFontSearch] = useState("");
  const [fontCategory, setFontCategory] = useState("All");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [uploadingAsset, setUploadingAsset] = useState<
    "logo" | "header" | "footer" | "letterhead" | null
  >(null);

  // Load agency document settings.
  useEffect(() => {
    async function loadSettings() {
      try {
        const response = await fetch("/api/agency/document-settings");
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Unable to load settings.");
        }

        setSettings({
          primaryColor: data.settings.primaryColor,
          secondaryColor: data.settings.secondaryColor,
          accentColor: data.settings.accentColor,
          fontFamily: data.settings.fontFamily,
          logoUrl: data.settings.logoUrl ?? "",
          headerImageUrl: data.settings.headerImageUrl ?? "",
          footerImageUrl: data.settings.footerImageUrl ?? "",
          letterheadUrl: data.settings.letterheadUrl ?? "",
          itineraryTemplateId:
            data.settings.itineraryTemplateId ?? "classic",
          itineraryShowLogo: data.settings.itineraryShowLogo ?? true,
          itineraryShowFooter: data.settings.itineraryShowFooter ?? true,
          invoiceTemplateId: data.settings.invoiceTemplateId ?? "classic",
          invoiceShowLogo: data.settings.invoiceShowLogo ?? true,
          invoiceShowFooter: data.settings.invoiceShowFooter ?? true,
          quotationTemplateId:
            data.settings.quotationTemplateId ?? "classic",
          quotationShowLogo: data.settings.quotationShowLogo ?? true,
          quotationShowFooter: data.settings.quotationShowFooter ?? true,
          footerText: data.settings.footerText ?? "",
          letterheadLogoPosition:
            data.settings.letterheadLogoPosition ?? "left",
          letterheadLogoSize:
            data.settings.letterheadLogoSize ?? "medium",
          letterheadHeaderHeight:
            data.settings.letterheadHeaderHeight ?? 120,
          letterheadFooterHeight:
            data.settings.letterheadFooterHeight ?? 70,
          letterheadMarginTop: data.settings.letterheadMarginTop ?? 24,
          letterheadMarginRight: data.settings.letterheadMarginRight ?? 24,
          letterheadMarginBottom: data.settings.letterheadMarginBottom ?? 24,
          letterheadMarginLeft: data.settings.letterheadMarginLeft ?? 24,
          letterheadShowAgencyDetails:
            data.settings.letterheadShowAgencyDetails ?? true,
        });
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load settings."
        );
      } finally {
        setLoading(false);
      }
    }

    loadSettings();
  }, []);

  // Load selected Google Font.
  useEffect(() => {
    const selectedFont = googleFonts.find(
      (font) => font.name === settings.fontFamily
    );

    if (!selectedFont) return;

    const params = new URLSearchParams({
      family: `${selectedFont.name}:wght@${selectedFont.weights.join(";")}`,
      display: "swap",
    });

    const link = document.createElement("link");

    link.href = `https://fonts.googleapis.com/css2?${params.toString()}`;
    link.rel = "stylesheet";
    link.dataset.googleFont = selectedFont.name;

    document.head
      .querySelectorAll('link[data-google-font]')
      .forEach((element) => element.remove());

    document.head.appendChild(link);

    return () => {
      link.remove();
    };
  }, [settings.fontFamily]);

  // Search and filter fonts.
  const filteredFonts = useMemo(() => {
    return googleFonts.filter((font) => {
      const matchesSearch = font.name
        .toLowerCase()
        .includes(fontSearch.toLowerCase());

      const matchesCategory =
        fontCategory === "All" || font.category === fontCategory;

      return matchesSearch && matchesCategory;
    });
  }, [fontSearch, fontCategory]);

  // Update brand colours.
  function updateColor(
    key: "primaryColor" | "secondaryColor" | "accentColor",
    value: string
  ) {
    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }));

    setMessage("");
    setError("");
  }

  // Apply a preset palette.
  function applyPalette(palette: (typeof palettes)[number]) {
    setSettings((previous) => ({
      ...previous,
      primaryColor: palette.primaryColor,
      secondaryColor: palette.secondaryColor,
      accentColor: palette.accentColor,
    }));

    setMessage("");
    setError("");
  }

  // Select document font.
  function selectFont(fontName: string) {
    setSettings((previous) => ({
      ...previous,
      fontFamily: fontName,
    }));

    setMessage("");
    setError("");
  }

  // Upload an agency document asset.
  async function uploadDocumentAsset(
    assetType: "logo" | "header" | "footer" | "letterhead",
    file: File
  ) {
    const allowedTypes: readonly string[] =
      assetType === "letterhead"
        ? ["application/pdf", "image/png", "image/jpeg", "image/webp"]
        : ["image/png", "image/jpeg", "image/webp"];

    const maxSize = 5 * 1024 * 1024;

    if (!allowedTypes.includes(file.type)) {
      setError(
        assetType === "letterhead"
          ? "Please upload a PDF, PNG, JPG or WebP letterhead."
          : "Please upload a PNG, JPG or WebP image."
      );
      setMessage("");
      return;
    }

    if (file.size === 0 || file.size > maxSize) {
      setError("File size must be greater than 0 and no more than 5 MB.");
      setMessage("");
      return;
    }

    setUploadingAsset(assetType);
    setError("");
    setMessage("");

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("assetType", assetType);

      const response = await fetch("/api/agency/document-assets", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to upload document asset.");
      }

      const settingKey =
        assetType === "logo"
          ? "logoUrl"
          : assetType === "header"
            ? "headerImageUrl"
            : assetType === "footer"
              ? "footerImageUrl"
              : "letterheadUrl";

      setSettings((previous) => ({
        ...previous,
        [settingKey]: data.assetUrl ?? data.imageUrl,
      }));

      setMessage(
        assetType === "letterhead"
          ? "A4 letterhead uploaded. Click Save Changes to save your settings."
          : "Image uploaded. Remember to save your document branding settings."
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to upload document asset."
      );
    } finally {
      setUploadingAsset(null);
    }
  }

  function removeDocumentAsset(
    settingKey:
      | "logoUrl"
      | "headerImageUrl"
      | "footerImageUrl"
      | "letterheadUrl"
  ) {
    setSettings((previous) => ({
      ...previous,
      [settingKey]: "",
    }));

    setMessage("");
    setError("");
  }

  // Save settings.
  async function saveSettings() {
    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/agency/document-settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(settings),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to save settings.");
      }

      setMessage("Your branding settings have been saved successfully!");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  const selectedFont = googleFonts.find(
    (font) => font.name === settings.fontFamily
  );

  const fontStyle = {
    fontFamily: `"${settings.fontFamily}", sans-serif`,
  };

  // Loading screen.
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-card px-10 py-8 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>

          <div className="text-center">
            <p className="text-sm font-semibold text-foreground">
              Loading Document Branding
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Please wait while we retrieve your settings.
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background px-4 py-6 transition-colors duration-300 sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-7">

        {/* Page Header */}

        <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              Workspace Settings
              <span className="opacity-50">/</span>
              Document Branding
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Document Branding
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
              Customize the appearance of your agency itineraries and invoices.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-xs text-muted-foreground sm:flex">
              <Paintbrush className="h-4 w-4 text-primary" />
              Branding Settings
            </div>

            <ThemeToggle />

            <button
              type="button"
              onClick={saveSettings}
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </header>

        {/* Alerts */}

        {message && (
          <div className="flex items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3.5 text-sm text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            {message}
          </div>
        )}

        {error && (
          <div className="flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3.5 text-sm text-red-600 dark:text-red-400">
            <AlertCircle className="h-5 w-5 shrink-0" />
            {error}
          </div>
        )}

        {/* Main Layout */}

        <div className="grid items-start gap-7 xl:grid-cols-[1fr_0.95fr]">

          {/* LEFT COLUMN */}

          <div className="space-y-6">

            {/* Continue with Part 2 */}

            {/* Brand Colours */}

            <section className={panelClass}>
              <SectionHeader
                icon={Palette}
                title="Brand Colours"
                description="Customize your agency's document colour scheme."
              />

              <div className="space-y-6 p-5 sm:p-6">
                <p className="text-xs leading-5 text-muted-foreground">
                  Choose any colour using the colour picker or enter a HEX
                  value. Your changes appear instantly in the previews.
                </p>

                {colorFields.map((field) => {
                  const validColor = /^#[0-9A-Fa-f]{6}$/.test(
                    settings[field.key]
                  );

                  return (
                    <div key={field.key}>
                      <label className="text-sm font-semibold text-foreground">
                        {field.label}
                      </label>

                      <p className="mt-1 text-xs text-muted-foreground">
                        {field.description}
                      </p>

                      <div className="mt-3 flex items-center gap-3">
                        <div className="flex h-12 w-14 shrink-0 items-center justify-center rounded-xl border border-border bg-muted/40 p-1">
                          <input
                            type="color"
                            value={
                              validColor ? settings[field.key] : "#000000"
                            }
                            onChange={(event) =>
                              updateColor(
                                field.key,
                                event.target.value.toUpperCase()
                              )
                            }
                            aria-label={`Choose ${field.label}`}
                            className="h-full w-full cursor-pointer rounded-lg border-0 bg-transparent"
                          />
                        </div>

                        <input
                          type="text"
                          value={settings[field.key]}
                          maxLength={7}
                          onChange={(event) =>
                            updateColor(
                              field.key,
                              event.target.value.toUpperCase()
                            )
                          }
                          placeholder="#2563EB"
                          aria-label={`${field.label} HEX value`}
                          className={`${inputClass} font-mono uppercase`}
                        />

                        <div
                          className="h-12 w-12 shrink-0 rounded-xl border border-border"
                          style={{
                            backgroundColor: validColor
                              ? settings[field.key]
                              : "transparent",
                          }}
                        />
                      </div>

                      {!validColor && settings[field.key] !== "" && (
                        <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
                          Enter a valid six-digit HEX colour, e.g. #2563EB.
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Preset Palettes */}

            <section className={panelClass}>
              <SectionHeader
                icon={Sparkles}
                title="Preset Colour Palettes"
                description="Choose a ready-made professional colour combination."
              />

              <div className="space-y-3 p-5 sm:p-6">
                {palettes.map((palette) => {
                  const active =
                    settings.primaryColor === palette.primaryColor &&
                    settings.secondaryColor === palette.secondaryColor &&
                    settings.accentColor === palette.accentColor;

                  return (
                    <button
                      key={palette.name}
                      type="button"
                      onClick={() => applyPalette(palette)}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl border p-4 text-left transition-all ${
                        active
                          ? "border-primary bg-primary/10 ring-2 ring-primary/10"
                          : "border-border hover:border-primary/40 hover:bg-muted/40"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex -space-x-2">
                          {[
                            palette.primaryColor,
                            palette.secondaryColor,
                            palette.accentColor,
                          ].map((color) => (
                            <span
                              key={color}
                              className="h-7 w-7 rounded-full border-2 border-card"
                              style={{ backgroundColor: color }}
                            />
                          ))}
                        </div>

                        <span className="text-sm font-semibold text-foreground">
                          {palette.name}
                        </span>
                      </div>

                      {active && (
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Document Layout and Assets */}

            <section className={panelClass}>
              <SectionHeader
                icon={FileText}
                title="Document Layout & Assets"
                description="Upload one complete A4 letterhead shared by itineraries, quotations and invoices."
              />

              <div className="space-y-6 p-5 sm:p-6">
                <div className={mutedPanelClass}>
                  <p className="text-sm font-semibold text-foreground">
                    One shared agency letterhead
                  </p>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    Upload one complete A4 design below. Separate logo, header
                    and footer uploads are not used.
                  </p>
                </div>

                <p className="text-xs leading-5 text-muted-foreground">
                  Supported letterhead formats: PDF, PNG, JPG and WebP.
                  Maximum file size: 5 MB. The uploaded letterhead is shared
                  by itineraries, quotations and invoices.
                </p>

                {/* Complete A4 Letterhead Upload */}

                <div className={`${accentPanelClass} space-y-5`}>
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <FileText className="h-5 w-5" />
                    </div>

                    <div>
                      <h3 className="text-sm font-semibold text-foreground">
                        Complete A4 Letterhead
                      </h3>
                      <p className="mt-1 text-xs leading-5 text-muted-foreground">
                        Upload one complete A4 letterhead designed by your
                        agency. The same artwork will be used for itineraries,
                        quotations and invoices.
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-dashed border-primary/40 bg-background p-5">
                    <div className="flex flex-col items-center text-center">
                      <Upload className="h-8 w-8 text-primary" />

                      <p className="mt-3 text-sm font-semibold text-foreground">
                        {settings.letterheadUrl
                          ? "Replace your A4 letterhead"
                          : "Upload your A4 letterhead"}
                      </p>

                      <p className="mt-1 text-xs text-muted-foreground">
                        PDF, PNG, JPG or WebP · Maximum 5 MB
                      </p>

                      <label
                        className={`mt-4 inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-5 text-xs font-semibold text-primary-foreground transition hover:opacity-90 ${
                          uploadingAsset === "letterhead"
                            ? "pointer-events-none opacity-60"
                            : ""
                        }`}
                      >
                        {uploadingAsset === "letterhead" ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Upload className="h-4 w-4" />
                        )}

                        {uploadingAsset === "letterhead"
                          ? "Uploading..."
                          : settings.letterheadUrl
                            ? "Replace Letterhead"
                            : "Choose Letterhead"}

                        <input
                          type="file"
                          accept=".pdf,image/png,image/jpeg,image/webp"
                          className="sr-only"
                          disabled={uploadingAsset !== null}
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (file) {
                              void uploadDocumentAsset("letterhead", file);
                            }
                            event.currentTarget.value = "";
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  {settings.letterheadUrl && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-xs font-semibold text-foreground">
                          Uploaded Letterhead Preview
                        </p>

                        <button
                          type="button"
                          onClick={() =>
                            removeDocumentAsset("letterheadUrl")
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-500/10 dark:text-red-400"
                        >
                          <X className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </div>

                      <div className="overflow-hidden rounded-xl border border-border bg-white p-2">
                        {settings.letterheadUrl
                          .toLowerCase()
                          .split("?")[0]
                          .endsWith(".pdf") ? (
                          <iframe
                            src={settings.letterheadUrl}
                            title="A4 Letterhead Preview"
                            className="h-[600px] w-full rounded-lg"
                          />
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={settings.letterheadUrl}
                            alt="Uploaded A4 letterhead"
                            className="mx-auto max-h-[700px] w-full object-contain"
                          />
                        )}
                      </div>

                      <p className="text-xs text-emerald-600 dark:text-emerald-400">
                        Letterhead uploaded. Click Save Changes to save your
                        settings.
                      </p>
                    </div>
                  )}

                  <p className="text-xs leading-5 text-muted-foreground">
                    Recommended: A4 portrait (210 × 297 mm). Leave the central
                    content area clear for document information.
                  </p>
                </div>

                {/* Shared Letterhead Customizer */}

                <div className={`${accentPanelClass} space-y-5`}>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      Shared Letterhead Customizer
                    </h3>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">
                      These settings create one consistent letterhead for
                      itineraries, invoices and quotations.
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-semibold text-foreground">
                        Logo Position
                      </label>

                      <select
                        value={settings.letterheadLogoPosition}
                        onChange={(event) =>
                          setSettings((previous) => ({
                            ...previous,
                            letterheadLogoPosition: event.target
                              .value as BrandingSettings["letterheadLogoPosition"],
                          }))
                        }
                        className={`${inputClass} mt-2`}
                      >
                        <option value="left">Left</option>
                        <option value="center">Center</option>
                        <option value="right">Right</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-foreground">
                        Logo Size
                      </label>

                      <select
                        value={settings.letterheadLogoSize}
                        onChange={(event) =>
                          setSettings((previous) => ({
                            ...previous,
                            letterheadLogoSize: event.target
                              .value as BrandingSettings["letterheadLogoSize"],
                          }))
                        }
                        className={`${inputClass} mt-2`}
                      >
                        <option value="small">Small</option>
                        <option value="medium">Medium</option>
                        <option value="large">Large</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-semibold text-foreground">
                        Header Height (px)
                      </label>

                      <input
                        type="number"
                        min={0}
                        max={500}
                        value={settings.letterheadHeaderHeight}
                        onChange={(event) =>
                          setSettings((previous) => ({
                            ...previous,
                            letterheadHeaderHeight: Math.min(
                              500,
                              Math.max(0, Number(event.target.value) || 0)
                            ),
                          }))
                        }
                        className={`${inputClass} mt-2`}
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-foreground">
                        Footer Height (px)
                      </label>

                      <input
                        type="number"
                        min={0}
                        max={500}
                        value={settings.letterheadFooterHeight}
                        onChange={(event) =>
                          setSettings((previous) => ({
                            ...previous,
                            letterheadFooterHeight: Math.min(
                              500,
                              Math.max(0, Number(event.target.value) || 0)
                            ),
                          }))
                        }
                        className={`${inputClass} mt-2`}
                      />
                    </div>
                  </div>

                  <div>
                    <p className="mb-3 text-xs font-semibold text-foreground">
                      A4 Page Margins (px)
                    </p>

                    <div className="grid grid-cols-2 gap-3">
                      {(
                        [
                          ["letterheadMarginTop", "Top"],
                          ["letterheadMarginRight", "Right"],
                          ["letterheadMarginBottom", "Bottom"],
                          ["letterheadMarginLeft", "Left"],
                        ] as const
                      ).map(([key, label]) => (
                        <div key={key}>
                          <label className="text-xs text-muted-foreground">
                            {label}
                          </label>

                          <input
                            type="number"
                            min={0}
                            max={500}
                            value={settings[key]}
                            onChange={(event) =>
                              setSettings((previous) => ({
                                ...previous,
                                [key]: Math.min(
                                  500,
                                  Math.max(
                                    0,
                                    Number(event.target.value) || 0
                                  )
                                ),
                              }))
                            }
                            className={`${inputClass} mt-1`}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-border bg-background p-4">
                    <span>
                      <span className="block text-sm font-medium text-foreground">
                        Show agency details
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        Display agency contact details in the document header.
                      </span>
                    </span>

                    <input
                      type="checkbox"
                      checked={settings.letterheadShowAgencyDetails}
                      onChange={(event) =>
                        setSettings((previous) => ({
                          ...previous,
                          letterheadShowAgencyDetails: event.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-blue-600"
                    />
                  </label>
                </div>

                {/* Document Templates */}

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label className="text-sm font-semibold text-foreground">
                      Itinerary Template
                    </label>

                    <select
                      value={settings.itineraryTemplateId}
                      onChange={(event) =>
                        setSettings((previous) => ({
                          ...previous,
                          itineraryTemplateId: event.target.value,
                        }))
                      }
                      className={`${inputClass} mt-3`}
                    >
                      <option value="classic">Classic</option>
                      <option value="modern">Modern</option>
                      <option value="minimal">Minimal</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-sm font-semibold text-foreground">
                      Invoice Template
                    </label>

                    <select
                      value={settings.invoiceTemplateId}
                      onChange={(event) =>
                        setSettings((previous) => ({
                          ...previous,
                          invoiceTemplateId: event.target.value,
                        }))
                      }
                      className={`${inputClass} mt-3`}
                    >
                      <option value="classic">Classic</option>
                      <option value="modern">Modern</option>
                      <option value="minimal">Minimal</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-sm font-semibold text-foreground">
                      Quotation Template
                    </label>

                    <select
                      value={settings.quotationTemplateId}
                      onChange={(event) =>
                        setSettings((previous) => ({
                          ...previous,
                          quotationTemplateId: event.target.value,
                        }))
                      }
                      className={`${inputClass} mt-3`}
                    >
                      <option value="classic">Classic</option>
                      <option value="modern">Modern</option>
                      <option value="minimal">Minimal</option>
                    </select>
                  </div>
                </div>

                {/* Document Display Options */}

                <div className="space-y-4">
                  <p className="text-sm font-semibold text-foreground">
                    Document Display Options
                  </p>

                  {[
                    {
                      key: "itineraryShowLogo" as const,
                      label: "Show logo on itineraries",
                    },
                    {
                      key: "itineraryShowFooter" as const,
                      label: "Show footer on itineraries",
                    },
                    {
                      key: "invoiceShowLogo" as const,
                      label: "Show logo on invoices",
                    },
                    {
                      key: "invoiceShowFooter" as const,
                      label: "Show footer on invoices",
                    },
                    {
                      key: "quotationShowLogo" as const,
                      label: "Show logo on quotations",
                    },
                    {
                      key: "quotationShowFooter" as const,
                      label: "Show footer on quotations",
                    },
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-border p-4 transition-colors hover:bg-muted/30"
                    >
                      <span className="text-sm text-foreground">
                        {item.label}
                      </span>

                      <input
                        type="checkbox"
                        checked={settings[item.key]}
                        onChange={(event) =>
                          setSettings((previous) => ({
                            ...previous,
                            [item.key]: event.target.checked,
                          }))
                        }
                        className="h-4 w-4 accent-blue-600"
                      />
                    </label>
                  ))}
                </div>

                {/* Custom Footer Text */}

                <div>
                  <label className="text-sm font-semibold text-foreground">
                    Custom Footer Text
                  </label>

                  <p className="mt-1 text-xs text-muted-foreground">
                    This text can be used at the bottom of your documents.
                  </p>

                  <textarea
                    value={settings.footerText}
                    onChange={(event) =>
                      setSettings((previous) => ({
                        ...previous,
                        footerText: event.target.value,
                      }))
                    }
                    maxLength={2000}
                    rows={3}
                    placeholder="Thank you for choosing our travel agency!"
                    className={`${inputClass} mt-3 h-auto py-3`}
                  />

                  <p className="mt-1 text-right text-xs text-muted-foreground">
                    {settings.footerText.length}/2000
                  </p>
                </div>
              </div>
            </section>

            {/* Google Fonts */}

            <section className={panelClass}>
              <SectionHeader
                icon={Type}
                title="Typography"
                description="Choose a Google Font for your travel documents."
              />

              <div className="p-5 sm:p-6">
                <div className="mb-5 flex items-center justify-between gap-3">
                  <p className="text-xs text-muted-foreground">
                    Browse, preview and select your preferred font.
                  </p>

                  <span className="shrink-0 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[10px] font-semibold text-primary">
                    Google Fonts
                  </span>
                </div>

                {/* Search */}

                <div className="relative">
                  <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                  <input
                    type="search"
                    value={fontSearch}
                    onChange={(event) => setFontSearch(event.target.value)}
                    placeholder="Search fonts..."
                    className={`${inputClass} pl-11`}
                  />
                </div>

                {/* Categories */}

                <div className="mt-4 flex flex-wrap gap-2">
                  {fontCategories.map((category) => (
                    <button
                      key={category}
                      type="button"
                      onClick={() => setFontCategory(category)}
                      className={`rounded-full px-3 py-2 text-xs font-medium transition ${
                        fontCategory === category
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "bg-muted text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                      }`}
                    >
                      {category}
                    </button>
                  ))}
                </div>

                {/* Selected Font */}

                <div className="mt-5 overflow-hidden rounded-2xl border border-primary/20 bg-primary/5 p-5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-primary">
                      Selected Typography
                    </p>

                    <span className="rounded-full bg-primary px-2.5 py-1 text-[10px] font-semibold text-primary-foreground">
                      Active
                    </span>
                  </div>

                  <h3
                    className="mt-3 text-3xl font-bold text-foreground"
                    style={fontStyle}
                  >
                    {settings.fontFamily}
                  </h3>

                  <p
                    className="mt-2 text-sm text-muted-foreground"
                    style={fontStyle}
                  >
                    Travel Beyond the Ordinary
                  </p>

                  <p className="mt-3 text-xs text-primary/80">
                    {selectedFont?.category ?? "System font"} · Document
                    typography
                  </p>
                </div>

                {/* Font List */}

                <div className="mt-5 max-h-[430px] space-y-2 overflow-y-auto pr-1">
                  {filteredFonts.length === 0 && (
                    <div className="rounded-xl border border-dashed border-border p-8 text-center">
                      <Search className="mx-auto h-6 w-6 text-muted-foreground" />

                      <p className="mt-3 text-sm font-medium text-foreground">
                        No fonts found
                      </p>

                      <p className="mt-1 text-xs text-muted-foreground">
                        Try another search or category.
                      </p>
                    </div>
                  )}

                  {filteredFonts.map((font) => {
                    const active = settings.fontFamily === font.name;

                    return (
                      <button
                        key={font.name}
                        type="button"
                        onClick={() => selectFont(font.name)}
                        className={`w-full rounded-xl border p-4 text-left transition-all ${
                          active
                            ? "border-primary bg-primary/10 ring-2 ring-primary/10"
                            : "border-border hover:border-primary/40 hover:bg-muted/30"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p
                              className="text-lg font-semibold text-foreground"
                              style={{
                                fontFamily: `"${font.name}", sans-serif`,
                              }}
                            >
                              {font.name}
                            </p>

                            <p className="mt-1 text-xs text-muted-foreground">
                              {font.category} · Weights:{" "}
                              {font.weights.join(", ")}
                            </p>
                          </div>

                          {active && (
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                              <Check className="h-4 w-4" />
                            </span>
                          )}
                        </div>

                        <p
                          className="mt-3 text-sm text-muted-foreground"
                          style={{
                            fontFamily: `"${font.name}", sans-serif`,
                          }}
                        >
                          Discover beautiful destinations around the world.
                        </p>
                      </button>
                    );
                  })}
                </div>

                <p className="mt-4 text-xs leading-5 text-muted-foreground">
                  Fonts load from Google Fonts. An internet connection is
                  required.
                </p>
              </div>
            </section>
          </div>

          {/* Part 3 continues with the live previews and save bar */}

          {/* RIGHT COLUMN - LIVE PREVIEWS */}

          <section className="space-y-6 xl:sticky xl:top-6">

            {/* Preview Heading */}

            <div className="flex items-center gap-3">
              <div className={sectionIconClass}>
                <Eye className="h-5 w-5" />
              </div>

              <div>
                <h2 className="text-lg font-bold text-foreground">
                  Live Document Preview
                </h2>

                <p className="mt-1 text-xs text-muted-foreground">
                  Preview your branding before saving.
                </p>
              </div>
            </div>

            {/* Shared A4 Letterhead Preview */}

            <div className={panelClass}>
              <div className="border-b border-border px-5 py-4">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" />

                  <h3 className="text-sm font-semibold text-foreground">
                    Shared A4 Letterhead Preview
                  </h3>
                </div>

                <p className="mt-1 text-xs text-muted-foreground">
                  Live preview of the common layout for all three document types.
                </p>
              </div>

              <div className="overflow-x-auto bg-muted/40 p-3 sm:p-5">
                {settings.letterheadUrl ? (
                  <div className="mx-auto w-full max-w-[520px] overflow-hidden bg-white shadow-md">
                    {settings.letterheadUrl
                      .toLowerCase()
                      .split("?")[0]
                      .endsWith(".pdf") ? (
                      <iframe
                        src={settings.letterheadUrl}
                        title="Shared A4 Letterhead Preview"
                        className="h-[720px] w-full"
                      />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={settings.letterheadUrl}
                        alt="Shared A4 letterhead preview"
                        className="block h-auto w-full object-contain"
                      />
                    )}
                  </div>
                ) : (
                  <div className="mx-auto flex min-h-[420px] w-full max-w-[520px] flex-col items-center justify-center border border-dashed border-slate-300 bg-white px-6 text-center">
                    <FileText className="h-10 w-10 text-slate-400" />

                    <p className="mt-3 text-sm font-semibold text-slate-700">
                      No A4 letterhead uploaded
                    </p>

                    <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">
                      Upload your complete agency letterhead to preview the
                      shared design for all three document types.
                    </p>
                  </div>
                )}
              </div>

              <div className="border-t border-border px-5 py-3">
                <p className="text-[11px] leading-5 text-muted-foreground">
                  Preview uses sample agency details. Your saved agency
                  information will be used when the shared letterhead is
                  connected to your actual documents.
                </p>
              </div>
            </div>

            {/* Itinerary Preview */}

            <div className={panelClass}>
              <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" />

                  <h3 className="text-sm font-semibold text-foreground">
                    Itinerary Preview
                  </h3>
                </div>

                <span className="text-[10px] font-semibold tracking-wider text-muted-foreground">
                  DOCUMENT 01
                </span>
              </div>

              {/* White A4-style Document Canvas */}

              <div className="bg-muted/40 p-3 sm:p-5">
                <div
                  className="mx-auto max-w-[520px] bg-white p-5 shadow-md sm:p-7"
                  style={fontStyle}
                >
                  <div
                    className="rounded-xl p-6 text-white"
                    style={{ backgroundColor: settings.primaryColor }}
                  >
                    <p className="text-[10px] font-semibold tracking-[0.2em] opacity-80">
                      YOUR TRAVEL AGENCY
                    </p>

                    <h3 className="mt-5 text-2xl font-bold">
                      Sri Lanka Tour
                    </h3>

                    <p className="mt-2 text-sm opacity-90">
                      8 Days / 7 Nights
                    </p>
                  </div>

                  <div className="mt-7">
                    <h4
                      className="text-lg font-bold"
                      style={{ color: settings.secondaryColor }}
                    >
                      Your Journey
                    </h4>

                    <div
                      className="mt-4 rounded-r-lg border-l-4 bg-slate-50 p-4"
                      style={{ borderColor: settings.accentColor }}
                    >
                      <p className="text-sm font-bold text-slate-800">
                        Day 01 – Arrival in Sri Lanka
                      </p>

                      <p className="mt-2 text-xs leading-5 text-slate-500">
                        Airport pickup, hotel transfer and welcome experience.
                      </p>
                    </div>

                    <div
                      className="mt-3 rounded-r-lg border-l-4 bg-slate-50 p-4"
                      style={{ borderColor: settings.accentColor }}
                    >
                      <p className="text-sm font-bold text-slate-800">
                        Day 02 – Explore Cultural Heritage
                      </p>

                      <p className="mt-2 text-xs leading-5 text-slate-500">
                        Discover local attractions and experience Sri Lankan
                        culture.
                      </p>
                    </div>
                  </div>

                  <div
                    className="mt-7 border-t pt-5 text-center text-xs text-slate-500"
                    style={{ borderColor: settings.accentColor }}
                  >
                    Travel Beyond the Ordinary
                  </div>
                </div>
              </div>
            </div>

            {/* Invoice Preview */}

            <div className={panelClass}>
              <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <div className="flex items-center gap-2">
                  <Receipt className="h-4 w-4 text-primary" />

                  <h3 className="text-sm font-semibold text-foreground">
                    Invoice Preview
                  </h3>
                </div>

                <span className="text-[10px] font-semibold tracking-wider text-muted-foreground">
                  DOCUMENT 02
                </span>
              </div>

              {/* White A4-style Document Canvas */}

              <div className="bg-muted/40 p-3 sm:p-5">
                <div
                  className="mx-auto max-w-[520px] bg-white p-5 shadow-md sm:p-7"
                  style={fontStyle}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3
                        className="text-xl font-bold"
                        style={{ color: settings.primaryColor }}
                      >
                        YOUR AGENCY
                      </h3>

                      <p className="mt-1 text-xs text-slate-500">
                        Travel Agency
                      </p>
                    </div>

                    <div className="text-right">
                      <h3
                        className="text-xl font-bold"
                        style={{ color: settings.secondaryColor }}
                      >
                        INVOICE
                      </h3>

                      <p className="mt-1 text-xs text-slate-500">
                        INV-0001
                      </p>
                    </div>
                  </div>

                  <div
                    className="mt-7 rounded-xl p-4"
                    style={{ backgroundColor: settings.secondaryColor }}
                  >
                    <p className="text-[10px] font-semibold tracking-wider text-white/70">
                      BILL TO
                    </p>

                    <p className="mt-2 text-sm font-bold text-white">
                      Sample Customer
                    </p>

                    <p className="mt-1 text-xs text-white/70">
                      Sri Lanka Tour Package
                    </p>
                  </div>

                  <div className="mt-7 space-y-4">
                    <div className="flex justify-between gap-3 text-xs text-slate-600">
                      <span>Tour Package</span>
                      <span>LKR 150,000.00</span>
                    </div>

                    <div className="flex justify-between gap-3 text-xs text-slate-600">
                      <span>Transportation</span>
                      <span>LKR 25,000.00</span>
                    </div>

                    <div
                      className="flex justify-between border-t pt-4 text-sm font-bold"
                      style={{
                        borderColor: settings.accentColor,
                        color: settings.primaryColor,
                      }}
                    >
                      <span>Total</span>
                      <span>LKR 175,000.00</span>
                    </div>
                  </div>

                  <div
                    className="mt-7 rounded-xl p-4 text-center text-sm font-semibold text-white"
                    style={{ backgroundColor: settings.primaryColor }}
                  >
                    Thank You For Choosing Us!
                  </div>
                </div>
              </div>
            </div>

            {/* Typography Details */}

            <div className={panelClass}>
              <div className="p-5 sm:p-6">
                <div className="flex items-center gap-2">
                  <Type className="h-4 w-4 text-primary" />

                  <h3 className="text-sm font-semibold text-foreground">
                    Current Typography
                  </h3>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 border-b border-border py-3">
                  <span className="text-sm text-muted-foreground">
                    Selected Font
                  </span>

                  <span
                    className="text-sm font-semibold text-foreground"
                    style={fontStyle}
                  >
                    {settings.fontFamily}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 pt-3">
                  <span className="text-sm text-muted-foreground">
                    Font Category
                  </span>

                  <span className="text-sm font-semibold text-foreground">
                    {selectedFont?.category ?? "System font"}
                  </span>
                </div>
              </div>
            </div>

            {/* Colour Summary */}

            <div className={panelClass}>
              <div className="p-5 sm:p-6">
                <h3 className="text-sm font-semibold text-foreground">
                  Active Brand Colours
                </h3>

                <div className="mt-4 grid grid-cols-3 gap-3">
                  {colorFields.map((field) => (
                    <div key={field.key}>
                      <div
                        className="h-12 rounded-xl border border-border"
                        style={{
                          backgroundColor: /^#[0-9A-Fa-f]{6}$/.test(
                            settings[field.key]
                          )
                            ? settings[field.key]
                            : "transparent",
                        }}
                      />

                      <p className="mt-2 truncate text-[10px] font-medium text-muted-foreground">
                        {field.label}
                      </p>

                      <p className="mt-1 font-mono text-[10px] text-foreground">
                        {settings[field.key]}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Bottom Save Bar */}

        <div className="sticky bottom-4 z-30 flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card/95 p-4 shadow-xl backdrop-blur-xl sm:flex-row sm:items-center sm:p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Save className="h-4 w-4" />
            </div>

            <div>
              <p className="text-sm font-semibold text-foreground">
                Save your document branding
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                Apply your selected colours and typography to your agency
                settings.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={saveSettings}
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}

            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>

        {/* Footer */}

        <footer className="pb-5 text-center text-xs text-muted-foreground">
          Travel Agency Management System · Document Branding
        </footer>
      </div>
    </main>
  );
}
