
"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import LogoEditor from "./components/logo-editor";

type AgencyFormData = {
  name: string;
  legalName: string;
  businessRegistrationNumber: string;
  email: string;
  phone: string;
  website: string;
  logoUrl: string;
  description: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  postalCode: string;
  country: string;
  facebookUrl: string;
  instagramUrl: string;
  tiktokUrl: string;
  linkedinUrl: string;
};

const emptyForm: AgencyFormData = {
  name: "",
  legalName: "",
  businessRegistrationNumber: "",
  email: "",
  phone: "",
  website: "",
  logoUrl: "",
  description: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  postalCode: "",
  country: "",
  facebookUrl: "",
  instagramUrl: "",
  tiktokUrl: "",
  linkedinUrl: "",
};

type FieldProps = {
  label: string;
  name: keyof AgencyFormData;
  value: string;
  onChange: (name: keyof AgencyFormData, value: string) => void;
  placeholder?: string;
  type?: string;
};

function FormField({
  label,
  name,
  value,
  onChange,
  placeholder,
  type = "text",
}: FieldProps) {
  return (
    <div className="space-y-2">
      <label
        htmlFor={name}
        className="block text-sm font-medium text-foreground"
      >
        {label}
      </label>

      <input
        id={name}
        type={type}
        value={value}
        onChange={(event) => onChange(name, event.target.value)}
        placeholder={placeholder}
        className="app-input w-full"
      />
    </div>
  );
}

