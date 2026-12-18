import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_AUTH_URL ?? "http://localhost:5000",
  fetchOptions: { credentials: "include" },
  plugins: [
    // Separate client/server projects: declare the extra user fields manually
    inferAdditionalFields({
      user: {
        role: { type: "string", required: false, input: false },
      },
    }),
  ],
});

export const { useSession, signIn, signUp, signOut } = authClient;