
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type TeamRole = "OWNER" | "ADMIN" | "STAFF";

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

const roleStyles: Record<TeamRole, string> = {
  OWNER: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  ADMIN: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  STAFF: "bg-slate-500/10 text-slate-300 border-slate-500/20",
};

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

export default function TeamManagementPage() {
  const [data, setData] = useState<TeamResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");

  const [showAddForm, setShowAddForm] = useState(false);
  const [email, setEmail] = useState("");
  const [newRole, setNewRole] = useState<"ADMIN" | "STAFF">("STAFF");
  const [adding, setAdding] = useState(false);
  const [updatingMemberId, setUpdatingMemberId] = useState<string | null>(null);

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
        throw new Error(
          result.error || "Unable to load team members."
        );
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

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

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
        throw new Error(
          result.error || "Unable to add team member."
        );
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
      setError(err instanceof Error ? err.message : "Unable to update role.");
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

  return (
    <main className="min-h-full bg-[#08090D] px-4 py-7 text-slate-100 md:px-7">
      <div className="mx-auto max-w-7xl space-y-7">

        {/* Page Header */}
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm text-slate-400">
              Settings / Team Management
            </p>

            <h1 className="mt-2 text-2xl font-bold text-white md:text-3xl">
              Team Management
            </h1>

            <p className="mt-2 text-sm text-slate-400">
              Manage your agency team members and their roles.
            </p>

            {data && (
              <p className="mt-2 text-xs text-slate-500">
                Agency: {data.agency.name}
              </p>
            )}
          </div>

          {canManage && (
            <button
              type="button"
              onClick={() => {
                setError("");
                setSuccess("");
                setShowAddForm(!showAddForm);
              }}
              className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
            >
              + Add Team Member
            </button>
          )}
        </div>

        {/* Notifications */}
        {error && (
          <div className="flex items-start justify-between gap-3 rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError("")}
              aria-label="Dismiss error"
            >
              ×
            </button>
          </div>
        )}

        {success && (
          <div className="flex items-start justify-between gap-3 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">
            <span>{success}</span>
            <button
              type="button"
              onClick={() => setSuccess("")}
              aria-label="Dismiss success message"
            >
              ×
            </button>
          </div>
        )}

        {/* Add Member Form */}
        {showAddForm && canManage && (
          <section className="rounded-xl border border-[#1E293B] bg-[#050914] p-5 md:p-6">
            <div className="mb-5">
              <h2 className="text-lg font-semibold text-white">
                Add Team Member
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Add an existing registered user to your agency.
              </p>
            </div>

            <form onSubmit={handleAddMember}>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <label
                    htmlFor="memberEmail"
                    className="mb-2 block text-sm font-medium text-slate-300"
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
                    className="app-input w-full"
                  />

                  <p className="mt-2 text-xs text-slate-500">
                    The person must already have a registered account.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="memberRole"
                    className="mb-2 block text-sm font-medium text-slate-300"
                  >
                    Assign Role
                  </label>

                  <select
                    id="memberRole"
                    value={newRole}
                    onChange={(event) =>
                      setNewRole(event.target.value as "ADMIN" | "STAFF")
                    }
                    className="app-input w-full"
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
                  className="app-button-primary disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {adding ? "Adding Member..." : "Add Member"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm(false);
                    setEmail("");
                  }}
                  className="app-button-secondary"
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Statistics */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            {
              label: "Total Members",
              value: data?.total ?? 0,
              color: "text-white",
            },
            {
              label: "Administrators",
              value: data?.members.filter(
                (member) => member.role === "ADMIN"
              ).length ?? 0,
              color: "text-blue-400",
            },
            {
              label: "Staff Members",
              value: data?.members.filter(
                (member) => member.role === "STAFF"
              ).length ?? 0,
              color: "text-emerald-400",
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-[#1E293B] bg-[#050914] p-5"
            >
              <p className="text-sm text-slate-400">
                {stat.label}
              </p>

              <p className={`mt-3 text-3xl font-bold ${stat.color}`}>
                {loading ? "—" : stat.value}
              </p>
            </div>
          ))}
        </section>

        {/* Team Members */}
        <section className="overflow-hidden rounded-xl border border-[#1E293B] bg-[#050914]">
          <div className="border-b border-[#1E293B] p-5">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  Team Members
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  People who have access to your agency workspace.
                </p>
              </div>

              <button
                type="button"
                onClick={() => void loadMembers()}
                disabled={loading}
                className="rounded-lg border border-[#1E293B] px-4 py-2 text-sm text-slate-300 transition hover:bg-[#10192D] disabled:opacity-50"
              >
                {loading ? "Refreshing..." : "↻ Refresh"}
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name or email..."
                className="app-input md:col-span-2"
              />

              <select
                value={roleFilter}
                onChange={(event) => setRoleFilter(event.target.value)}
                className="app-input"
              >
                <option value="ALL">All Roles</option>
                <option value="OWNER">Owner</option>
                <option value="ADMIN">Administrator</option>
                <option value="STAFF">Staff</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="p-12 text-center text-sm text-slate-400">
              Loading team members...
            </div>
          ) : error && !data ? (
            <div className="p-12 text-center">
              <p className="text-sm text-slate-400">
                Unable to load your team members.
              </p>
              <button
                type="button"
                onClick={() => void loadMembers()}
                className="mt-4 text-sm text-blue-400 hover:text-blue-300"
              >
                Try again
              </button>
            </div>
          ) : filteredMembers.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm text-slate-300">
                No team members found.
              </p>
              <p className="mt-2 text-xs text-slate-500">
                Try changing your search or role filter.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px] text-left">
                <thead className="border-b border-[#1E293B] bg-[#080D19]">
                  <tr>
                    <th className="px-5 py-4 text-xs font-medium uppercase tracking-wider text-slate-500">
                      Team Member
                    </th>
                    <th className="px-5 py-4 text-xs font-medium uppercase tracking-wider text-slate-500">
                      Role
                    </th>
                    <th className="px-5 py-4 text-xs font-medium uppercase tracking-wider text-slate-500">
                      Account Status
                    </th>
                    <th className="px-5 py-4 text-xs font-medium uppercase tracking-wider text-slate-500">
                      Joined
                    </th>
                    <th className="px-5 py-4 text-xs font-medium uppercase tracking-wider text-slate-500">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#1E293B]">
                  {filteredMembers.map((member) => (
                    <tr
                      key={member.id}
                      className="transition hover:bg-[#10192D]"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          {member.user.image ? (
                            <img
                              src={member.user.image}
                              alt=""
                              className="h-10 w-10 rounded-full object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-500/10 text-sm font-semibold text-blue-400">
                              {getInitials(member.user.name || "User")}
                            </div>
                          )}

                          <div>
                            <p className="text-sm font-medium text-white">
                              {member.user.name}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              {member.user.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full border px-3 py-1 text-xs font-medium ${roleStyles[member.role]}`}
                        >
                          {member.role}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-2 text-xs ${
                            member.user.isActive
                              ? "text-emerald-400"
                              : "text-red-400"
                          }`}
                        >
                          <span className="h-2 w-2 rounded-full bg-current" />
                          {member.user.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-xs text-slate-400">
                        {formatDate(member.createdAt)}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          {data?.currentUserRole === "OWNER" &&
                            member.role !== "OWNER" && (
                              <select
                                value={member.role}
                                disabled={updatingMemberId === member.id}
                                onChange={(event) =>
                                  handleRoleChange(
                                    member.id,
                                    event.target.value as "ADMIN" | "STAFF"
                                  )
                                }
                                className="app-input min-w-[105px] text-xs"
                                aria-label={`Change role for ${member.user.name}`}
                              >
                                <option value="STAFF">STAFF</option>
                                <option value="ADMIN">ADMIN</option>
                              </select>
                            )}

                          {canManage &&
                            member.role !== "OWNER" &&
                            (data?.currentUserRole === "OWNER" ||
                              member.role === "STAFF") && (
                              <button
                                type="button"
                                disabled={updatingMemberId === member.id}
                                onClick={() => handleRemoveMember(member)}
                                className="rounded-lg border border-red-500/20 px-3 py-2 text-xs font-medium text-red-400 transition hover:bg-red-500/10 disabled:opacity-50"
                              >
                                {updatingMemberId === member.id
                                  ? "Please wait..."
                                  : "Remove"}
                              </button>
                            )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="border-t border-[#1E293B] px-5 py-4">
            <p className="text-xs text-slate-500">
              Showing {filteredMembers.length} of {data?.total ?? 0} team members
            </p>
          </div>
        </section>

        {/* Role Information */}
        <section className="rounded-xl border border-[#1E293B] bg-[#050914] p-5">
          <h2 className="font-semibold text-white">
            Team Roles & Access
          </h2>

          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              {
                role: "OWNER",
                description:
                  "Full agency ownership and administrative control.",
              },
              {
                role: "ADMIN",
                description:
                  "Manage agency operations and add staff members.",
              },
              {
                role: "STAFF",
                description:
                  "Access operational features according to assigned permissions.",
              },
            ].map((item) => (
              <div key={item.role}>
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${roleStyles[item.role as TeamRole]}`}
                >
                  {item.role}
                </span>

                <p className="mt-3 text-sm leading-6 text-slate-400">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>

      </div>
    </main>
  );
}
