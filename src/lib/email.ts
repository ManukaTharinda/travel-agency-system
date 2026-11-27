
import { Resend } from "resend";

type PasswordResetEmailProps = {
  to: string;
  url: string;
};

type EmailVerificationProps = {
  to: string;
  url: string;
};

type AgencyInvitationEmailProps = {
  to: string;
  url: string;
  agencyName: string;
  inviterName: string;
  role: "ADMIN" | "STAFF";
};

// Escape HTML values before inserting them into email templates
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// Shared Resend email client
function getResendClient() {
  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.RESEND_FROM_EMAIL;

  if (!apiKey || !fromEmail) {
    throw new Error("Resend email configuration is missing.");
  }

  return {
    resend: new Resend(apiKey),
    fromEmail,
  };
}

// Send password reset email
export async function sendPasswordResetEmail({
  to,
  url,
}: PasswordResetEmailProps) {
  const { resend, fromEmail } = getResendClient();

  const safeUrl = escapeHtml(url);

  const { error } = await resend.emails.send({
    from: fromEmail,
    to,
    subject: "Reset Your Travel Agency System Password",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 30px; color: #1e293b;">
        <h2>Password Reset Request</h2>

        <p>We received a request to reset your password.</p>

        <p>Click the button below to create a new password:</p>

        <a
          href="${safeUrl}"
          style="display: inline-block; padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px;"
        >
          Reset Password
        </a>

        <p>If you did not request this, you can safely ignore this email.</p>

        <p style="font-size: 12px; color: #64748b;">
          This is an automated email. Please do not reply.
        </p>
      </div>
    `,
  });

  if (error) {
    throw new Error(error.message);
  }
}

// Send email verification email
export async function sendEmailVerificationEmail({
  to,
  url,
}: EmailVerificationProps) {
  const { resend, fromEmail } = getResendClient();

  const safeUrl = escapeHtml(url);

  const { error } = await resend.emails.send({
    from: fromEmail,
    to,
    subject: "Verify Your Travel Agency System Email",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 30px; color: #1e293b;">
        <h2>Verify Your Email Address</h2>

        <p>We received a request to verify your email address
        for your Travel Agency Management System account.</p>

        <p>Click the button below to verify your email address:</p>

        <a
          href="${safeUrl}"
          style="display: inline-block; padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px;"
        >
          Verify Email Address
        </a>

        <p>If you did not request this verification, you can safely ignore this email.</p>

        <p style="font-size: 12px; color: #64748b;">
          This is an automated email. Please do not reply.
        </p>
      </div>
    `,
  });

  if (error) {
    throw new Error(error.message);
  }
}

// Send agency invitation email
export async function sendAgencyInvitationEmail({
  to,
  url,
  agencyName,
  inviterName,
  role,
}: AgencyInvitationEmailProps) {
  const { resend, fromEmail } = getResendClient();

  const safeUrl = escapeHtml(url);
  const safeAgencyName = escapeHtml(agencyName);
  const safeInviterName = escapeHtml(inviterName);
  const safeRole = escapeHtml(role);

  const { error } = await resend.emails.send({
    from: fromEmail,
    to,
    subject: `Invitation to join ${agencyName}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 30px; color: #1e293b;">
        <h2>You're Invited!</h2>

        <p>
          <strong>${safeInviterName}</strong> has invited you to join
          <strong>${safeAgencyName}</strong> on the Travel Agency Management System.
        </p>

        <p>Your assigned agency role will be <strong>${safeRole}</strong>.</p>

        <p>Click the button below to review and accept your invitation:</p>

        <a
          href="${safeUrl}"
          style="display: inline-block; padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px;"
        >
          Accept Invitation
        </a>

        <p>This invitation expires in 7 days.</p>

        <p>
          If you were not expecting this invitation, you can safely ignore this email.
        </p>

        <p style="font-size: 12px; color: #64748b;">
          This is an automated email. Please do not reply.
        </p>
      </div>
    `,
  });

  if (error) {
    throw new Error(error.message);
  }
}
