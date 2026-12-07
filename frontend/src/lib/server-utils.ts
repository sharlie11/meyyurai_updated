// src/lib/server-utils.ts
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/integrations/supabase/types";

function readServerEnvFallback(key: string): string {
  const fromProcess = process.env[key]?.trim();
  if (fromProcess) return fromProcess;

  const candidates = [
    path.resolve(process.cwd(), ".env"),
    path.resolve(process.cwd(), "../.env"),
  ];
  for (const envPath of candidates) {
    try {
      if (!fs.existsSync(envPath)) continue;
      const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
      for (const line of lines) {
        if (!line || line.trim().startsWith("#")) continue;
        const eqIdx = line.indexOf("=");
        if (eqIdx <= 0) continue;
        if (line.slice(0, eqIdx).trim() === key) {
          return line.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
        }
      }
    } catch {
      // Ignore unreadable env path
    }
  }
  return "";
}

// In-memory Rate Limiting Store
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

/**
 * Standard CORS and JSON Headers
 */
export const JSON_HEADERS = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Meyyurai-User-Id",
};

/**
 * Gets the encryption secret key from environment or default pepper
 */
export function getEncryptionSecret(): string {
  return process.env.ENCRYPTION_SECRET ?? "meyyurai_default_encryption_secret_key_2026";
}

/**
 * Extracts Client IP address from request headers
 */
export function getClientIp(request: Request): string {
  const xForwardedFor = request.headers.get("x-forwarded-for");
  if (xForwardedFor) {
    return xForwardedFor.split(",")[0].trim();
  }
  const xRealIp = request.headers.get("x-real-ip");
  if (xRealIp) {
    return xRealIp.trim();
  }
  return "127.0.0.1";
}

/**
 * Simple in-memory IP Rate Limiter
 * Returns true if rate limited, false otherwise.
 */
export function isRateLimited(ip: string, limit = 60, windowMs = 60000): boolean {
  const now = Date.now();
  const record = rateLimitStore.get(ip);

  if (!record || now > record.resetTime) {
    rateLimitStore.set(ip, {
      count: 1,
      resetTime: now + windowMs,
    });
    return false;
  }

  record.count += 1;
  if (record.count > limit) {
    return true;
  }
  return false;
}

export function hasConfiguredServiceRoleKey(): boolean {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
  return Boolean(
    key &&
      !/your[-_]?supabase|placeholder|changeme/i.test(key) &&
      key.length > 32,
  );
}

/**
 * Instantiates the Supabase client using the Service Role Key when configured,
 * falling back to the publishable key when local placeholder values are present.
 */