export default function AgencyProfilePage() {
  const [form, setForm] = useState<AgencyFormData>(emptyForm);
  const [role, setRole] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editorImage, setEditorImage] = useState("");

  const logoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    async function loadAgency() {
      try {
        const response = await fetch("/api/agency/settings");
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to load agency settings.");
        }

        const agency = data.agency;

        setForm({
          name: agency.name ?? "",
          legalName: agency.legalName ?? "",
          businessRegistrationNumber:
            agency.businessRegistrationNumber ?? "",
          email: agency.email ?? "",
          phone: agency.phone ?? "",
          website: agency.website ?? "",
          logoUrl: agency.logoUrl ?? "",
          description: agency.description ?? "",
          addressLine1: agency.addressLine1 ?? "",
          addressLine2: agency.addressLine2 ?? "",
          city: agency.city ?? "",
          postalCode: agency.postalCode ?? "",
          country: agency.country ?? "",
          facebookUrl: agency.facebookUrl ?? "",
          instagramUrl: agency.instagramUrl ?? "",
          tiktokUrl: agency.tiktokUrl ?? "",
          linkedinUrl: agency.linkedinUrl ?? "",
        });

        setRole(data.role ?? "");
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading settings."
        );
      } finally {
        setLoading(false);
      }
    }

    loadAgency();
  }, []);

  function handleChange(name: keyof AgencyFormData, value: string) {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setSuccess("");
    setError("");
  }

  // Open the editor after selecting an image.
  function handleLogoSelection(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");
    setSuccess("");

    const allowedTypes = ["image/png", "image/jpeg", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setError("Please select a PNG, JPG or WebP image.");
      event.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("Logo image must be smaller than 2 MB.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === "string") {
        setEditorImage(reader.result);
      } else {
        setError("Unable to read the selected image.");
      }
    };

    reader.onerror = () => {
      setError("Unable to read the selected image.");
    };

    reader.readAsDataURL(file);
    event.target.value = "";
  }

  // Upload the edited image to the existing Cloudinary API.
  async function handleEditedLogoUpload(file: File) {
    const formData = new FormData();
    formData.append("logo", file);

    setUploadingLogo(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/agency/logo", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to upload logo.");
      }

      if (!data.logoUrl) {
        throw new Error("No logo URL was returned.");
      }

      setForm((previous) => ({
        ...previous,
        logoUrl: data.logoUrl,
      }));

      setEditorImage("");
      setSuccess("Agency logo edited and uploaded successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while uploading the logo."
      );
    } finally {
      setUploadingLogo(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/agency/settings", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to save agency settings.");
      }

      setSuccess("Agency profile updated successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while saving."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="app-page-container">
        <div className="app-card rounded-xl p-8">
          <p className="text-sm text-muted-foreground">
            Loading agency settings...
          </p>
        </div>
      </div>
    );
  }

  const canEdit = role === "OWNER" || role === "ADMIN";

  return (
    <div className="app-page-container space-y-7">
      <div>
        <p className="text-sm text-primary">Settings</p>
        <h1 className="mt-1 text-2xl font-semibold text-foreground">
          Agency Profile
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Manage your travel agency information and business contact details.
        </p>
      </div>

      {!canEdit && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-300">
          You have read-only access to these settings. Contact your agency
          owner or administrator to make changes.
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Company Information */}
        <section className="app-card space-y-6 rounded-2xl p-5 sm:p-6">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Company Information
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Basic details about your travel agency.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <FormField
              label="Agency Name *"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Your Travel Agency"
            />

            <FormField
              label="Legal Business Name"
              name="legalName"
              value={form.legalName}
              onChange={handleChange}
              placeholder="Registered company name"
            />

            <FormField
              label="Business Registration Number"
              name="businessRegistrationNumber"
              value={form.businessRegistrationNumber}
              onChange={handleChange}
              placeholder="Enter your BR number"
            />

            <FormField
              label="Business Email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="info@example.com"
              type="email"
            />

            <FormField
              label="Business Phone"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="+94 77 123 4567"
            />

            <FormField
              label="Website"
              name="website"
              value={form.website}
              onChange={handleChange}
              placeholder="https://www.example.com"
              type="url"
            />
          </div>

          {/* Logo Upload and Preview */}
          <div className="space-y-4 border-t border-border pt-6">
            <div>
              <h3 className="text-sm font-medium text-foreground">
                Company Logo
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Select your logo, adjust its crop and rotation, then upload it.
                PNG, JPG or WebP, maximum 2 MB.
              </p>
            </div>

            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="flex h-28 w-40 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted/40 p-3">
                {form.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={form.logoUrl}
                    alt="Agency logo preview"
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <span className="text-xs text-muted-foreground">
                    No logo uploaded
                  </span>
                )}
              </div>

              {canEdit && (
                <div className="space-y-2">
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleLogoSelection}
                    className="hidden"
                    disabled={uploadingLogo}
                  />

                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    disabled={uploadingLogo}
                    className="app-button-secondary disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {form.logoUrl ? "Change Logo" : "Choose Logo"}
                  </button>

                  {uploadingLogo && (
                    <p className="text-xs text-primary">
                      Uploading edited logo...
                    </p>
                  )}

                  <p className="text-xs text-muted-foreground">
                    Your edited logo will be saved automatically.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="description"
              className="block text-sm font-medium text-foreground"
            >
              Company Description
            </label>

            <textarea
              id="description"
              value={form.description}
              onChange={(event) =>
                handleChange("description", event.target.value)
              }
              rows={4}
              placeholder="Tell customers about your travel agency..."
              className="app-input w-full resize-y"
            />
          </div>
        </section>

        {/* Business Address */}
        <section className="app-card space-y-6 rounded-2xl p-5 sm:p-6">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Business Address
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Your agency's registered or business address.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <FormField
              label="Address Line 1"
              name="addressLine1"
              value={form.addressLine1}
              onChange={handleChange}
              placeholder="Street address"
            />

            <FormField
              label="Address Line 2"
              name="addressLine2"
              value={form.addressLine2}
              onChange={handleChange}
              placeholder="Building, apartment, etc."
            />

            <FormField
              label="City"
              name="city"
              value={form.city}
              onChange={handleChange}
              placeholder="Colombo"
            />

            <FormField
              label="Postal Code"
              name="postalCode"
              value={form.postalCode}
              onChange={handleChange}
              placeholder="00000"
            />

            <FormField
              label="Country"
              name="country"
              value={form.country}
              onChange={handleChange}
              placeholder="Sri Lanka"
            />
          </div>
        </section>

        {/* Social Media */}
        <section className="app-card space-y-6 rounded-2xl p-5 sm:p-6">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Social Media Links
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Add your agency's social media profile links.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <FormField
              label="Facebook"
              name="facebookUrl"
              value={form.facebookUrl}
              onChange={handleChange}
              placeholder="https://facebook.com/yourpage"
              type="url"
            />

            <FormField
              label="Instagram"
              name="instagramUrl"
              value={form.instagramUrl}
              onChange={handleChange}
              placeholder="https://instagram.com/yourpage"
              type="url"
            />

            <FormField
              label="TikTok"
              name="tiktokUrl"
              value={form.tiktokUrl}
              onChange={handleChange}
              placeholder="https://tiktok.com/@yourpage"
              type="url"
            />

            <FormField
              label="LinkedIn"
              name="linkedinUrl"
              value={form.linkedinUrl}
              onChange={handleChange}
              placeholder="https://linkedin.com/company/yourpage"
              type="url"
            />
          </div>
        </section>

        {/* Save */}
        {canEdit && (
          <div className="sticky bottom-4 z-20 flex justify-end rounded-xl border border-border bg-card/95 p-3 shadow-lg backdrop-blur">
            <button
              type="submit"
              disabled={saving || uploadingLogo || !form.name.trim()}
              className="app-button-primary min-w-36 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        )}
      </form>

      {/* Logo Editor Modal */}
      {editorImage && (
        <LogoEditor
          image={editorImage}
          onCancel={() => setEditorImage("")}
          onSave={handleEditedLogoUpload}
        />
      )}
    </div>
  );
}
