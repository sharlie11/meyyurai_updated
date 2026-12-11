// src/integrations/supabase/client.ts
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

export const supabaseUrl =
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_SUPABASE_URL) ||
  (typeof process !== "undefined" ? process.env?.VITE_SUPABASE_URL || process.env?.SUPABASE_URL : "") ||
  "https://fynfbbuxafzdqmitetfq.supabase.co";
export const supabaseAnonKey =
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY) ||
  (typeof process !== "undefined" ? process.env?.VITE_SUPABASE_PUBLISHABLE_KEY || process.env?.SUPABASE_PUBLISHABLE_KEY : "") ||
  "sb_publishable_k0zGHSGxlVZw6v09hOZUeA_wKSfySTS";

if (!supabaseUrl || !supabaseAnonKey) {
  // Silent fallback to avoid unhandled exceptions when DB offline
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    flowType: "pkce",
    detectSessionInUrl: true,
    persistSession: true,
    autoRefreshToken: true,
  },
});

export function getLocalhostUrlIfLinkLocal(): string | null {
  if (typeof window === "undefined") return null;
  if (!/^169\.254\.\d+\.\d+$/.test(window.location.hostname)) return null;
  const port = window.location.port ? `:${window.location.port}` : "";
  return `${window.location.protocol}//localhost${port}${window.location.pathname}${window.location.search}${window.location.hash}`;
}

export async function checkSupabaseAuthReachability(): Promise<{
  ok: boolean;
  googleEnabled?: boolean;
  reason?: string;
}> {
  if (
    typeof window !== "undefined" &&
    /^169\.254\.\d+\.\d+$/.test(window.location.hostname)
  ) {
    return {
      ok: false,
      reason:
        "You opened Meyyurai on a Windows link-local address (169.254.x.x), which Cloudflare blocks in OAuth redirects. Open http://localhost:8080 instead.",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/settings`, {
      headers: { apikey: supabaseAnonKey },
      signal: controller.signal,
    });
    const contentType = res.headers.get("content-type") || "";
    if (res.status === 403 || !contentType.includes("application/json")) {
      return {
        ok: false,
        reason:
          "Access to supabase.co is currently blocked by your network/ISP or Cloudflare security filter. Please try another network, allow site cookies/turn off strict tracker blocking, or sign in with Email & Password.",
      };
    }
    if (!res.ok) {
      return {
        ok: false,
        reason: `Authentication server returned status ${res.status}. Please try Email & Password or retry shortly.`,
      };
    }
    const settings = (await res.json()) as { external?: { google?: boolean } };
    if (settings?.external?.google === false) {
      return {
        ok: false,
        googleEnabled: false,
        reason: "Google Sign-In is disabled on the Supabase project.",
      };
    }
    return { ok: true, googleEnabled: true };
  } catch {
    return {
      ok: false,
      reason:
        "Unable to reach supabase.co from this browser (blocked by ISP/Cloudflare filter, CORS/tracker blocker, or offline network). Try switching networks or sign in with Email & Password.",
    };
  } finally {
    clearTimeout(timer);
  }
}
