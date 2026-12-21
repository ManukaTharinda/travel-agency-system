
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type TeamRole = "OWNER" | "ADMIN" | "STAFF";
type InvitationRole = "ADMIN" | "STAFF";
type InvitationStatus = "PENDING" | "ACCEPTED" | "REVOKED" | "EXPIRED";

interface TeamMember {
  id: string;
  role: TeamRole;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    image: string | null;
    isActive: boolean;
  };
}

interface TeamResponse {
  agency: {
    id: string;
    name: string;
  };
  currentUserRole: TeamRole;
  members: TeamMember[];
  total: number;
}

interface TeamInvitation {
  id: string;
  email: string;
  role: InvitationRole;
  status: InvitationStatus;
  expiresAt: string;
  acceptedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
  invitedBy: {
    id: string;
    name: string;
    email: string;
  };
}

interface InvitationResponse {
  invitations: TeamInvitation[];
  total: number;
}

const roleStyles: Record<TeamRole, string> = {
  OWNER:
    "border-purple-500/20 bg-purple-500/10 text-purple-600 dark:text-purple-400",
  ADMIN:
    "border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400",
  STAFF:
    "border-slate-400/30 bg-slate-500/10 text-slate-600 dark:text-slate-300",
};

const invitationStatusStyles: Record<InvitationStatus, string> = {
  PENDING:
    "border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400",
  ACCEPTED:
    "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  REVOKED:
    "border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400",
  EXPIRED:
    "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400",
};

const inputClass = `
  h-11 w-full rounded-xl border border-input
  bg-background px-4 text-sm text-foreground
  outline-none transition-all
  placeholder:text-muted-foreground
  hover:border-primary/40
  focus:border-primary focus:ring-4 focus:ring-primary/10
  disabled:cursor-not-allowed disabled:opacity-50
`;

const cardClass =
  "overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-colors";

