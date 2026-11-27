
import Link from "next/link";

const settingsSections = [
  {
    title: "Agency Profile",
    description:
      "Manage your travel agency name, contact information, address and business details.",
    href: "/dashboard/settings/agency",
    icon: "🏢",
  },
  {
    title: "Personal Profile",
    description:
      "Manage your account information and personal profile details.",
    href: "/dashboard/settings/profile",
    icon: "👤",
  },
  {
    title: "Individual Account",
    description:
      "Update your personal information, profile picture, email address and password security.",
    href: "/dashboard/settings/account",
    icon: "🔐",
  },
  {
    title: "Billing & Payments",
    description:
      "Configure bank details, payment instructions, tax settings and payment terms.",
    href: "/dashboard/settings/billing",
    icon: "💳",
  },
  {
    title: "Documents & Letterhead",
    description:
      "Customize document branding, logos, colors, templates and letterhead settings.",
    href: "/dashboard/settings/documents",
    icon: "📄",
  },
  {
    title: "Team Management",
    description:
      "Manage agency team members, invite users and control their access permissions.",
    href: "/dashboard/settings/team",
    icon: "👥",
  },
];

export default function SettingsPage() {
  return (
    <main className="min-h-full bg-[#08090D] px-4 py-7 text-slate-100 md:px-7">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <p className="text-sm text-slate-400">
            Workspace / Settings
          </p>

          <h1 className="mt-2 text-3xl font-bold text-white">
            Settings
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Manage your agency, account, team and document preferences.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {settingsSections.map((section) => (
            <Link
              key={section.title}
              href={section.href}
              className="group rounded-xl border border-[#1E293B] bg-[#050914] p-6 transition hover:border-blue-500/60 hover:bg-[#10192D]"
            >
              <div className="flex items-start justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10 text-2xl">
                  {section.icon}
                </div>

                <span className="text-lg text-slate-500 transition group-hover:translate-x-1 group-hover:text-blue-400">
                  →
                </span>
              </div>

              <h2 className="mt-5 text-lg font-semibold text-white">
                {section.title}
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-400">
                {section.description}
              </p>

              <p className="mt-5 text-sm font-medium text-blue-400">
                Manage settings →
              </p>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
