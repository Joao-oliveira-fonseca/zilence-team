import { supabase } from "@/integrations/supabase/client";

// Google sign-in goes straight through Supabase Auth (no Lovable OAuth broker),
// so it works on any host listed in Auth Redirect URLs (preview, Vercel).
export async function signInWithGoogle() {
  return supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${window.location.origin}/auth` },
  });
}

// Reads an OAuth error returned to /auth in the query string or hash.
export function readOAuthError(): string | null {
  if (typeof window === "undefined") return null;
  const q = new URLSearchParams(window.location.search);
  const h = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  return q.get("error_description") ?? h.get("error_description") ?? q.get("error") ?? h.get("error");
}