const primaryButtonClass =
  "inline-flex items-center justify-center rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition hover:-translate-y-0.5 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButtonClass =
  "inline-flex items-center justify-center rounded-xl border border-border bg-background px-5 py-3 text-sm font-medium text-foreground transition hover:border-primary/40 hover:bg-muted/50 disabled:cursor-not-allowed disabled:opacity-50";

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export default function TeamManagementPage() {
  const [data, setData] = useState<TeamResponse | null>(null);
  const [invitations, setInvitations] = useState<TeamInvitation[]>([]);

  const [loading, setLoading] = useState(true);
  const [invitationLoading, setInvitationLoading] = useState(true);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");

  const [showAddForm, setShowAddForm] = useState(false);
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);

  const [createName, setCreateName] = useState("");
  const [createEmail, setCreateEmail] = useState("");
  const [createRole, setCreateRole] = useState<InvitationRole>("STAFF");
  const [creatingAccount, setCreatingAccount] = useState(false);

  const [createdAccount, setCreatedAccount] = useState<{
    name: string;
    email: string;
    role: InvitationRole;
    temporaryPassword: string;
  } | null>(null);

  const [email, setEmail] = useState("");
  const [newRole, setNewRole] = useState<InvitationRole>("STAFF");

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<InvitationRole>("STAFF");

  const [adding, setAdding] = useState(false);
  const [sendingInvitation, setSendingInvitation] = useState(false);

  const [updatingMemberId, setUpdatingMemberId] = useState<string | null>(null);
  const [revokingInvitationId, setRevokingInvitationId] = useState<string | null>(
    null
  );

  const loadMembers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/agency/members", {
        method: "GET",
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to load team members.");
      }

      setData(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading team members."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadInvitations = useCallback(async () => {
    setInvitationLoading(true);

    try {
      const response = await fetch("/api/agency/invitations", {
        method: "GET",
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to load invitations.");
      }

      setInvitations(result.invitations || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load invitations."
      );
    } finally {
      setInvitationLoading(false);
    }
  }, []);

  const refreshAll = useCallback(async () => {
    await Promise.all([loadMembers(), loadInvitations()]);
  }, [loadMembers, loadInvitations]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const filteredMembers = useMemo(() => {
    if (!data) return [];

    return data.members.filter((member) => {
      const matchesSearch =
        member.user.name.toLowerCase().includes(search.toLowerCase()) ||
        member.user.email.toLowerCase().includes(search.toLowerCase());

      const matchesRole =
        roleFilter === "ALL" || member.role === roleFilter;

      return matchesSearch && matchesRole;
    });
  }, [data, search, roleFilter]);

  const canManage =
    data?.currentUserRole === "OWNER" ||
    data?.currentUserRole === "ADMIN";

  const pendingInvitations = invitations.filter(
    (invitation) => invitation.status === "PENDING"
  );

  const acceptedInvitations = invitations.filter(
    (invitation) => invitation.status === "ACCEPTED"
  );

  async function handleAddMember(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!email.trim()) {
      setError("Please enter a member email address.");
      return;
    }

    setAdding(true);

    try {
      const response = await fetch("/api/agency/members", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          role: newRole,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to add team member.");
      }

      setSuccess("Team member added successfully.");
      setEmail("");
      setNewRole("STAFF");
      setShowAddForm(false);

      await loadMembers();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while adding the member."
      );
    } finally {
      setAdding(false);
    }
  }

  async function handleCreateAccount(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");
    setSuccess("");
    setCreatedAccount(null);

    if (!createName.trim() || !createEmail.trim()) {
      setError("Please enter the team member's name and email address.");
      return;
    }

    setCreatingAccount(true);

    try {
      const response = await fetch("/api/agency/members/create-account", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: createName.trim(),
          email: createEmail.trim(),
          role: createRole,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to create account.");
      }

      if (typeof result.temporaryPassword !== "string") {
        throw new Error(
          "The account was created, but the temporary password was not returned. Contact support before sharing login details."
        );
      }

      setCreatedAccount({
        name: result.user.name,
        email: result.user.email,
        role: result.user.role,
        temporaryPassword: result.temporaryPassword,
      });

      setSuccess(
        "Account created successfully. Copy the temporary password and share it securely with the team member."
      );

      setCreateName("");
      setCreateEmail("");
      setCreateRole("STAFF");
      setShowCreateForm(false);

      await loadMembers();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while creating the account."
      );
    } finally {
      setCreatingAccount(false);
    }
  }

  async function handleSendInvitation(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!inviteEmail.trim()) {
      setError("Please enter an email address.");
      return;
    }

    setSendingInvitation(true);

    try {
      const response = await fetch("/api/agency/invitations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: inviteEmail.trim(),
          role: inviteRole,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to send invitation.");
      }

      setSuccess(result.message || "Invitation email sent successfully.");

      setInviteEmail("");
      setInviteRole("STAFF");
      setShowInviteForm(false);

      await loadInvitations();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while sending the invitation."
      );
    } finally {
      setSendingInvitation(false);
    }
  }

  async function handleRoleChange(
    memberId: string,
    role: "ADMIN" | "STAFF"
  ) {
    setError("");
    setSuccess("");
    setUpdatingMemberId(memberId);

    try {
      const response = await fetch("/api/agency/members", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberId, role }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to update role.");
      }

      setSuccess("Member role updated successfully.");
      await loadMembers();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update role."
      );
    } finally {
      setUpdatingMemberId(null);
    }
  }

  async function handleRemoveMember(member: TeamMember) {
    const confirmed = window.confirm(
      `Are you sure you want to remove ${member.user.name} from your agency?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");
    setUpdatingMemberId(member.id);

    try {
      const response = await fetch("/api/agency/members", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberId: member.id }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to remove member.");
      }

      setSuccess("Team member removed successfully.");
      await loadMembers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to remove member.");
    } finally {
      setUpdatingMemberId(null);
    }
  }

  async function handleRevokeInvitation(invitation: TeamInvitation) {
    const confirmed = window.confirm(
      `Are you sure you want to revoke the invitation sent to ${invitation.email}?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");
    setRevokingInvitationId(invitation.id);

    try {
      const response = await fetch(
        `/api/agency/invitations/${encodeURIComponent(invitation.id)}`,
        {
          method: "DELETE",
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to revoke invitation.");
      }

      setSuccess("Invitation revoked successfully.");
      await loadInvitations();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to revoke invitation."
      );
    } finally {
      setRevokingInvitationId(null);
    }
  }

  return (
    <main className="min-h-full bg-background px-4 py-7 text-foreground transition-colors duration-300 md:px-7">
      <div className="mx-auto max-w-7xl space-y-7">

        {/* Part 2 continues with the page header and management forms */}

        {/* PAGE HEADER */}

        <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
              Settings
              <span className="opacity-50">/</span>
              Team Management
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Team Management
            </h1>

            <p className="mt-2 text-sm text-muted-foreground">
              Manage your agency team members, invitations and roles.
            </p>

            {data && (
              <p className="mt-2 text-xs text-muted-foreground">
                Agency:{" "}
                <span className="font-semibold text-foreground">
                  {data.agency.name}
                </span>
              </p>
            )}
          </div>

          {canManage && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setSuccess("");
                  setCreatedAccount(null);
                  setShowCreateForm(!showCreateForm);
                  setShowInviteForm(false);
                  setShowAddForm(false);
                }}
                className="inline-flex items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-600 transition hover:bg-emerald-500/15 dark:text-emerald-400"
              >
                + Create Account
              </button>

              <button
                type="button"
                onClick={() => {
                  setError("");
                  setSuccess("");
                  setShowInviteForm(!showInviteForm);
                  setShowAddForm(false);
                  setShowCreateForm(false);
                }}
                className="inline-flex items-center justify-center rounded-xl border border-blue-500/30 bg-blue-500/10 px-4 py-3 text-sm font-semibold text-blue-600 transition hover:bg-blue-500/15 dark:text-blue-400"
              >
                + Invite by Email
              </button>

              <button
                type="button"
                onClick={() => {
                  setError("");
                  setSuccess("");
                  setShowAddForm(!showAddForm);
                  setShowInviteForm(false);
                  setShowCreateForm(false);
                }}
                className={primaryButtonClass}
              >
                + Add Existing User
              </button>
            </div>
          )}
        </header>

        {/* NOTIFICATIONS */}

        {error && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400"
          >
            <span>{error}</span>

            <button
              type="button"
              onClick={() => setError("")}
              aria-label="Dismiss error"
              className="rounded-md px-2 text-lg leading-none hover:bg-red-500/10"
            >
              ×
            </button>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="flex items-start justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-600 dark:text-emerald-400"
          >
            <span>{success}</span>

            <button
              type="button"
              onClick={() => setSuccess("")}
              aria-label="Dismiss success message"
              className="rounded-md px-2 text-lg leading-none hover:bg-emerald-500/10"
            >
              ×
            </button>
          </div>
        )}

        {/* DIRECT ACCOUNT CREATION FORM */}

        {showCreateForm && canManage && (
          <section className={`${cardClass} border-emerald-500/20`}>
            <div className="border-b border-border bg-emerald-500/5 px-5 py-5 sm:px-6">
              <h2 className="text-lg font-semibold text-foreground">
                Create Team Member Account
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                Create a login account without sending an invitation email. A
                temporary password will be generated and displayed once after
                creation.
              </p>
            </div>

            <form onSubmit={handleCreateAccount} className="p-5 sm:p-6">
              <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                <div>
                  <label
                    htmlFor="createMemberName"
                    className="mb-2 block text-sm font-medium text-foreground"
                  >
                    Full Name
                  </label>

                  <input
                    id="createMemberName"
                    type="text"
                    required
                    maxLength={100}
                    value={createName}
                    onChange={(event) => setCreateName(event.target.value)}
                    placeholder="Employee full name"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="createMemberEmail"
                    className="mb-2 block text-sm font-medium text-foreground"
                  >
                    Email Address
                  </label>

                  <input
                    id="createMemberEmail"
                    type="email"
                    required
                    maxLength={254}
                    value={createEmail}
                    onChange={(event) => setCreateEmail(event.target.value)}
                    placeholder="employee@example.com"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="createMemberRole"
                    className="mb-2 block text-sm font-medium text-foreground"
                  >
                    Assign Role
                  </label>

                  <select
                    id="createMemberRole"
                    value={createRole}
                    onChange={(event) =>
                      setCreateRole(event.target.value as InvitationRole)
                    }
                    className={inputClass}
                  >
                    <option value="STAFF">Staff</option>

                    {data?.currentUserRole === "OWNER" && (
                      <option value="ADMIN">Administrator</option>
                    )}
                  </select>

                  <p className="mt-2 text-xs text-muted-foreground">
                    {data?.currentUserRole === "OWNER"
                      ? "Owners can create administrators or staff."
                      : "Administrators can create staff accounts only."}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={creatingAccount}
                  className="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {creatingAccount ? "Creating Account..." : "Create Account"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowCreateForm(false);
                    setCreateName("");
                    setCreateEmail("");
                    setCreateRole("STAFF");
                  }}
                  className={secondaryButtonClass}
                >
                  Cancel
                </button>
              </div>

              <div className="mt-5 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
                <p className="text-xs leading-6 text-muted-foreground">
                  The new team member must sign in using the temporary
                  password and change it before accessing the agency
                  dashboard. Share the password securely; it will only be
                  displayed here once.
                </p>
              </div>
            </form>
          </section>
        )}

        {/* ONE-TIME TEMPORARY PASSWORD DISPLAY */}

        {createdAccount && (
          <section className={`${cardClass} border-emerald-500/20`}>
            <div className="border-b border-border bg-emerald-500/5 px-5 py-5 sm:px-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-foreground">
                    Account Created Successfully
                  </h2>

                  <p className="mt-1 text-sm text-muted-foreground">
                    {createdAccount.name} ({createdAccount.email}) ·{" "}
                    {createdAccount.role}
                  </p>
                </div>

                <span className="w-fit rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  No invitation email sent
                </span>
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <label
                htmlFor="generatedTemporaryPassword"
                className="mb-2 block text-sm font-medium text-foreground"
              >
                Temporary Password
              </label>

              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  id="generatedTemporaryPassword"
                  type="text"
                  readOnly
                  value={createdAccount.temporaryPassword}
                  className={`${inputClass} font-mono`}
                />

                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        createdAccount.temporaryPassword
                      );
                      setSuccess(
                        "Temporary password copied to clipboard. Share it securely."
                      );
                    } catch {
                      setError(
                        "Unable to copy automatically. Select and copy the temporary password manually."
                      );
                    }
                  }}
                  className={primaryButtonClass}
                >
                  Copy Password
                </button>
              </div>

              <p className="mt-3 text-xs leading-6 text-amber-600 dark:text-amber-400">
                This password is shown only once. Make sure you copy it before
                leaving or refreshing this page. The user will be required to
                change it at first login.
              </p>

              <button
                type="button"
                onClick={() => setCreatedAccount(null)}
                className={`${secondaryButtonClass} mt-5`}
              >
                Dismiss
              </button>
            </div>
          </section>
        )}

        {/* EMAIL INVITATION FORM */}

        {showInviteForm && canManage && (
          <section className={cardClass}>
            <div className="border-b border-border px-5 py-5 sm:px-6">
              <h2 className="text-lg font-semibold text-foreground">
                Invite Team Member
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                Send an invitation email to someone who does not have to
                create an account beforehand.
              </p>
            </div>

            <form onSubmit={handleSendInvitation} className="p-5 sm:p-6">
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <label
                    htmlFor="inviteEmail"
                    className="mb-2 block text-sm font-medium text-foreground"
                  >
                    Email Address
                  </label>

                  <input
                    id="inviteEmail"
                    type="email"
                    required
                    maxLength={254}
                    value={inviteEmail}
                    onChange={(event) => setInviteEmail(event.target.value)}
                    placeholder="employee@example.com"
                    className={inputClass}
                  />

                  <p className="mt-2 text-xs text-muted-foreground">
                    The invitation link will be sent to this email address.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="inviteRole"
                    className="mb-2 block text-sm font-medium text-foreground"
                  >
                    Assign Role
                  </label>

                  <select
                    id="inviteRole"
                    value={inviteRole}
                    onChange={(event) =>
                      setInviteRole(event.target.value as InvitationRole)
                    }
                    className={inputClass}
                  >
                    <option value="STAFF">Staff</option>

                    {data?.currentUserRole === "OWNER" && (
                      <option value="ADMIN">Administrator</option>
                    )}
                  </select>

                  <p className="mt-2 text-xs text-muted-foreground">
                    {data?.currentUserRole === "OWNER"
                      ? "You can invite administrators or staff."
                      : "Administrators can invite staff members only."}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={sendingInvitation}
                  className={primaryButtonClass}
                >
                  {sendingInvitation
                    ? "Sending Invitation..."
                    : "Send Invitation"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowInviteForm(false);
                    setInviteEmail("");
                    setInviteRole("STAFF");
                  }}
                  className={secondaryButtonClass}
                >
                  Cancel
                </button>
              </div>

              <div className="mt-5 rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">
                <p className="text-xs leading-6 text-muted-foreground">
                  Invitations are valid for 7 days. The invited person must
                  register or sign in using the invited email address and
                  verify that email before joining your agency.
                </p>
              </div>
            </form>
          </section>
        )}

        {/* ADD EXISTING MEMBER FORM */}

        {showAddForm && canManage && (
          <section className={cardClass}>
            <div className="border-b border-border px-5 py-5 sm:px-6">
              <h2 className="text-lg font-semibold text-foreground">
                Add Existing Team Member
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                Add an existing registered user directly to your agency.
              </p>
            </div>

            <form onSubmit={handleAddMember} className="p-5 sm:p-6">
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <label
                    htmlFor="memberEmail"
                    className="mb-2 block text-sm font-medium text-foreground"
                  >
                    Email Address
                  </label>

                  <input
                    id="memberEmail"
                    type="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="employee@example.com"
                    className={inputClass}
                  />

                  <p className="mt-2 text-xs text-muted-foreground">
                    The person must already have a registered account.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="memberRole"
                    className="mb-2 block text-sm font-medium text-foreground"
                  >
                    Assign Role
                  </label>

                  <select
                    id="memberRole"
                    value={newRole}
                    onChange={(event) =>
                      setNewRole(event.target.value as InvitationRole)
                    }
                    className={inputClass}
                  >
                    <option value="STAFF">Staff</option>

                    {data?.currentUserRole === "OWNER" && (
                      <option value="ADMIN">Administrator</option>
                    )}
                  </select>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={adding}
                  className={primaryButtonClass}
                >
                  {adding ? "Adding Member..." : "Add Member"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm(false);
                    setEmail("");
                  }}
                  className={secondaryButtonClass}
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        {/* TEAM STATISTICS */}

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: "Total Members",
              value: data?.total ?? 0,
              color: "text-foreground",
              icon: "👥",
            },
            {
              label: "Administrators",
              value:
                data?.members.filter((member) => member.role === "ADMIN")
                  .length ?? 0,
              color: "text-blue-500",
              icon: "🛡️",
            },
            {
              label: "Staff Members",
              value:
                data?.members.filter((member) => member.role === "STAFF")
                  .length ?? 0,
              color: "text-emerald-500",
              icon: "👤",
            },
            {
              label: "Pending Invitations",
              value: pendingInvitations.length,
              color: "text-amber-500",
              icon: "✉️",
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className={`${cardClass} p-5 hover:border-primary/30`}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-muted-foreground">
                  {stat.label}
                </p>

                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-muted/60 text-base">
                  {stat.icon}
                </span>
              </div>

              <p className={`mt-4 text-3xl font-bold ${stat.color}`}>
                {loading || invitationLoading ? "—" : stat.value}
              </p>
            </div>
          ))}
        </section>

        {/* Part 3 continues with team member and invitation tables */}

        {/* TEAM MEMBERS TABLE */}

        <section className={cardClass}>
          <div className="flex flex-col justify-between gap-4 border-b border-border px-5 py-5 sm:flex-row sm:items-center sm:px-6">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Team Members
              </h2>

              <p className="mt-1 text-xs text-muted-foreground">
                People who have access to your agency workspace.
              </p>
            </div>

            <button
              type="button"
              onClick={loadMembers}
              disabled={loading}
              className={secondaryButtonClass}
            >
              {loading ? "Refreshing..." : "↻ Refresh"}
            </button>
          </div>

          {/* Search and Filter */}

          <div className="grid gap-3 border-b border-border p-4 sm:grid-cols-[1fr_220px] sm:p-5">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name or email..."
              className={inputClass}
            />

            <select
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value)}
              className={inputClass}
              aria-label="Filter team members by role"
            >
              <option value="ALL">All Roles</option>
              <option value="OWNER">Owner</option>
              <option value="ADMIN">Administrator</option>
              <option value="STAFF">Staff</option>
            </select>
          </div>

          {/* Member Table */}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead className="border-b border-border bg-muted/40">
                <tr>
                  <th className="px-5 py-4 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Team Member
                  </th>

                  <th className="px-5 py-4 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Role
                  </th>

                  <th className="px-5 py-4 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Account Status
                  </th>

                  <th className="px-5 py-4 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Joined
                  </th>

                  <th className="px-5 py-4 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {loading ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-12 text-center text-sm text-muted-foreground"
                    >
                      Loading team members...
                    </td>
                  </tr>
                ) : filteredMembers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-14 text-center">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                        👥
                      </div>

                      <p className="mt-3 text-sm font-semibold text-foreground">
                        No team members found
                      </p>

                      <p className="mt-1 text-xs text-muted-foreground">
                        Try another search term or role filter.
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredMembers.map((member) => (
                    <tr
                      key={member.id}
                      className="transition-colors hover:bg-muted/30"
                    >
                      {/* Member */}

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-primary/10 bg-primary/10 text-xs font-bold text-primary">
                            {member.user.image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={member.user.image}
                                alt={member.user.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              getInitials(member.user.name)
                            )}
                          </div>

                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-foreground">
                              {member.user.name}
                            </p>

                            <p className="mt-1 truncate text-xs text-muted-foreground">
                              {member.user.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Role */}

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full border px-3 py-1 text-[10px] font-bold tracking-wide ${roleStyles[member.role]}`}
                        >
                          {member.role}
                        </span>
                      </td>

                      {/* Account Status */}

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-2 text-xs font-medium ${
                            member.user.isActive
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-red-600 dark:text-red-400"
                          }`}
                        >
                          <span
                            className={`h-2 w-2 rounded-full ${
                              member.user.isActive
                                ? "bg-emerald-500"
                                : "bg-red-500"
                            }`}
                          />

                          {member.user.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>

                      {/* Joined */}

                      <td className="px-5 py-4 text-xs text-muted-foreground">
                        {formatDate(member.createdAt)}
                      </td>

                      {/* Actions */}

                      <td className="px-5 py-4">
                        {member.role === "OWNER" ? (
                          <span className="text-xs text-muted-foreground">
                            Agency owner
                          </span>
                        ) : canManage ? (
                          <div className="flex items-center gap-2">
                            <select
                              value={member.role}
                              disabled={
                                updatingMemberId === member.id ||
                                (member.role === "ADMIN" &&
                                  data?.currentUserRole !== "OWNER")
                              }
                              onChange={(event) =>
                                handleRoleChange(
                                  member.id,
                                  event.target.value as "ADMIN" | "STAFF"
                                )
                              }
                              aria-label={`Change role for ${member.user.name}`}
                              className="h-9 min-w-[105px] rounded-lg border border-input bg-background px-2 text-xs text-foreground outline-none focus:border-primary disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <option value="STAFF">STAFF</option>

                              {data?.currentUserRole === "OWNER" && (
                                <option value="ADMIN">ADMIN</option>
                              )}
                            </select>

                            <button
                              type="button"
                              disabled={
                                updatingMemberId === member.id ||
                                (member.role === "ADMIN" &&
                                  data?.currentUserRole !== "OWNER")
                              }
                              onClick={() => handleRemoveMember(member)}
                              className="rounded-lg border border-red-500/20 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-40 dark:text-red-400"
                            >
                              {updatingMemberId === member.id
                                ? "..."
                                : "Remove"}
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            No actions available
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="border-t border-border px-5 py-3">
            <p className="text-xs text-muted-foreground">
              Showing {filteredMembers.length} of {data?.total ?? 0} team
              members
            </p>
          </div>
        </section>

        {/* TEAM INVITATIONS */}

        <section className={cardClass}>
          <div className="flex flex-col justify-between gap-4 border-b border-border px-5 py-5 sm:flex-row sm:items-center sm:px-6">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Team Invitations
              </h2>

              <p className="mt-1 text-xs text-muted-foreground">
                Track invitations sent to people joining your agency.
              </p>
            </div>

            <button
              type="button"
              onClick={loadInvitations}
              disabled={invitationLoading}
              className={secondaryButtonClass}
            >
              {invitationLoading ? "Refreshing..." : "↻ Refresh"}
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="border-b border-border bg-muted/40">
                <tr>
                  <th className="px-5 py-4 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Email Address
                  </th>

                  <th className="px-5 py-4 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Role
                  </th>

                  <th className="px-5 py-4 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Status
                  </th>

                  <th className="px-5 py-4 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Invited By
                  </th>

                  <th className="px-5 py-4 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Expiry Date
                  </th>

                  <th className="px-5 py-4 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {invitationLoading ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-12 text-center text-sm text-muted-foreground"
                    >
                      Loading invitations...
                    </td>
                  </tr>
                ) : invitations.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-14 text-center">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                        ✉️
                      </div>

                      <p className="mt-3 text-sm font-semibold text-foreground">
                        No invitations yet
                      </p>

                      <p className="mt-1 text-xs text-muted-foreground">
                        Invitations sent to new team members will appear here.
                      </p>
                    </td>
                  </tr>
                ) : (
                  invitations.map((invitation) => (
                    <tr
                      key={invitation.id}
                      className="transition-colors hover:bg-muted/30"
                    >
                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-foreground">
                          {invitation.email}
                        </p>

                        <p className="mt-1 text-[10px] text-muted-foreground">
                          Sent {formatDate(invitation.createdAt)}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full border px-3 py-1 text-[10px] font-bold tracking-wide ${roleStyles[invitation.role]}`}
                        >
                          {invitation.role}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full border px-3 py-1 text-[10px] font-semibold ${invitationStatusStyles[invitation.status]}`}
                        >
                          {invitation.status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-xs font-medium text-foreground">
                          {invitation.invitedBy.name}
                        </p>

                        <p className="mt-1 text-[10px] text-muted-foreground">
                          {invitation.invitedBy.email}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-xs text-muted-foreground">
                        {formatDate(invitation.expiresAt)}
                      </td>

                      <td className="px-5 py-4">
                        {canManage && invitation.status === "PENDING" ? (
                          <button
                            type="button"
                            onClick={() =>
                              handleRevokeInvitation(invitation)
                            }
                            disabled={
                              revokingInvitationId === invitation.id
                            }
                            className="rounded-lg border border-red-500/20 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50 dark:text-red-400"
                          >
                            {revokingInvitationId === invitation.id
                              ? "Revoking..."
                              : "Revoke"}
                          </button>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            —
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="border-t border-border px-5 py-3">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
              <span>
                Total:{" "}
                <strong className="text-foreground">
                  {invitations.length}
                </strong>
              </span>

              <span>
                Pending:{" "}
                <strong className="text-blue-500">
                  {pendingInvitations.length}
                </strong>
              </span>

              <span>
                Accepted:{" "}
                <strong className="text-emerald-500">
                  {acceptedInvitations.length}
                </strong>
              </span>
            </div>
          </div>
        </section>

        {/* ROLE INFORMATION */}

        <section className={`${cardClass} p-5 sm:p-6`}>
          <h2 className="text-sm font-semibold text-foreground">
            Team Roles & Permissions
          </h2>

          <p className="mt-1 text-xs text-muted-foreground">
            Understand the different access levels in your agency workspace.
          </p>

          <div className="mt-5 grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-purple-500/20 bg-purple-500/5 p-4">
              <span
                className={`inline-flex rounded-full border px-3 py-1 text-[10px] font-bold ${roleStyles.OWNER}`}
              >
                OWNER
              </span>

              <p className="mt-3 text-sm font-semibold text-foreground">
                Agency Owner
              </p>

              <p className="mt-2 text-xs leading-5 text-muted-foreground">
                Full agency control, including team administration, agency
                settings and member management.
              </p>
            </div>

            <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">
              <span
                className={`inline-flex rounded-full border px-3 py-1 text-[10px] font-bold ${roleStyles.ADMIN}`}
              >
                ADMIN
              </span>

              <p className="mt-3 text-sm font-semibold text-foreground">
                Administrator
              </p>

              <p className="mt-2 text-xs leading-5 text-muted-foreground">
                Manages agency operations and staff members within the
                permissions assigned by the agency owner.
              </p>
            </div>

            <div className="rounded-xl border border-border bg-muted/30 p-4">
              <span
                className={`inline-flex rounded-full border px-3 py-1 text-[10px] font-bold ${roleStyles.STAFF}`}
              >
                STAFF
              </span>

              <p className="mt-3 text-sm font-semibold text-foreground">
                Staff Member
              </p>

              <p className="mt-2 text-xs leading-5 text-muted-foreground">
                Uses the agency workspace to perform assigned day-to-day
                activities without team administration privileges.
              </p>
            </div>
          </div>
        </section>

        {/* PAGE FOOTER */}

        <footer className="pb-5 text-center text-xs text-muted-foreground">
          Travel Agency Management System · Team Management
        </footer>
      </div>
    </main>
  );
}
