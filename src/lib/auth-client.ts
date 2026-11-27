
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient();

// Authentication methods
export const {
  signIn,
  signUp,
  signOut,
  useSession,

  // Password reset
  requestPasswordReset,
  resetPassword,

  // User account management
  updateUser,
  changeEmail,
  changePassword,
} = authClient;
