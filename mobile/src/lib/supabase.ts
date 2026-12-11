import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, type User } from "@supabase/supabase-js";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";

WebBrowser.maybeCompleteAuthSession();

const SUPABASE_URL =
  process.env.EXPO_PUBLIC_SUPABASE_URL ||
  "https://fynfbbuxafzdqmitetfq.supabase.co";
const SUPABASE_ANON_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
  "sb_publishable_k0zGHSGxlVZw6v09hOZUeA_wKSfySTS";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    flowType: "pkce",
    storage: Platform.OS === "web" ? undefined : AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: Platform.OS === "web",
  },
});

export interface MobileUserProfile {
  id: string;
  full_name: string | null;
  email: string | null;
  phone_number: string | null;
  profile_picture: string | null;
  auth_provider: string;
  created_at: string;
  updated_at: string;
}

export async function syncMobileUserProfile(
  user: User
): Promise<MobileUserProfile | null> {
  const email = (user.email || "").trim().toLowerCase() || null;
  const metaName =
    (user.user_metadata?.full_name as string | undefined)?.trim() ||
    (user.user_metadata?.name as string | undefined)?.trim() ||
    (email ? email.split("@")[0] : "Meyyurai User");
  const metaPhone =
    (user.phone as string | undefined)?.trim() ||
    (user.user_metadata?.phone_number as string | undefined)?.trim() ||
    (user.user_metadata?.phone as string | undefined)?.trim() ||
    null;
  const metaPicture =
    (user.user_metadata?.avatar_url as string | undefined)?.trim() ||
    (user.user_metadata?.picture as string | undefined)?.trim() ||
    null;
  const provider =
    (user.app_metadata?.provider as string | undefined) ||
    (user.user_metadata?.auth_provider as string | undefined) ||
    "email";
  const nowIso = new Date().toISOString();

  try {
    const { data: existing, error } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    if (!error) {
      if (!existing) {
        const { data: inserted } = await supabase
          .from("user_profiles")
          .upsert(
            {
              id: user.id,
              full_name: metaName,
              email,
              phone_number: metaPhone,
              profile_picture: metaPicture,
              auth_provider: provider,
              created_at: user.created_at || nowIso,
              updated_at: nowIso,
            },
            { onConflict: "id" }
          )
          .select("*")
          .maybeSingle();
        if (inserted) return inserted as MobileUserProfile;
      } else {
        const { data: updated } = await supabase
          .from("user_profiles")
          .update({
            email: email || existing.email,
            full_name: existing.full_name || metaName,
            phone_number: existing.phone_number || metaPhone,
            profile_picture: metaPicture || existing.profile_picture,
            auth_provider: provider || existing.auth_provider,
            updated_at: nowIso,
          })
          .eq("id", user.id)
          .select("*")
          .maybeSingle();
        return (updated || existing) as MobileUserProfile;
      }
    }
  } catch {
    // Fall back cleanly to profiles below
  }

  try {
    const { data: leg } = await supabase
      .from("profiles")
      .upsert(
        {
          id: user.id,
          full_name: metaName,
          email,
          phone_number: metaPhone,
          avatar_url: metaPicture,
          onboarded: true,
          updated_at: nowIso,
        },
        { onConflict: "id" }
      )
      .select("*")
      .maybeSingle();

    if (leg) {
      return {
        id: user.id,
        full_name: leg.full_name ?? metaName,
        email: leg.email ?? email,
        phone_number: leg.phone_number ?? metaPhone,
        profile_picture: leg.avatar_url ?? metaPicture,
        auth_provider: provider,
        created_at: leg.created_at || user.created_at || nowIso,
        updated_at: leg.updated_at || nowIso,
      };
    }
  } catch {
    // Return synthesized profile
  }

  return {
    id: user.id,
    full_name: metaName,
    email,
    phone_number: metaPhone,
    profile_picture: metaPicture,
    auth_provider: provider,
    created_at: user.created_at || nowIso,
    updated_at: nowIso,
  };
}

export async function signInWithGoogleMobile(): Promise<{
  ok: boolean;
  error?: string;
}> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    try {
      const probe = await fetch(`${SUPABASE_URL}/auth/v1/settings`, {
        headers: { apikey: SUPABASE_ANON_KEY },
        signal: controller.signal,
      });
      const ct = probe.headers.get("content-type") || "";
      if (probe.status === 403 || !ct.includes("application/json")) {
        return {
          ok: false,
          error:
            "Access to supabase.co is blocked on this network/ISP (Cloudflare filter). Switch Wi-Fi/mobile data or use Email & Password.",
        };
      }
    } catch {
      return {
        ok: false,
        error:
          "Cannot reach supabase.co from this network to start Google Sign-In. Check connectivity, switch networks, or use Email & Password.",
      };
    } finally {
      clearTimeout(timer);
    }

    const redirectTo = Linking.createURL("auth/callback");
    if (/169\.254\.\d+\.\d+/.test(redirectTo)) {
      return {
        ok: false,
        error:
          "Expo generated a link-local 169.254.x.x redirect URL, which Cloudflare blocks. Ensure your phone and PC share the active Wi-Fi IP or use Email & Password.",
      };
    }
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo,
        skipBrowserRedirect: true,
        queryParams: {
          prompt: "select_account",
          access_type: "offline",
        },
      },
    });

    if (error || !data?.url) {
      return {
        ok: false,
        error: error?.message || "Could not start Google OAuth flow.",
      };
    }

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (result.type === "cancel" || result.type === "dismiss") {
      return { ok: false, error: "Google sign-in was cancelled." };
    }
    if (result.type !== "success" || !result.url) {
      return { ok: false, error: "Google sign-in did not complete." };
    }

    const parsedUrl = new URL(result.url);
    const hashParams = new URLSearchParams(
      parsedUrl.hash.startsWith("#") ? parsedUrl.hash.slice(1) : parsedUrl.hash
    );

    const errDesc =
      parsedUrl.searchParams.get("error_description") ||
      hashParams.get("error_description") ||
      parsedUrl.searchParams.get("error") ||
      hashParams.get("error");
    if (errDesc) {
      return { ok: false, error: errDesc };
    }

    const code = parsedUrl.searchParams.get("code");
    if (code) {
      const { data: ex, error: exErr } =
        await supabase.auth.exchangeCodeForSession(code);
      if (exErr) return { ok: false, error: exErr.message };
      if (ex.user) await syncMobileUserProfile(ex.user);
      return { ok: true };
    }

    const accessToken = hashParams.get("access_token");
    const refreshToken = hashParams.get("refresh_token");
    if (accessToken && refreshToken) {
      const { data: sess, error: sessErr } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      });
      if (sessErr) return { ok: false, error: sessErr.message };
      if (sess.user) await syncMobileUserProfile(sess.user);
      return { ok: true };
    }

    return { ok: false, error: "No session tokens returned from Google." };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Unexpected Google authentication error.",
    };
  }
}
