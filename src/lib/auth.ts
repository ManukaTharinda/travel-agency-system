
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";

import { prisma } from "@/lib/prisma";

import {
  sendPasswordResetEmail,
  sendEmailVerificationEmail,
} from "@/lib/email";

const authSecret = process.env.BETTER_AUTH_SECRET;
const authUrl = process.env.BETTER_AUTH_URL;

if (!authSecret) {
  throw new Error("BETTER_AUTH_SECRET is not configured");
}

if (!authUrl) {
  throw new Error("BETTER_AUTH_URL is not configured");
}

export const auth = betterAuth({
  secret: authSecret,
  baseURL: authUrl,

  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),

  // Email and password authentication
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    revokeSessionsOnPasswordReset: true,

    sendResetPassword: async ({ user, url }) => {
      void sendPasswordResetEmail({
        to: user.email,
        url,
      }).catch((error) => {
        console.error("Password reset email failed:", error);
      });
    },

    // Clear the temporary-password requirement after a successful reset.
    onPasswordReset: async ({ user }) => {
      await prisma.user.update({
        where: {
          id: user.id,
        },
        data: {
          mustChangePassword: false,
        },
      });
    },
  },

  // User account settings
  user: {
    changeEmail: {
      enabled: true,
      updateEmailWithoutVerification: false,
    },
  },

  // Email verification
  emailVerification: {
    sendVerificationEmail: async ({ user, url }) => {
      void sendEmailVerificationEmail({
        to: user.email,
        url,
      }).catch((error) => {
        console.error("Email verification failed:", error);
      });
    },
  },
});