export function getServiceRoleClient() {
  const url =
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    "https://fynfbbuxafzdqmitetfq.supabase.co";
  let serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!hasConfiguredServiceRoleKey()) {
    serviceRoleKey =
      process.env.SUPABASE_PUBLISHABLE_KEY ||
      process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
      "sb_publishable_k0zGHSGxlVZw6v09hOZUeA_wKSfySTS";
  }

  return createClient<Database>(url, serviceRoleKey!, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

/**
 * Authenticates the JWT token from request Authorization header
 * and returns the Supabase client initialized with user claims.
 */
export async function authenticateRequest(
  request: Request,
  options: { allowAnonymous?: boolean; allowLocalUserHeader?: boolean } = {},
) {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const publishableKey =
    process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) {
    return {
      userId: null,
      userEmail: null,
      userEmailConfirmed: false,
      supabaseClient: null,
      isLocalSession: false,
      error: new Response(
        JSON.stringify({ error: "Server Configuration Error: Missing Supabase credentials." }),
        { status: 500, headers: JSON_HEADERS },
      ),
    };
  }

  const authHeader = request.headers.get("authorization");
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.replace("Bearer ", "").trim();
    if (token && token !== "null" && token !== "undefined") {
      try {
        const userClient = createClient<Database>(url, publishableKey, {
          global: { headers: { Authorization: `Bearer ${token}` } },
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { data } = await userClient.auth.getUser();
        if (data?.user) {
          return {
            userId: data.user.id,
            userEmail: data.user.email,
            userEmailConfirmed: Boolean(
              data.user.email_confirmed_at || data.user.confirmed_at,
            ),
            supabaseClient: userClient,
            isLocalSession: false,
            error: null,
          };
        }
      } catch (e) {
        // Token validation failed
      }
    }
  }

  if (options.allowLocalUserHeader) {
    const localUserId = request.headers.get("x-meyyurai-user-id")?.trim();
    if (localUserId && /^[0-9a-z_-]{8,64}$/i.test(localUserId)) {
      return {
        userId: localUserId,
        userEmail: null,
        userEmailConfirmed: false,
        supabaseClient: null,
        isLocalSession: true,
        error: null,
      };
    }
  }

  if (options.allowAnonymous) {
    const serviceClient = getServiceRoleClient();
    return {
      userId: null,
      userEmail: null,
      userEmailConfirmed: false,
      supabaseClient: serviceClient,
      isLocalSession: false,
      error: null,
    };
  }

  return {
    userId: null,
    userEmail: null,
    userEmailConfirmed: false,
    supabaseClient: null,
    isLocalSession: false,
    error: new Response(
      JSON.stringify({ error: "Unauthorized: Invalid or missing authentication token." }),
      { status: 401, headers: JSON_HEADERS },
    ),
  };
}

/**
 * Checks if the user is an admin via public.admin_users, public.profiles.role,
 * ADMIN_EMAILS, or verified ADMIN_DOMAINS allowlist.
 */
export async function checkAdminPrivilege(
  userId: string,
  userEmail?: string | null,
  authenticatedClient?: ReturnType<typeof createClient<Database>> | null,
  userEmailConfirmed = true,
): Promise<boolean> {
  if (userEmail && userEmailConfirmed) {
    const cleanEmail = userEmail.trim().toLowerCase();
    const allowlistRaw = readServerEnvFallback("ADMIN_EMAILS");
    if (allowlistRaw) {
      const allowed = allowlistRaw
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      if (allowed.includes(cleanEmail)) {
        return true;
      }
    }

    const allowedDomainsRaw = readServerEnvFallback("ADMIN_DOMAINS");
    if (allowedDomainsRaw && cleanEmail.includes("@")) {
      const emailDomain = cleanEmail.split("@").pop() || "";
      const allowedDomains = allowedDomainsRaw
        .split(",")
        .map((s) => s.trim().toLowerCase().replace(/^@/, ""))
        .filter(Boolean);
      if (allowedDomains.includes(emailDomain)) {
        return true;
      }
    }
  }

  const client =
    hasConfiguredServiceRoleKey() || !authenticatedClient
      ? getServiceRoleClient()
      : authenticatedClient;

  const { data: adminRow, error: adminErr } = await client
    .from("admin_users")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  if (!adminErr && adminRow?.role === "admin") {
    return true;
  }

  const { data: profileRow } = await client
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  return profileRow?.role === "admin";
}

/**
 * Creates an audit log entry in public.activity_logs
 */
export async function createAuditLog(options: {
  userId: string | null;
  action: string;
  request: Request;
  deviceInfo?: Record<string, unknown>;
}) {
  try {
    const serviceClient = getServiceRoleClient();
    const ipAddress = getClientIp(options.request);
    const userAgent = options.request.headers.get("user-agent") ?? "Unknown Device";
    const deviceInfo = (options.deviceInfo ?? { user_agent: userAgent }) as Json;

    await serviceClient.from("activity_logs").insert({
      user_id: options.userId,
      action: options.action,
      ip_address: ipAddress,
      device_info: deviceInfo,
    });
  } catch (err) {
    console.error("Failed to write audit log:", err);
  }
}

/**
 * Encapsulates response creation with JSON format and CORS headers
 */
export function createResponse(
  body: unknown,
  status = 200,
  headers?: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...JSON_HEADERS,
      ...headers,
    },
  });
}
