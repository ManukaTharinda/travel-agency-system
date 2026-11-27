
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  useSession,
  updateUser,
  changeEmail,
  changePassword,
} from "@/lib/auth-client";

export default function AccountSettingsPage() {
  const { data: session, isPending, refetch } = useSession();

  // Personal information
  const [name, setName] = useState("");
  const [imageUrl, setImageUrl] = useState("");

  // Email
  const [newEmail, setNewEmail] = useState("");

  // Password
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Loading states
  const [profileLoading, setProfileLoading] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);

  // Messages
  const [profileMessage, setProfileMessage] = useState("");
  const [emailMessage, setEmailMessage] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");

  const [profileError, setProfileError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const user = session?.user;

  // Load personal information from the authenticated session.
  useEffect(() => {
    if (user) {
      setName(user.name ?? "");
      setImageUrl(user.image ?? "");
      setNewEmail(user.email ?? "");
    }
  }, [user]);

  // Update personal information.
  async function handleProfileUpdate(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setProfileMessage("");
    setProfileError("");

    if (!name.trim()) {
      setProfileError("Please enter your name.");
      return;
    }

    if (name.trim().length > 100) {
      setProfileError("Name cannot exceed 100 characters.");
      return;
    }

    if (imageUrl.trim()) {
      try {
        const parsedUrl = new URL(imageUrl.trim());

        if (
          parsedUrl.protocol !== "https:" &&
          parsedUrl.protocol !== "http:"
        ) {
          throw new Error("Invalid URL protocol");
        }
      } catch {
        setProfileError("Please enter a valid profile image URL.");
        return;
      }
    }

    setProfileLoading(true);

    try {
      const { error } = await updateUser({
        name: name.trim(),
        image: imageUrl.trim() || null,
      });

      if (error) {
        setProfileError(
          error.message || "Failed to update your profile."
        );
        return;
      }

      await refetch();

      setProfileMessage("Your personal information was updated successfully.");
    } catch (error) {
      console.error("Profile update error:", error);
      setProfileError("Something went wrong. Please try again.");
    } finally {
      setProfileLoading(false);
    }
  }

  // Request an email change.
  async function handleEmailUpdate(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setEmailMessage("");
    setEmailError("");

    const normalizedEmail = newEmail.trim().toLowerCase();

    if (!normalizedEmail) {
      setEmailError("Please enter your new email address.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setEmailError("Please enter a valid email address.");
      return;
    }

    if (normalizedEmail === user?.email?.toLowerCase()) {
      setEmailError("Your new email is the same as your current email.");
      return;
    }

    setEmailLoading(true);

    try {
      const { error } = await changeEmail({
        newEmail: normalizedEmail,
        callbackURL: "/dashboard/settings/account",
      });

      if (error) {
        setEmailError(
          error.message || "Failed to request an email change."
        );
        return;
      }

      setEmailMessage(
        "Verification instructions have been requested. Check your new email address and follow the verification link to complete the change."
      );
    } catch (error) {
      console.error("Email change error:", error);
      setEmailError("Something went wrong. Please try again.");
    } finally {
      setEmailLoading(false);
    }
  }

  // Change account password.
  async function handlePasswordUpdate(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setPasswordMessage("");
    setPasswordError("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("Please complete all password fields.");
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError("Your new password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("The new passwords do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordError(
        "Your new password must be different from your current password."
      );
      return;
    }

    setPasswordLoading(true);

    try {
      const { error } = await changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      });

      if (error) {
        setPasswordError(
          error.message || "Failed to change your password."
        );
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      setPasswordMessage(
        "Your password has been changed successfully. Other active sessions have been revoked."
      );
    } catch (error) {
      console.error("Password change error:", error);
      setPasswordError("Something went wrong. Please try again.");
    } finally {
      setPasswordLoading(false);
    }
  }

  if (isPending) {
    return (
      <div className="app-page-container flex min-h-[400px] items-center justify-center">
        <div className="text-sm text-slate-400">
          Loading account settings...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="app-page-container">
        <div className="app-card p-8 text-center">
          <h2 className="text-lg font-semibold text-white">
            Unable to load account
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Please sign in again to access your account settings.
          </p>
          <Link
            href="/login"
            className="app-button-primary mt-5 inline-flex"
          >
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="app-page-container space-y-6 pb-10">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/dashboard/settings"
            className="mb-3 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
          >
            <span aria-hidden="true">←</span>
            Back to Settings
          </Link>

          <h1 className="text-2xl font-bold text-white">
            Personal Account
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            Manage your personal information, email address and password.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-blue-500/20 bg-blue-500/10 px-3 py-2 text-sm text-blue-300">
          <span>●</span>
          Personal account
        </div>
      </div>

      {/* Account Overview */}
      <div className="app-card p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-700 bg-slate-800">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt="Profile"
                className="h-full w-full object-cover"
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />
            ) : (
              <span className="text-2xl font-semibold text-blue-400">
                {user.name?.charAt(0)?.toUpperCase() || "U"}
              </span>
            )}
          </div>

          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-white">
              {user.name}
            </h2>
            <p className="mt-1 break-all text-sm text-slate-400">
              {user.email}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              User ID: {user.id}
            </p>
          </div>
        </div>
      </div>

      {/* Personal Information */}
      <section className="app-card p-5 sm:p-6">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-white">
            Personal Information
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Update your name and profile image.
          </p>
        </div>

        <form onSubmit={handleProfileUpdate} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Full Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Enter your full name"
              maxLength={100}
              className="app-input w-full"
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Profile Image URL
            </label>
            <input
              type="url"
              value={imageUrl}
              onChange={(event) => setImageUrl(event.target.value)}
              placeholder="https://example.com/profile.jpg"
              className="app-input w-full"
            />
            <p className="mt-2 text-xs text-slate-500">
              Enter a publicly accessible image URL. Leave empty to remove
              your profile image.
            </p>
          </div>

          {profileError && (
            <p role="alert" className="text-sm text-red-400">
              {profileError}
            </p>
          )}

          {profileMessage && (
            <p role="status" className="text-sm text-green-400">
              {profileMessage}
            </p>
          )}

          <div className="flex justify-end border-t border-slate-800 pt-5">
            <button
              type="submit"
              disabled={profileLoading}
              className="app-button-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              {profileLoading ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </section>

      {/* Email Settings */}
      <section className="app-card p-5 sm:p-6">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-white">
            Email Address
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Request a change to the email address associated with your account.
          </p>
        </div>

        <div className="mb-5 rounded-lg border border-slate-800 bg-slate-900/50 p-4">
          <p className="text-xs text-slate-500">Current Email</p>
          <p className="mt-1 break-all text-sm font-medium text-white">
            {user.email}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {user.emailVerified
              ? "Your current email is verified."
              : "Your current email has not been verified."}
          </p>
        </div>

        <form onSubmit={handleEmailUpdate} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              New Email Address
            </label>
            <input
              type="email"
              value={newEmail}
              onChange={(event) => setNewEmail(event.target.value)}
              placeholder="Enter your new email address"
              className="app-input w-full"
              required
            />
          </div>

          {emailError && (
            <p role="alert" className="text-sm text-red-400">
              {emailError}
            </p>
          )}

          {emailMessage && (
            <p role="status" className="text-sm text-green-400">
              {emailMessage}
            </p>
          )}

          <div className="flex justify-end border-t border-slate-800 pt-5">
            <button
              type="submit"
              disabled={emailLoading}
              className="app-button-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              {emailLoading ? "Sending..." : "Request Email Change"}
            </button>
          </div>
        </form>
      </section>

      {/* Password Settings */}
      <section className="app-card p-5 sm:p-6">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-white">
            Change Password
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Choose a strong password to protect your account.
          </p>
        </div>

        <form onSubmit={handlePasswordUpdate} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Current Password
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              placeholder="Enter current password"
              autoComplete="current-password"
              className="app-input w-full"
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              New Password
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder="Enter new password"
              autoComplete="new-password"
              minLength={8}
              className="app-input w-full"
              required
            />
            <p className="mt-2 text-xs text-slate-500">
              Use at least 8 characters.
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Confirm New Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Confirm new password"
              autoComplete="new-password"
              minLength={8}
              className="app-input w-full"
              required
            />
          </div>

          {passwordError && (
            <p role="alert" className="text-sm text-red-400">
              {passwordError}
            </p>
          )}

          {passwordMessage && (
            <p role="status" className="text-sm text-green-400">
              {passwordMessage}
            </p>
          )}

          <div className="flex justify-end border-t border-slate-800 pt-5">
            <button
              type="submit"
              disabled={passwordLoading}
              className="app-button-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              {passwordLoading ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
