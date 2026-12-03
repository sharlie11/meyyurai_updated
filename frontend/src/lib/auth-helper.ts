import { supabase } from "@/integrations/supabase/client";
import type { User } from "@supabase/supabase-js";

export type ActiveUser = {
  id: string;
  email: string;
  phone?: string;
  auth_provider?: string;
  created_at?: string;
  user_metadata?: {
    full_name?: string;
    name?: string;
    phone?: string;
    phone_number?: string;
    avatar_url?: string;
    picture?: string;
  };
  app_metadata?: {
    provider?: string;
    providers?: string[];
  };
};

export interface UserProfileRecord {
  id: string;
  full_name: string | null;
  email: string | null;
  phone_number: string | null;
  profile_picture: string | null;
  auth_provider: string;
  created_at: string;
  updated_at: string;
}

export interface PasswordStrength {
  score: number; // 0 to 4
  label: "Too Weak" | "Weak" | "Fair" | "Good" | "Strong";
  color: string;
  checks: {
    minLength: boolean;
    hasUpper: boolean;
    hasLower: boolean;
    hasNumber: boolean;
    hasSpecial: boolean;
  };
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function generateSecureUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function evaluatePasswordStrength(password: string): PasswordStrength {
  const minLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);

  const checks = { minLength, hasUpper, hasLower, hasNumber, hasSpecial };
  const passedCount = Object.values(checks).filter(Boolean).length;

  if (password.length === 0) {
    return { score: 0, label: "Too Weak", color: "bg-muted", checks };
  }
  if (password.length < 6 || passedCount <= 1) {
    return { score: 1, label: "Weak", color: "bg-destructive", checks };
  }
  if (password.length < 8 || passedCount <= 2) {
    return { score: 2, label: "Fair", color: "bg-amber-500", checks };
  }
  if (passedCount <= 4) {
    return { score: 3, label: "Good", color: "bg-blue-500", checks };
  }
  return { score: 4, label: "Strong", color: "bg-emerald-500", checks };
}

export function normalizeAuthUser(user: User): ActiveUser {
  const provider =
    (user.app_metadata?.provider as string | undefined) ||
    (user.user_metadata?.auth_provider as string | undefined) ||
    "email";
  const phone =
    (user.phone as string | undefined) ||
    (user.user_metadata?.phone_number as string | undefined) ||
    (user.user_metadata?.phone as string | undefined) ||
    undefined;
  const fullName =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined) ||
    undefined;
  const avatarUrl =
    (user.user_metadata?.avatar_url as string | undefined) ||
    (user.user_metadata?.picture as string | undefined) ||
    undefined;

  return {
    id: user.id,
    email: (user.email || "").toLowerCase(),
    phone,
    auth_provider: provider,
    created_at: user.created_at,
    user_metadata: {
      full_name: fullName,
      name: fullName,
      phone,
      phone_number: phone,
      avatar_url: avatarUrl,
      picture: avatarUrl,
    },
    app_metadata: {
      provider,
      providers: (user.app_metadata?.providers as string[] | undefined) || [
        provider,
      ],
    },
  };
}

export function setActiveUser(user: ActiveUser | null) {
  if (typeof localStorage === "undefined") return;
  if (user) {
    // Store non-sensitive display metadata only (never store credentials/passwords)
    localStorage.setItem("meyyurai_active_user", JSON.stringify(user));
  } else {
    localStorage.removeItem("meyyurai_active_user");
    localStorage.removeItem("meyyurai_local_users");
  }
}

export async function getCurrentUser(): Promise<ActiveUser | null> {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    let session = sessionData?.session;

    if (!session) {
      setActiveUser(null);
      return null;
    }

    if (session.expires_at && session.expires_at * 1000 < Date.now() + 30_000) {
      const { data: refreshed } = await supabase.auth.refreshSession();
      if (refreshed?.session) {
        session = refreshed.session;
      }
    }

    // Verify user against Supabase Auth when online; tolerate transient network hiccups if JWT is valid
    const { data: userData, error: userErr } = await supabase.auth.getUser();
    if (userErr && userErr.status === 401) {
      await supabase.auth.signOut({ scope: "local" }).catch(() => {});
      setActiveUser(null);
      return null;
    }

    const authUser = userData?.user || session.user;
    if (!authUser) {
      setActiveUser(null);
      return null;
    }

    const normalized = normalizeAuthUser(authUser);
    setActiveUser(normalized);
    return normalized;
  } catch {
    return null;
  }
}

