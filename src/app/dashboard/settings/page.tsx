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
    <main className="app-page-container space-y-7">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Workspace
        </p>

        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Settings
        </h1>

        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
          Manage your agency, account, team and document preferences.
        </p>
      </header>

      <section
        aria-label="Settings sections"
        className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:gap-5"
      >
        {settingsSections.map((section) => (
          <Link
            key={section.title}
            href={section.href}
            className="group app-card flex min-h-[220px] flex-col p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-2xl">
                <span aria-hidden="true">{section.icon}</span>
              </div>

              <span
                aria-hidden="true"
                className="text-xl text-muted-foreground transition-transform duration-200 group-hover:translate-x-1 group-hover:text-primary"
              >
                →
              </span>
            </div>

            <div className="mt-5 flex-1">
              <h2 className="text-base font-semibold text-foreground transition-colors group-hover:text-primary sm:text-lg">
                {section.title}
              </h2>

              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {section.description}
              </p>
            </div>

            <p className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary">
              Manage settings
              <span
                aria-hidden="true"
                className="transition-transform duration-200 group-hover:translate-x-1"
              >
                →
              </span>
            </p>
          </Link>
        ))}
      </section>
    </main>
  );
}
