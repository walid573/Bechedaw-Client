import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";

// Browser auth calls always target same-origin `/api/auth/*`; Next.js proxies
// those requests to the Express backend so the Better Auth session cookie is
// hosted on the frontend origin (readable by Next.js server proxies too).
// The env value is only an SSR fallback and should be the frontend origin.
const authBaseURL =
  typeof window !== "undefined"
    ? window.location.origin
    : (process.env.NEXT_PUBLIC_AUTH_URL ?? "http://localhost:3000");

export const authClient = createAuthClient({
  baseURL: authBaseURL,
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