export async function getAuthSessionContext(): Promise<{
  userId: string;
  headers: Record<string, string>;
  isSupabaseSession: boolean;
} | null> {
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    let session = sessionData?.session;
    if (session?.expires_at && session.expires_at * 1000 < Date.now() + 30_000) {
      const refreshed = await supabase.auth.refreshSession();
      if (refreshed.data?.session) {
        session = refreshed.data.session;
      }
    }
    if (session?.access_token && session.user?.id) {
      return {
        userId: session.user.id,
        headers: { Authorization: `Bearer ${session.access_token}` },
        isSupabaseSession: true,
      };
    }
  } catch {
    // No active Supabase session
  }
  return null;
}

export async function signOutUser(): Promise<void> {
  try {
    await supabase.auth.signOut({ scope: "local" });
  } catch {
    // Ignore transient network failures during local session clear
  }
  setActiveUser(null);
}

function isMissingRelationError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  return (
    err.code === "PGRST205" ||
    err.code === "42P01" ||
    Boolean(err.message?.includes("Could not find the table"))
  );
}

/**
 * Ensures each authenticated user has exactly one profile record in public.user_profiles
 * (and legacy public.profiles) without overwriting user edits or creating duplicates.
 */
export async function syncUserProfile(
  user: ActiveUser
): Promise<UserProfileRecord | null> {
  if (!user.id || !UUID_REGEX.test(user.id)) {
    return null;
  }

  const email = (user.email || "").trim().toLowerCase() || null;
  const metaName =
    user.user_metadata?.full_name?.trim() ||
    user.user_metadata?.name?.trim() ||
    (email ? email.split("@")[0] : "Meyyurai User");
  const metaPhone =
    user.phone?.trim() ||
    user.user_metadata?.phone_number?.trim() ||
    user.user_metadata?.phone?.trim() ||
    null;
  const metaPicture =
    user.user_metadata?.avatar_url?.trim() ||
    user.user_metadata?.picture?.trim() ||
    null;
  const provider =
    user.auth_provider || user.app_metadata?.provider || "email";
  const nowIso = new Date().toISOString();

  // 1. Primary table: public.user_profiles
  try {
    const { data: existing, error: selErr } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    if (!selErr) {
      if (!existing) {
        const { data: inserted, error: upErr } = await supabase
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

        if (!upErr && inserted) {
          await syncLegacyProfile(user.id, {
            full_name: inserted.full_name,
            email: inserted.email,
            phone_number: inserted.phone_number,
            avatar_url: inserted.profile_picture,
          });
          return inserted;
        }
      } else {
        // Subsequent login (e.g. repeated Google login): preserve user-customized name/phone
        const nextFullName = existing.full_name?.trim() ? existing.full_name : metaName;
        const nextPhone = existing.phone_number?.trim()
          ? existing.phone_number
          : metaPhone;
        const nextPicture = metaPicture || existing.profile_picture;

        const { data: updated } = await supabase
          .from("user_profiles")
          .update({
            email: email || existing.email,
            full_name: nextFullName,
            phone_number: nextPhone,
            profile_picture: nextPicture,
            auth_provider: provider || existing.auth_provider,
            updated_at: nowIso,
          })
          .eq("id", user.id)
          .select("*")
          .maybeSingle();

        const resolved = updated || existing;
        await syncLegacyProfile(user.id, {
          full_name: resolved.full_name,
          email: resolved.email,
          phone_number: resolved.phone_number,
          avatar_url: resolved.profile_picture,
        });
        return resolved;
      }
    } else if (!isMissingRelationError(selErr)) {
      console.warn("[syncUserProfile] user_profiles check warning:", selErr.message);
    }
  } catch {
    // Non-blocking fallback below
  }

  // 2. Legacy / pre-migration fallback: public.profiles
  const legacy = await syncLegacyProfile(user.id, {
    full_name: metaName,
    email,
    phone_number: metaPhone,
    avatar_url: metaPicture,
  });

  if (legacy) {
    return {
      id: user.id,
      full_name: legacy.full_name ?? metaName,
      email: legacy.email ?? email,
      phone_number: legacy.phone_number ?? metaPhone,
      profile_picture: legacy.avatar_url ?? metaPicture,
      auth_provider: provider,
      created_at: legacy.created_at || user.created_at || nowIso,
      updated_at: legacy.updated_at || nowIso,
    };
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

async function syncLegacyProfile(
  userId: string,
  fields: {
    full_name?: string | null;
    email?: string | null;
    phone_number?: string | null;
    avatar_url?: string | null;
  }
) {
  try {
    const { data: existing } = await supabase
      .from("profiles")
      .select("id, full_name, email, phone_number, avatar_url, created_at, updated_at")
      .eq("id", userId)
      .maybeSingle();

    if (!existing) {
      const { data: inserted } = await supabase
        .from("profiles")
        .upsert(
          {
            id: userId,
            full_name: fields.full_name ?? null,
            email: fields.email ?? null,
            phone_number: fields.phone_number ?? null,
            avatar_url: fields.avatar_url ?? null,
            preferred_language: "English",
            onboarded: true,
          },
          { onConflict: "id" }
        )
        .select("id, full_name, email, phone_number, avatar_url, created_at, updated_at")
        .maybeSingle();
      return inserted || null;
    }

    const { data: updated } = await supabase
      .from("profiles")
      .update({
        full_name: existing.full_name || fields.full_name || null,
        email: existing.email || fields.email || null,
        phone_number: existing.phone_number || fields.phone_number || null,
        avatar_url: fields.avatar_url || existing.avatar_url || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)
      .select("id, full_name, email, phone_number, avatar_url, created_at, updated_at")
      .maybeSingle();
    return updated || existing;
  } catch {
    return null;
  }
}

export async function getUserProfile(
  activeUser?: ActiveUser | null
): Promise<UserProfileRecord | null> {
  const user = activeUser ?? (await getCurrentUser());
  if (!user?.id) return null;

  const nowIso = new Date().toISOString();
  const provider =
    user.auth_provider || user.app_metadata?.provider || "email";

  try {
    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();
    if (!error && data) {
      return data;
    }
  } catch {
    // Fallback to profiles
  }

  try {
    const { data: legacy } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();
    if (legacy) {
      return {
        id: user.id,
        full_name:
          legacy.full_name ||
          user.user_metadata?.full_name ||
          (user.email ? user.email.split("@")[0] : "Meyyurai User"),
        email: legacy.email || user.email || null,
        phone_number:
          legacy.phone_number ||
          user.phone ||
          user.user_metadata?.phone_number ||
          null,
        profile_picture:
          legacy.avatar_url || user.user_metadata?.avatar_url || null,
        auth_provider: provider,
        created_at: legacy.created_at || user.created_at || nowIso,
        updated_at: legacy.updated_at || nowIso,
      };
    }
  } catch {
    // Fallback to auth metadata
  }

  return syncUserProfile(user);
}

export async function updateUserProfile(
  userId: string,
  updates: { full_name: string; phone_number: string | null }
): Promise<{ profile: UserProfileRecord | null; error?: string }> {
  const cleanName = updates.full_name.trim();
  const cleanPhone = updates.phone_number?.trim() || null;
  const nowIso = new Date().toISOString();

  // Keep Supabase Auth metadata synchronized for immediate cross-session restore
  const { data: authUpdated, error: authErr } = await supabase.auth.updateUser({
    data: {
      full_name: cleanName,
      phone_number: cleanPhone,
      phone: cleanPhone,
    },
  });

  if (authErr) {
    return { profile: null, error: authErr.message };
  }

  const email = authUpdated.user?.email?.toLowerCase() || null;
  const provider =
    (authUpdated.user?.app_metadata?.provider as string | undefined) || "email";
  const avatar =
    (authUpdated.user?.user_metadata?.avatar_url as string | undefined) ||
    (authUpdated.user?.user_metadata?.picture as string | undefined) ||
    null;

  let savedProfile: UserProfileRecord | null = null;

  // Update public.user_profiles
  const { data: upData, error: upErr } = await supabase
    .from("user_profiles")
    .upsert(
      {
        id: userId,
        full_name: cleanName,
        email,
        phone_number: cleanPhone,
        profile_picture: avatar,
        auth_provider: provider,
        updated_at: nowIso,
      },
      { onConflict: "id" }
    )
    .select("*")
    .maybeSingle();

  if (!upErr && upData) {
    savedProfile = upData;
  } else if (upErr && !isMissingRelationError(upErr)) {
    return { profile: null, error: upErr.message };
  }

  // Update legacy public.profiles
  const { error: legacyErr } = await supabase.from("profiles").upsert(
    {
      id: userId,
      full_name: cleanName,
      email,
      phone_number: cleanPhone,
      avatar_url: avatar,
      updated_at: nowIso,
    },
    { onConflict: "id" }
  );

  if (legacyErr && !savedProfile && !isMissingRelationError(legacyErr)) {
    return { profile: null, error: legacyErr.message };
  }

  if (authUpdated.user) {
    setActiveUser(normalizeAuthUser(authUpdated.user));
  }

  return {
    profile: savedProfile || (await getUserProfile()),
  };
}
