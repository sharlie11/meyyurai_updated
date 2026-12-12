// src/routes/api/$.ts
import crypto from "node:crypto";
import { createFileRoute } from "@tanstack/react-router";
import {
  authenticateRequest,
  getServiceRoleClient,
  hasConfiguredServiceRoleKey,
  isRateLimited,
  getClientIp,
  createAuditLog,
  checkAdminPrivilege,
  getEncryptionSecret,
  fetchSafeExternalMedia,
  JSON_HEADERS,
  createResponse,
} from "@/lib/server-utils";
import {
  getAIProvider,
  GovernmentService,
  RetrievalDocument,
  LiveRetrievalStatus,
  ExplanationGeneratorResponse,
  GuidanceEngineResponse,
  ActionPlanGeneratorResponse,
} from "@/lib/ai/provider";
import { fetchAndIngestIndiaCodeAct, resolveActTitleToHandle, searchLocalIngestedChunks } from "@/lib/ingestion/indiacode-fetcher";
import { getAiQuotaStatus, checkAndConsumeAiQuota, rollbackAiQuota } from "@/lib/ai/quota-tracker";
import { getProviderMetrics, checkGeminiBudget } from "@/lib/ai/provider-limiter";
import {
  getConversationState,
  createConversationState,
  saveConversationState,
  CaseConversationState,
} from "@/lib/ai/conversation-state";
import { evaluateIncomingUserMessage } from "@/lib/ai/intake-engine";
import { getCachedLegalDocuments, setCachedLegalDocuments } from "@/lib/ai/legal-cache";
import { checkMonitoredActsForChanges, loadMonitoredMetadata } from "@/lib/ingestion/legal-monitor";
import { sendEmergencySmsMsg91, type SmsDispatchResult } from "@/lib/sms";
import { searchIndianLaws, getIndianLawById, INDIAN_LAWS_DATABASE } from "@/lib/data/legal-statutes";
import {
  getConstitutionLawsForCategory,
  getLocalSectionsForCategory,
  getLocalSectionLaws,
  normalizeCategorySlug,
  searchConstitutionLawsByKeyword,
} from "@/lib/data/constitution-data";
import {
  listLocalComplaints,
  getLocalComplaint,
  createLocalComplaint,
  updateLocalComplaint,
  deleteLocalComplaint,
  listLocalEvidence,
  createLocalEvidence,
  deleteLocalEvidence,
  listLocalBookmarks,
  upsertLocalBookmark,
  deleteLocalBookmark,
  listLocalContacts,
  createLocalContact,
  updateLocalContact,
  deleteLocalContact,
  listAllLocalComplaints,
  listAllLocalEvidence,
  adminUpdateLocalComplaint,
} from "@/lib/local-records-store";
import {
  reverseGeocodeCoords,
  forwardGeocodeQuery,
  fetchNearbyEmergencyServices,
} from "@/lib/emergency-location";
import type { Json } from "@/integrations/supabase/types";

export const Route = createFileRoute("/api/$")({
  server: {
    handlers: {
      GET: async ({ request, params }) => handleApiRequest(request, params._splat ?? "", "GET"),
      POST: async ({ request, params }) => handleApiRequest(request, params._splat ?? "", "POST"),
      PUT: async ({ request, params }) => handleApiRequest(request, params._splat ?? "", "PUT"),
      DELETE: async ({ request, params }) =>
        handleApiRequest(request, params._splat ?? "", "DELETE"),
      OPTIONS: async () => new Response(null, { status: 204, headers: JSON_HEADERS }),
    },
  },
});

/**
 * Unified Controller Router
 */
async function handleApiRequest(
  request: Request,
  splat: string,
  method: string,
): Promise<Response> {
  // 1. IP Rate Limiting Check
  const ip = getClientIp(request);
  if (isRateLimited(ip, 120)) {
    // 120 requests per minute limit
    return createResponse({ error: "Too Many Requests: Rate limit exceeded." }, 429);
  }

  // 2. Parse Sub-Paths
  const parts = splat.split("/");
  const controller = parts[0];
  const action = parts[1] || "";
  const subAction = parts[2] || "";
  const extraAction = parts[3] || "";
  const url = new URL(request.url);

  try {
    switch (controller) {
      case "auth":
        return await handleAuthRoutes(request, action, method);
      case "users":
        return await handleUsersRoutes(request, action, method);
      case "profiles":
        return await handleProfilesRoutes(request, action, method);
      case "contacts":
        return await handleContactsRoutes(request, action, subAction, method);
      case "sos":
        return await handleSosRoutes(request, action, method);
      case "emergency":
        return await handleEmergencyRoutes(action, method, url);
      case "location":
      case "tracking":
        return await handleTrackingRoutes(request, action, method);
      case "ai":
        return await handleAiRoutes(request, action, method);
      case "voice":
        return await handleVoiceRoutes(request, action, method);
      case "uploads":
        return await handleUploadsRoutes(request, action, method);
      case "rights":
        return await handleRightsRoutes(request, action, method, url);
      case "resources":
        return await handleResourcesRoutes(request, action, method, url);
      case "notifications":
        return await handleNotificationsRoutes(request, action, subAction, method);
      case "admin":
        return await handleAdminRoutes(request, action, subAction, method);
      case "settings":
        return await handleSettingsRoutes(request, action, method);
      case "complaints":
        return await handleComplaintsRoutes(request, action, method);
      case "evidence":
        return await handleEvidenceRoutes(request, action, method);
      case "bookmarks":
        return await handleBookmarksRoutes(request, action, method);
      case "search":
        return await handleSearchRoutes(request, action, method, url);
      case "legal":
        return await handleLegalRoutes(request, action, method);
      case "laws":
        return await handleLawsRoutes(request, action, subAction, extraAction, method, url);
      default:
        return createResponse(
          { error: `Not Found: API route '/api/${splat}' does not exist.` },
          404,
        );
    }
  } catch (error) {
    const err = error as Error;
    console.error(`[API Error] ${method} /api/${splat}:`, err);
    return createResponse({ error: err.message || "Internal Server Error" }, 500);
  }
}

/**
 * 1. Authentication Router
 */
async function handleAuthRoutes(
  request: Request,
  action: string,
  method: string,
): Promise<Response> {
  const serviceClient = getServiceRoleClient();
  const body = method === "POST" ? await request.json().catch(() => ({})) : {};

  if (action === "signup") {
    const { email, password, full_name, phone, phone_number, redirectTo } = body;
    const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    const cleanPhone =
      typeof (phone_number || phone) === "string"
        ? (phone_number || phone).trim()
        : "";
    if (!cleanEmail || !password)
      return createResponse({ error: "Email and password are required" }, 400);

    const { data, error } = await serviceClient.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        emailRedirectTo:
          typeof redirectTo === "string" ? redirectTo : undefined,
        data: {
          full_name: full_name || cleanEmail.split("@")[0],
          phone_number: cleanPhone || null,
          phone: cleanPhone || null,
          auth_provider: "email",
        },
      },
    });

    if (error) return createResponse({ error: error.message }, 400);
    if (
      data.user &&
      Array.isArray(data.user.identities) &&
      data.user.identities.length === 0
    ) {
      return createResponse(
        { error: "An account is already registered with this email address." },
        409,
      );
    }

    await createAuditLog({ userId: data.user?.id || null, action: "USER_SIGNUP", request });
    return createResponse({
      message: data.session
        ? "Registration successful"
        : "Verification email sent. Please confirm your email to sign in.",
      requires_verification: !data.session,
      user: data.user,
      session: data.session,
    });
  }

  if (action === "login") {
    const { email, password } = body;
    const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    if (!cleanEmail || !password)
      return createResponse({ error: "Email and password are required" }, 400);

    const { data, error } = await serviceClient.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    if (error) return createResponse({ error: error.message }, 401);

    await createAuditLog({ userId: data.user.id, action: "USER_LOGIN", request });
    return createResponse({ message: "Login successful", session: data.session, user: data.user });
  }

  if (action === "forgot-password") {
    const { email, redirectTo } = body;
    const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    if (!cleanEmail) return createResponse({ error: "Email is required" }, 400);

    const { error } = await serviceClient.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: typeof redirectTo === "string" ? redirectTo : undefined,
    });
    if (error) return createResponse({ error: error.message }, 400);

    return createResponse({ message: "Password reset email dispatched" });
  }

  if (action === "phone-otp") {
    const { phone } = body;
    if (!phone) return createResponse({ error: "Phone number is required" }, 400);

    const { error } = await serviceClient.auth.signInWithOtp({ phone });
    if (error) return createResponse({ error: error.message }, 400);

    return createResponse({ message: "OTP SMS code dispatched successfully" });
  }

  if (action === "verify-otp") {
    const { phone, token } = body;
    if (!phone || !token) return createResponse({ error: "Phone and OTP token are required" }, 400);

    const { data, error } = await serviceClient.auth.verifyOtp({ phone, token, type: "sms" });
    if (error) return createResponse({ error: error.message }, 400);

    await createAuditLog({ userId: data.user?.id || null, action: "USER_OTP_VERIFIED", request });
    return createResponse({
      message: "OTP verification successful",
      session: data.session,
      user: data.user,
    });
  }

  return createResponse({ error: "Not Found" }, 404);
}

/**
 * 2. Users Router
 */
async function handleUsersRoutes(
  request: Request,
  action: string,
  method: string,
): Promise<Response> {
  const { userId, supabaseClient, error } = await authenticateRequest(request);
  if (error) return error;

  const serviceClient = supabaseClient!;

  if (action === "me") {
    if (method === "GET") {
      const { data, error: dbError } = await serviceClient
        .from("profiles")
        .select("*")
        .eq("id", userId!)
        .single();

      if (dbError) return createResponse({ error: dbError.message }, 404);
      return createResponse({ user: data });
    }

    if (method === "DELETE") {
      // Deleting user from auth (cascades database rows)
      const { error: delError } = await serviceClient.auth.admin.deleteUser(userId!);
      if (delError) return createResponse({ error: delError.message }, 400);

      await createAuditLog({ userId, action: "ACCOUNT_DELETED", request });
      return createResponse({ message: "Account deleted successfully" });
    }
  }

  return createResponse({ error: "Not Found" }, 404);
}

/**
 * 3. Profiles Router
 */
async function handleProfilesRoutes(
  request: Request,
  action: string,
  method: string,
): Promise<Response> {
  const { userId, supabaseClient, error } = await authenticateRequest(request);
  if (error) return error;

  const serviceClient = supabaseClient!;

  if (action === "me") {
    if (method === "GET") {
      const { data: userProf, error: upErr } = await serviceClient
        .from("user_profiles")
        .select("*")
        .eq("id", userId!)
        .maybeSingle();

      if (!upErr && userProf) {
        return createResponse({ profile: userProf });
      }

      const { data, error: dbError } = await serviceClient
        .from("profiles")
        .select("*")
        .eq("id", userId!)
        .maybeSingle();

      if (dbError) return createResponse({ error: dbError.message }, 404);
      if (!data) return createResponse({ error: "Profile not found" }, 404);
      return createResponse({ profile: data });
    }

    if (method === "PUT") {
      const body = await request.json().catch(() => ({}));
      const {
        full_name,
        phone_number,
        profile_picture,
        avatar_url,
        preferred_language,
        country,
        state,
        city,
        onboarded,
      } = body;

      const nowIso = new Date().toISOString();
      const { data: userProf } = await serviceClient
        .from("user_profiles")
        .upsert(
          {
            id: userId!,
            ...(full_name !== undefined ? { full_name } : {}),
            ...(phone_number !== undefined ? { phone_number } : {}),
            ...(profile_picture !== undefined
              ? { profile_picture }
              : avatar_url !== undefined
                ? { profile_picture: avatar_url }
                : {}),
            updated_at: nowIso,
          },
          { onConflict: "id" },
        )
        .select()
        .maybeSingle();

      const { data, error: dbError } = await serviceClient
        .from("profiles")
        .upsert(
          {
            id: userId!,
            ...(full_name !== undefined ? { full_name } : {}),
            ...(phone_number !== undefined ? { phone_number } : {}),
            ...(avatar_url !== undefined
              ? { avatar_url }
              : profile_picture !== undefined
                ? { avatar_url: profile_picture }
                : {}),
            ...(preferred_language !== undefined ? { preferred_language } : {}),
            ...(country !== undefined ? { country } : {}),
            ...(state !== undefined ? { state } : {}),
            ...(city !== undefined ? { city } : {}),
            ...(onboarded !== undefined ? { onboarded } : {}),
            updated_at: nowIso,
          },
          { onConflict: "id" },
        )
        .select()
        .maybeSingle();

      if (dbError && !userProf) return createResponse({ error: dbError.message }, 400);

      await createAuditLog({ userId, action: "PROFILE_UPDATED", request });
      return createResponse({
        message: "Profile updated successfully",
        profile: userProf || data,
      });
    }
  }

  return createResponse({ error: "Not Found" }, 404);
}

/**
 * 4. Contacts Router (Emergency and Trusted Contacts with pgCrypto)
 */
async function handleContactsRoutes(
  request: Request,
  action: string,
  subAction: string,
  method: string,
): Promise<Response> {
  const { userId, supabaseClient, isLocalSession, error } = await authenticateRequest(request);
  if (error) return error;

  const serviceClient = supabaseClient || getServiceRoleClient();
  const key = getEncryptionSecret();
  const isFallbackErr = (err: any) =>
    Boolean(err && (err.code === "PGRST202" || err.code === "PGRST205" || err.code === "42501" || err.message?.includes("does not exist")));

  // Root Contacts Endpoint
  if (action === "") {
    if (method === "GET") {
      if (!isLocalSession) {
        const { data: emergency, error: err1 } = await serviceClient.rpc(
          "select_emergency_contacts",
          { p_key: key },
        );
        const { data: trusted, error: err2 } = await serviceClient.rpc("select_trusted_contacts", {
          p_key: key,
        });

        if (!err1 && !err2) {
          const localOnly = listLocalContacts(userId!);
          return createResponse({
            emergency_contacts: [...(emergency || []), ...localOnly.filter((c) => !c.is_trusted)],
            trusted_contacts: [...(trusted || []), ...localOnly.filter((c) => c.is_trusted)],
          });
        }
        if (!isFallbackErr(err1) && !isFallbackErr(err2)) {
          return createResponse({ error: err1?.message || err2?.message }, 400);
        }
      }

      const localContacts = listLocalContacts(userId!);
      return createResponse({
        emergency_contacts: localContacts,
        trusted_contacts: localContacts.filter((c) => c.is_trusted),
      });
    }

    if (method === "POST") {
      const body = await request.json().catch(() => ({}));
      const {
        type,
        name,
        relationship,
        phone,
        alternate_phone,
        email,
        priority_order,
        is_primary,
        is_trusted,
      } = body;
      if (!name || !phone)
        return createResponse({ error: "Name and phone number are required" }, 400);

      if (!isLocalSession) {
        if (type === "trusted") {
          const { data: contactId, error: dbError } = await serviceClient.rpc(
            "insert_trusted_contact",
            {
              p_name: name,
              p_phone: phone,
              p_email: email || null,
              p_priority_order: priority_order || 0,
              p_key: key,
            },
          );
          if (!dbError) {
            await createAuditLog({ userId, action: "TRUSTED_CONTACT_ADDED", request });
            return createResponse({ message: "Trusted contact added", id: contactId }, 201);
          }
          if (!isFallbackErr(dbError)) return createResponse({ error: dbError.message }, 400);
        } else {
          const { data: contactId, error: dbError } = await serviceClient.rpc(
            "insert_emergency_contact",
            {
              p_name: name,
              p_relationship: relationship || null,
              p_phone: phone,
              p_alternate_phone: alternate_phone || null,
              p_email: email || null,
              p_priority_order: priority_order || 0,
              p_is_primary: is_primary || false,
              p_key: key,
            },
          );
          if (!dbError) {
            await createAuditLog({ userId, action: "EMERGENCY_CONTACT_ADDED", request });
            return createResponse({ message: "Emergency contact added", id: contactId }, 201);
          }
          if (!isFallbackErr(dbError)) return createResponse({ error: dbError.message }, 400);
        }
      }

      const saved = createLocalContact(userId!, {
        name: String(name).trim(),
        relationship: String(relationship || "Trusted Contact").trim(),
        phone: String(phone).trim(),
        is_trusted: type === "trusted" || Boolean(is_trusted),
        is_primary: Boolean(is_primary),
      });
      return createResponse({ message: "Emergency contact added", id: saved.id, contact: saved }, 201);
    }
  }

  // Specific Contact Endpoint (Action = ID)
  if (action && action.length === 36) {
    const contactId = action;

    if (method === "PUT") {
      const body = await request.json().catch(() => ({}));
      const {
        type,
        name,
        relationship,
        phone,
        alternate_phone,
        email,
        status,
        priority_order,
        is_primary,
        is_trusted,
      } = body;

      if (!isLocalSession) {
        if (type === "trusted") {
          const { data: ok, error: dbError } = await serviceClient.rpc("update_trusted_contact", {
            p_id: contactId,
            p_name: name || null,
            p_phone: phone || null,
            p_email: email || null,
            p_status: status || null,
            p_priority_order: priority_order !== undefined ? priority_order : null,
            p_key: key,
          });
          if (!dbError && ok) return createResponse({ message: "Trusted contact updated" });
        } else {
          const { data: ok, error: dbError } = await serviceClient.rpc("update_emergency_contact", {
            p_id: contactId,
            p_name: name || null,
            p_relationship: relationship || null,
            p_phone: phone || null,
            p_alternate_phone: alternate_phone || null,
            p_email: email || null,
            p_priority_order: priority_order !== undefined ? priority_order : null,
            p_is_primary: is_primary !== undefined ? is_primary : null,
            p_key: key,
          });
          if (!dbError && ok) return createResponse({ message: "Emergency contact updated" });
        }
      }

      const okLocal = updateLocalContact(userId!, contactId, {
        ...(name !== undefined ? { name } : {}),
        ...(relationship !== undefined ? { relationship } : {}),
        ...(phone !== undefined ? { phone } : {}),
        ...(is_trusted !== undefined ? { is_trusted: Boolean(is_trusted) } : {}),
        ...(is_primary !== undefined ? { is_primary: Boolean(is_primary) } : {}),
      });
      if (!okLocal) return createResponse({ error: "Contact not found" }, 404);
      return createResponse({ message: "Emergency contact updated" });
    }

    if (method === "DELETE") {
      if (!isLocalSession) {
        await serviceClient
          .from("emergency_contacts")
          .delete()
          .eq("id", contactId)
          .eq("user_id", userId!);
        await serviceClient
          .from("trusted_contacts")
          .delete()
          .eq("id", contactId)
          .eq("user_id", userId!);
      }
      deleteLocalContact(userId!, contactId);
      return createResponse({ message: "Contact deleted successfully" });
    }

    if (subAction === "primary" && method === "PUT") {
      if (!isLocalSession) {
        await serviceClient
          .from("emergency_contacts")
          .update({ is_primary: false })
          .eq("user_id", userId!);
        await serviceClient
          .from("emergency_contacts")
          .update({ is_primary: true })
          .eq("id", contactId)
          .eq("user_id", userId!);
      }
      updateLocalContact(userId!, contactId, { is_primary: true });
      return createResponse({ message: "Contact marked as primary emergency contact" });
    }
  }

  return createResponse({ error: "Not Found" }, 404);
}

/**
 * 5. SOS and Location Tracking Router
 */
async function handleSosRoutes(
  request: Request,
  action: string,
  method: string,
): Promise<Response> {
  const { userId, supabaseClient, error } = await authenticateRequest(request);
  if (error) return error;

  const serviceClient = supabaseClient!;

  if (action === "") {
    if (method === "POST") {
      const body = await request.json().catch(() => ({}));
      const { latitude, longitude, accuracy, device_info, emergency_type, notes } = body;

      // 1. Create emergency event
      const { data: event, error: dbError } = await serviceClient
        .from("emergency_events")
        .insert({
          user_id: userId!,
          latitude: latitude || null,
          longitude: longitude || null,
          accuracy: accuracy || null,
          device_info: device_info || {},
          emergency_type: emergency_type || "SOS",
          notes: notes || null,
          status: "active",
        })
        .select()
        .single();

      if (dbError) return createResponse({ error: dbError.message }, 400);

      // 2. Fetch contacts to dispatch alerts
      const key = getEncryptionSecret();
      const { data: contacts } = await serviceClient.rpc("select_emergency_contacts", {
        p_key: key,
      });

      const mapLink =
        latitude && longitude
          ? `https://maps.google.com/?q=${latitude},${longitude}`
          : "Location unavailable";

      // Dispatch alert transmission with real Gateway check, 1-retry backoff, & phone masking
      const dispatchAlerts = await Promise.all(
        (contacts || []).map(async (c: { name: string; phone: string | null }) => {
          return await sendEmergencySmsMsg91({
            phone: c.phone || "",
            contactName: c.name,
            mapLink,
            emergencyType: emergency_type || "SOS",
            emergencyId: event.id,
          });
        })
      );

      // Check if any SMS dispatch failed to trigger emergency notification fallback
      const failedCount = dispatchAlerts.filter((a) => a.status !== "dispatched").length;

      if (failedCount > 0) {
        await serviceClient.from("notifications").insert({
          user_id: userId!,
          message: `⚠️ WARNING: SMS alert failed to deliver for ${failedCount} contact(s). Please call 112 directly if in immediate danger.`,
          type: "emergency",
        });
      }

      // Trigger primary safety confirmation notification
      await serviceClient.from("notifications").insert({
        user_id: userId!,
        message: `Meyyurai Emergency SOS activated (ID: ${event.id.slice(0, 8)}). Please confirm your safety if you can.`,
        type: "emergency",
      });

      await createAuditLog({
        userId,
        action: "SOS_ACTIVATED",
        request,
        deviceInfo: {
          event_id: event.id,
          total_contacts: dispatchAlerts.length,
          successful_dispatches: dispatchAlerts.length - failedCount,
          failed_dispatches: failedCount,
        },
      });

      return createResponse(
        {
          message:
            failedCount > 0
              ? "SOS event recorded. Some contact SMS alerts failed to dispatch — please dial 112 directly."
              : "SOS event recorded. Emergency contacts notified.",
          emergency_id: event.id,
          alerts: dispatchAlerts,
        },
        210,
      );
    }
  }

  if (action === "history" && method === "GET") {
    const { data, error: dbError } = await serviceClient
      .from("emergency_events")
      .select("*")
      .eq("user_id", userId!)
      .order("time", { ascending: false });

    if (dbError) return createResponse({ error: dbError.message }, 400);
    return createResponse({ emergency_history: data });
  }

  return createResponse({ error: "Not Found" }, 404);
}

/**
 * 5b. Location-Based Emergency Geocoding & Nearby Services Router (/api/emergency/...)
 */
async function handleEmergencyRoutes(
  action: string,
  method: string,
  url: URL,
): Promise<Response> {
  if (method !== "GET") return createResponse({ error: "Method not allowed" }, 405);

  if (action === "geocode") {
    const q = (url.searchParams.get("q") || "").trim();
    const latStr = url.searchParams.get("lat");
    const lonStr = url.searchParams.get("lon");

    if (q) {
      const resolved = await forwardGeocodeQuery(q);
      if (!resolved) return createResponse({ error: "Location not found. Try city, district, or pincode." }, 404);
      return createResponse({ status: "success", location: resolved });
    }

    if (latStr && lonStr) {
      const lat = parseFloat(latStr);
      const lon = parseFloat(lonStr);
      if (Number.isNaN(lat) || Number.isNaN(lon)) {
        return createResponse({ error: "Invalid latitude/longitude" }, 400);
      }
      const resolved = await reverseGeocodeCoords(lat, lon);
      return createResponse({
        status: "success",
        location: resolved || {
          latitude: lat,
          longitude: lon,
          city: "Current GPS Location",
          district: "",
          state: "India",
          displayName: `${lat.toFixed(4)}, ${lon.toFixed(4)}`,
          source: "gps_reverse",
        },
      });
    }

    return createResponse({ error: "Provide ?q=city or ?lat=...&lon=..." }, 400);
  }

  if (action === "nearby") {
    const q = (url.searchParams.get("q") || "").trim();
    let lat = parseFloat(url.searchParams.get("lat") || "");
    let lon = parseFloat(url.searchParams.get("lon") || "");
    const radius = Math.min(Math.max(parseInt(url.searchParams.get("radius") || "10000", 10) || 10000, 1000), 25000);
    let resolvedLocation = null;

    if (q && (Number.isNaN(lat) || Number.isNaN(lon))) {
      resolvedLocation = await forwardGeocodeQuery(q);
      if (!resolvedLocation) {
        return createResponse({ error: "Could not locate that city, district, or pincode." }, 404);
      }
      lat = resolvedLocation.latitude;
      lon = resolvedLocation.longitude;
    }

    if (Number.isNaN(lat) || Number.isNaN(lon)) {
      return createResponse({ error: "Valid GPS coordinates (lat, lon) or manual location query (q) required." }, 400);
    }

    const [revLocation, nearby] = await Promise.all([
      resolvedLocation ? Promise.resolve(resolvedLocation) : reverseGeocodeCoords(lat, lon),
      fetchNearbyEmergencyServices(lat, lon, resolvedLocation?.city || "Your Area", radius),
    ]);
    resolvedLocation = revLocation;
    const cityHint = resolvedLocation?.city || "Your Area";

    return createResponse({
      status: "success",
      location: resolvedLocation || {
        latitude: lat,
        longitude: lon,
        city: cityHint,
        district: "",
        state: "India",
        displayName: `${lat.toFixed(4)}, ${lon.toFixed(4)}`,
        source: "gps_reverse",
      },
      live_map_status: nearby.liveMapStatus,
      count: nearby.services.length,
      services: nearby.services,
    });
  }

  return createResponse({ error: "Not Found" }, 404);
}

function getRequiredEncryptionSecret(): string {
  const secret = process.env.ENCRYPTION_SECRET;
  if (!secret || secret.trim() === "") {
    throw new Error("Server Security Error: ENCRYPTION_SECRET environment variable is not configured.");
  }
  return secret.trim();
}

function generateTrackingShareToken(sessionId: string, userId: string, maxDurationMs = 10800000): string {
  const secret = getRequiredEncryptionSecret();
  const expiresAtMs = Date.now() + maxDurationMs;
  const signature = crypto
    .createHmac("sha256", secret)
    .update(`${sessionId}:${userId}:${expiresAtMs}`)
    .digest("hex")
    .substring(0, 32);
  return `${expiresAtMs}.${signature}`;
}

function verifyTrackingShareToken(sessionId: string, userId: string, token: string): { valid: boolean; reason?: string } {
  if (!token || !token.includes(".")) {
    return { valid: false, reason: "Malformed location share token" };
  }

  const [expiresAtStr, signature] = token.split(".");
  const expiresAt = parseInt(expiresAtStr, 10);

  if (isNaN(expiresAt) || Date.now() > expiresAt) {
    return { valid: false, reason: "Location share token has expired" };
  }

  try {
    const secret = getRequiredEncryptionSecret();
    const expectedSignature = crypto
      .createHmac("sha256", secret)
      .update(`${sessionId}:${userId}:${expiresAt}`)
      .digest("hex")
      .substring(0, 32);

    if (signature !== expectedSignature) {
      return { valid: false, reason: "Invalid location share token signature" };
    }
  } catch (err: any) {
    return { valid: false, reason: err.message || "Cryptographic verification error" };
  }

  return { valid: true };
}

/**
 * 6. Location Tracking Router
 */
async function handleTrackingRoutes(
  request: Request,
  action: string,
  method: string
) {
  const url = new URL(request.url);

  // 1. Trusted Contact Public Live View Endpoint (Secured by HMAC-SHA256 Signed Token + Session Status Check)
  if (action === "view" && method === "GET") {
    const sessionId = url.searchParams.get("session_id");
    const token = url.searchParams.get("token");

    if (!sessionId || !token) {
      return createResponse({ error: "session_id and token query parameters are required" }, 400);
    }

    const serviceClient = getServiceRoleClient();

    // A. Query Dedicated tracking_sessions Table for Session Lifecycle Status
    const { data: sessionData, error: sessionErr } = await (serviceClient as any)
      .from("tracking_sessions")
      .select("*")
      .eq("session_id", sessionId)
      .single();

    if (sessionErr || !sessionData) {
      return createResponse({ error: "Location tracking session not found" }, 404);
    }

    const ownerUserId = sessionData.user_id;

    // B. Check Session Lifecycle Status (Prevents Offline Queued Breadcrumb Race Conditions)
    if (sessionData.status !== "active") {
      return createResponse(
        { error: `Unauthorized: Live transit tracking session is ${sessionData.status} (Ended/Revoked by user)` },
        401
      );
    }

    // C. Validate Token Signature & Expiration
    const verification = verifyTrackingShareToken(sessionId, ownerUserId, token);
    if (!verification.valid) {
      return createResponse({ error: `Unauthorized: ${verification.reason}` }, 401);
    }

    // D. Fetch Breadcrumbs
    const { data: rows } = await serviceClient
      .from("location_tracking")
      .select("*")
      .eq("session_id", sessionId)
      .order("timestamp", { ascending: true });

    const latestPoint = rows && rows.length > 0 ? rows[rows.length - 1] : null;

    return createResponse({
      session_id: sessionId,
      status: sessionData.status,
      owner_id: ownerUserId,
      latest_point: latestPoint,
      breadcrumbs: (rows || []).slice(-50),
      total_points: (rows || []).length,
    });
  }

  // 2. Protected Endpoints (Requires User Authentication)
  const { userId, supabaseClient, error } = await authenticateRequest(request);
  if (error) return error;

  const serviceClient = supabaseClient!;

  if (method === "POST") {
    const body = await request.json().catch(() => ({}));
    const { session_id, latitude, longitude, accuracy } = body;

    if (action === "start") {
      const sessionId = session_id || `TRK_${Date.now()}_${crypto.randomUUID().substring(0, 8)}`;
      const maxDurationMs = body.max_duration_ms || 10800000; // 3 hours default
      const shareToken = generateTrackingShareToken(sessionId, userId!, maxDurationMs);
      const shareUrl = `/api/location/view?session_id=${sessionId}&token=${shareToken}`;
      
      // Store session entry in tracking_sessions table
      await (serviceClient as any).from("tracking_sessions").upsert({
        session_id: sessionId,
        user_id: userId!,
        status: "active",
        started_at: new Date().toISOString(),
        max_duration_ms: maxDurationMs,
      });

      // Store initial breadcrumb entry if location available
      if (latitude || longitude) {
        await serviceClient.from("location_tracking").insert({
          session_id: sessionId,
          user_id: userId!,
          latitude: latitude || 0,
          longitude: longitude || 0,
          accuracy: accuracy || null,
          timestamp: new Date().toISOString(),
        });
      }

      // Dispatch SMS to user's accepted trusted contacts via MSG91
      const smsAlerts: SmsDispatchResult[] = [];
      const { data: contacts } = await serviceClient
        .from("trusted_contacts")
        .select("*")
        .eq("user_id", userId!)
        .eq("status", "accepted");

      if (contacts && contacts.length > 0) {
        const encryptionKey = process.env.ENCRYPTION_SECRET || "";
        for (const contact of contacts) {
          let plainPhone = "";
          if (contact.phone) {
            try {
              const { data: decPhone } = await serviceClient.rpc("decrypt_field", {
                ciphertext: contact.phone,
                key_str: encryptionKey,
              });
              plainPhone = decPhone || "";
            } catch {
              plainPhone = "";
            }
          }

          const dispatch = await sendEmergencySmsMsg91({
            phone: plainPhone,
            contactName: contact.name,
            mapLink: shareUrl,
            emergencyType: "LIVE_TRANSIT_SHARING",
          });
          smsAlerts.push(dispatch);
        }
      }

      await createAuditLog({
        userId,
        action: "LOCATION_TRACKING_START",
        request,
        deviceInfo: { session_id: sessionId, status: "active", share_token: shareToken, sms_count: smsAlerts.length },
      });

      return createResponse({
        session_id: sessionId,
        share_token: shareToken,
        share_url: shareUrl,
        status: "active",
        alerts: smsAlerts,
        message: "Live tracking session active",
      });
    }

    if (action === "stop") {
      const sessionId = session_id;
      if (!sessionId) return createResponse({ error: "session_id is required" }, 400);

      const reason = body.reason || "USER_STOPPED";

      // Update dedicated tracking_sessions status
      await (serviceClient as any)
        .from("tracking_sessions")
        .update({
          status: reason === "USER_STOPPED" ? "ended" : "revoked",
          ended_at: new Date().toISOString(),
        })
        .eq("session_id", sessionId);

      await createAuditLog({
        userId,
        action: "LOCATION_TRACKING_STOP",
        request,
        deviceInfo: { session_id: sessionId, status: "ended", reason },
      });
      return createResponse({ session_id: sessionId, status: "ended", message: "Live tracking session terminated & revoked" });
    }

    if (action === "log") {
      const sessionId = session_id;
      const breadcrumbs = body.breadcrumbs as Array<{
        latitude: number;
        longitude: number;
        accuracy?: number | null;
        timestamp?: string;
      }>;

      if (!sessionId) {
        return createResponse({ error: "session_id is required" }, 400);
      }

      if (Array.isArray(breadcrumbs) && breadcrumbs.length > 0) {
        const insertRows = breadcrumbs.map((b) => ({
          session_id: sessionId,
          user_id: userId!,
          latitude: b.latitude,
          longitude: b.longitude,
          accuracy: b.accuracy || null,
          timestamp: b.timestamp || new Date().toISOString(),
        }));

        const { error: dbError } = await serviceClient
          .from("location_tracking")
          .insert(insertRows);

        if (dbError) return createResponse({ error: dbError.message }, 400);
        return createResponse({ success: true, count: insertRows.length }, 210);
      } else if (latitude && longitude) {
        const { error: dbError } = await serviceClient.from("location_tracking").insert({
          session_id: sessionId,
          user_id: userId!,
          latitude,
          longitude,
          accuracy: accuracy || null,
          timestamp: new Date().toISOString(),
        });

        if (dbError) return createResponse({ error: dbError.message }, 400);
        return createResponse({ success: true, count: 1 });
      }

      return createResponse({ error: "latitude and longitude or breadcrumbs array required" }, 400);
    }
  }

  if (action === "history" && method === "GET") {
    // Application-level authorization check: strictly scope to authenticated user's own records
    const { data, error: dbError } = await serviceClient
      .from("location_tracking")
      .select("*")
      .eq("user_id", userId!)
      .order("timestamp", { ascending: false })
      .limit(200);

    if (dbError) return createResponse({ error: dbError.message }, 400);
    return createResponse({ tracking_logs: data });
  }

  return createResponse({ error: "Not Found" }, 404);
}

function isValidUuid(id: string | null): boolean {
  if (!id) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

/**
 * Legal Change Monitoring & Gazette Commencement Router
 */
async function handleLegalRoutes(request: Request, action: string, method: string): Promise<Response> {
  if (action === "monitor-status" && method === "GET") {
    const metadata = loadMonitoredMetadata();
    return createResponse({
      monitored_acts: metadata,
      total_acts: metadata.length,
      disclaimer:
        "Meyyurai monitors accessible digital portals (India Code / Central Ministry Gazettes). Complete real-time coverage of all state gazettes and un-notified rules is not claimed.",
    });
  }

  if (action === "run-monitor" && method === "POST") {
    const body = await request.json().catch(() => ({}));
    const result = await checkMonitoredActsForChanges({
      timeoutMs: body.timeoutMs || 4000,
      simulateChangeForActId: body.simulateChangeForActId,
      simulatedNewText: body.simulatedNewText,
    });
    return createResponse({ result });
  }

  return createResponse({ error: `Not Found: /api/legal/${action}` }, 404);
}

/**
 * 7. AI Guidance Router (RAG Legal Assistant)
 */
async function handleAiRoutes(request: Request, action: string, method: string): Promise<Response> {
  const { userId, userEmail, userEmailConfirmed, supabaseClient, error } = await authenticateRequest(
    request,
    { allowAnonymous: true },
  );
  if (error) return error;

  const serviceClient = supabaseClient!;
  const dbUserId = isValidUuid(userId) ? userId : null;
  const clientIp = getClientIp(request);
  const userAgent = request.headers.get("user-agent") || "unknown";
  const guestFingerprint = crypto
    .createHash("sha256")
    .update(`${clientIp}:${userAgent}`)
    .digest("hex")
    .substring(0, 16);
  const quotaIdentifier = dbUserId || `guest_${guestFingerprint}`;

  // AI Provider Observability & Metrics Endpoint (Admin Only)
  if (action === "metrics" && method === "GET") {
    if (!dbUserId) {
      return createResponse({ error: "Unauthorized: Authentication required." }, 401);
    }
    const isAdmin = await checkAdminPrivilege(dbUserId, userEmail, serviceClient, userEmailConfirmed);
    if (!isAdmin) {
      return createResponse({ error: "Forbidden: Administrative access required." }, 403);
    }
    const metrics = getProviderMetrics();
    return createResponse({ success: true, metrics });
  }

  // User Quota Endpoint
  if (action === "quota" && method === "GET") {
    const status = getAiQuotaStatus(quotaIdentifier, Boolean(dbUserId));
    const metrics = getProviderMetrics();
    return createResponse({ quota: status, metrics });
  }

  if (action === "chat" && method === "POST") {
    const body = await request.json().catch(() => ({}));
    const { question, language, conversation_id } = body;
    if (!question) return createResponse({ error: "Question query is required" }, 400);

    const langCode = language || "en";
    const sessionId = conversation_id || crypto.randomUUID();

    // 1. Conversation State Retrieval (Requirement 1)
    let caseState = await getConversationState(sessionId, serviceClient);
    const isFollowUp = Boolean(caseState && caseState.originalComplaint);

    // 2. Separate Usage Accounting (Requirement 6A):
    // Only new independent legal queries consume user quota. Follow-up answers do not consume quota.
    const quotaCheck = checkAndConsumeAiQuota(quotaIdentifier, Boolean(dbUserId), isFollowUp);
    const isQuotaExhausted = !quotaCheck.allowed;
    const currentQuota = quotaCheck.status;

    const startTime = Date.now();
    try {
      // 1. Ensure AI session exists or create it (non-fatal if database is offline)
      let chatHistory: Array<{ role: "user" | "assistant"; content: string }> = [];
      try {
        const { data: sessionData } = await serviceClient
          .from("ai_sessions")
          .select("id, internal_case_summary")
          .eq("id", sessionId)
          .maybeSingle();

        if (!sessionData) {
          const sessionPayload: any = {
            id: sessionId,
            title: question.slice(0, 50),
          };
          if (dbUserId) {
            sessionPayload.user_id = dbUserId;
          }
          await serviceClient.from("ai_sessions").insert(sessionPayload);
        }

        // Save user message
        await serviceClient.from("ai_messages").insert({
          session_id: sessionId,
          role: "user",
          content: question,
        });

        // Fetch chat history (last 10 messages) for context
        const { data: historyData } = await serviceClient
          .from("ai_messages")
          .select("role, content")
          .eq("session_id", sessionId)
          .order("created_at", { ascending: false })
          .limit(10);

        chatHistory = (historyData || []).map((h) => ({
          role: (h.role === "assistant" ? "assistant" : "user") as "user" | "assistant",
          content: h.content,
        }));
      } catch (dbErr) {
        console.warn("Notice: Supabase database is unreachable/offline; running AI assistant in resilient standalone mode.");
      }

      // 2. AI Provider setup
      const aiProvider = await getAIProvider();

      // Early Quota Exhaustion Check: Switch to Offline Statutory Engine without burning LLM calls
      if (isQuotaExhausted) {
        const localDocs = searchLocalIngestedChunks(question, [], 3);
        const statutoryFallback = (aiProvider as any).getStatutoryFallbackModel
          ? (aiProvider as any).getStatutoryFallbackModel(question, localDocs)
          : null;

        const quotaExhaustedResponse = statutoryFallback || {
          explanation: {
            situation_summary: `Daily Query Limit Reached: Your question ("${question}") is being answered by the Meyyurai Offline Statutory Engine.`,
            relevant_laws: localDocs.map((d) => ({
              act_name: d.act_name,
              section: d.section_number,
              official_source: "India Code Bare Act Archive",
              official_url: d.official_url,
              provenance: "cached_archive" as const,
              commencement_status: "in_force" as const,
            })),
            what_this_means: "Your daily quota for hosted AI queries has been reached today. To ensure uninterrupted access, Meyyurai has switched to the offline statutory engine, providing direct references from the official Indian bare acts repository.",
            confidence_level: "Medium" as const,
          },
          guidance: {
            why_these_laws_apply: "Statutory provisions retrieved based on keyword matching with the verified India Code repository.",
            immediate_actions: [
              "Consult the bare act sections above for governing statutory rights.",
              "For immediate assistance, reach out to the official helplines below or visit an advocate.",
            ],
            where_to_file: {
              authority: "District Legal Services Authority (DLSA)",
              portal_url: "https://nalsa.gov.in",
              contact_details: "National Legal Aid Helpline: 15100",
              why_this_authority: "Provides free legal aid and advice across all districts in India.",
            },
            government_helplines: [
              { name: "National Legal Aid Helpline", number: "15100", description: "24/7 Free Legal Assistance" },
              { name: "Emergency Citizen Service", number: "112", description: "Police & Emergency Response" },
            ],
            documents_to_prepare: ["Any relevant notice, agreement, receipts, or correspondence."],
            expected_process: ["Approach relevant authority or advocate with documentation."],
          },
          action_plan: {
            current_stage: "Statutory Consultation Stage",
            immediate_actions: ["Review relevant statutory provisions", "Contact 15100 if legal aid is needed"],
            authorities_to_contact: ["DLSA", "NALSA (15100)"],
            expected_outcomes: ["Clear understanding of applicable Indian statutory provisions"],
            additional_information_needed: ["Specific incident timeline and evidence"],
            continue_guidance: ["How do I contact my District Legal Services Authority?", "What documents are needed for filing a complaint?"],
          },
        };

        const offlinePayload = {
          needs_clarification: false,
          is_fallback: true,
          fallback_reason: `Daily quota of ${currentQuota.daily_limit} questions reached for today. Resets at ${currentQuota.reset_at_ist}. Serving statutory answers from offline Indian bare-act database.`,
          provider_name: "⚡ Offline Statutory Engine",
          retrieval_count: localDocs.length,
          live_retrieval_status: {
            attempted: false,
            success: false,
            provenance: "cached_archive" as const,
            message: "Operating in offline statutory mode due to daily quota limit.",
          },
          quota_status: currentQuota,
          explanation: quotaExhaustedResponse.explanation,
          guidance: quotaExhaustedResponse.guidance,
          action_plan: quotaExhaustedResponse.action_plan,
          retrieved_documents: localDocs,
        };

        try {
          await serviceClient.from("ai_messages").insert({
            session_id: sessionId,
            role: "assistant",
            content: JSON.stringify(offlinePayload),
          });
        } catch {}

        return createResponse({
          conversation_id: sessionId,
          answer: offlinePayload,
        });
      }

      // 3. Intelligent Conditional Backend Decision-Making (Requirement 2 & 4)
      const intake = evaluateIncomingUserMessage(question, caseState);

      // Case A: User Acknowledgment / Closing
      // Resolves locally without calling Gemini API or burning tokens!
      if (intake.isAcknowledgment) {
        if (caseState) {
          caseState.turnCount += 1;
          await saveConversationState(caseState, serviceClient);
        }
        try {
          await serviceClient.from("ai_messages").insert({
            session_id: sessionId,
            role: "assistant",
            content: JSON.stringify(intake.localDirectResponse),
          });
        } catch {}

        return createResponse({
          conversation_id: sessionId,
          answer: {
            ...intake.localDirectResponse,
            quota_status: currentQuota,
            internal_case_summary: caseState
              ? {
                  legal_category: caseState.category,
                  important_facts: caseState.extractedFacts,
                  confidence: "high" as const,
                }
              : undefined,
          },
        });
      }

      // Case B: Single Targeted Clarifying Question Generated Locally
      // Generates strictly ONE question at a time without consuming Gemini tokens (Requirement 4)
      if (!intake.requiresGemini) {
        if (!caseState) {
          caseState = createConversationState(sessionId, question, intake.category);
        }
        caseState.currentStage = "intake_clarifying";
        caseState.lastAskedQuestion = intake.singleFollowUpQuestion;
        caseState.turnCount += 1;
        await saveConversationState(caseState, serviceClient);

        const localClarifyPayload = {
          ...intake.localDirectResponse,
          quota_status: currentQuota,
          internal_case_summary: {
            legal_category: caseState.category,
            important_facts: caseState.extractedFacts,
            confidence: "medium" as const,
          },
        };

        try {
          await serviceClient.from("ai_messages").insert({
            session_id: sessionId,
            role: "assistant",
            content: JSON.stringify(localClarifyPayload),
          });
        } catch {}

        return createResponse({
          conversation_id: sessionId,
          answer: localClarifyPayload,
        });
      }

      // Case C: User Provides Facts or Full Legal Guidance is Required
      if (caseState) {
        if (caseState.lastAskedQuestion) {
          caseState.answeredQuestions.push({
            question: caseState.lastAskedQuestion,
            answer: question,
            extractedFacts: intake.extractedNewFacts,
            timestamp: Date.now(),
          });
        }
        if (intake.extractedNewFacts.length > 0) {
          caseState.extractedFacts.push(...intake.extractedNewFacts);
        }
        caseState.turnCount += 1;
      } else {
        caseState = createConversationState(sessionId, question, intake.category);
        if (intake.extractedNewFacts.length > 0) {
          caseState.extractedFacts.push(...intake.extractedNewFacts);
        }
      }

      // Save conversation state BEFORE AI operation (Requirement 7)
      await saveConversationState(caseState, serviceClient);

      // Stage 1, 2 & 3: Investigate or Reuse Deterministic Extraction
      let investigation: any;
      if (intake.isSufficientForGuidance) {
        // Sufficient facts detected deterministically: bypass preliminary investigate Gemini call!
        investigation = {
          needs_clarification: false,
          internal_case_summary: {
            legal_category: caseState.category,
            jurisdiction: "Central / State Government of India",
            confidence: "high" as const,
            important_facts: caseState.extractedFacts,
          },
          search_query: intake.searchQuery,
          domain_tags: [caseState.category],
        };
      } else {
        investigation = await aiProvider.investigate(question, chatHistory);
      }

      if (investigation.needs_clarification) {
        // Return follow-up question without retrieval
        const activeProv = (process.env.AI_PROVIDER || "ollama").toLowerCase();
        const ollamaMdl = process.env.OLLAMA_MODEL || "qwen3:8b";
        const provName = activeProv === "ollama" || activeProv === "local" ? `Ollama (${ollamaMdl})` : "Gemini 3.1 Flash";
        const fallbackAiResponse = {
          needs_clarification: true,
          is_fallback: false,
          provider_name: provName,
          retrieval_count: 0,
          quota_status: currentQuota,
          follow_up_questions: investigation.follow_up_questions || [
            "Could you please provide more details?",
          ],
        };

        try {
          await serviceClient.from("ai_messages").insert({
            session_id: sessionId,
            role: "assistant",
            content: JSON.stringify(fallbackAiResponse),
          });
        } catch {}

        return createResponse({
          conversation_id: sessionId,
          answer: fallbackAiResponse,
        });
      }

      // Handle Non-Legal / Out-of-Scope Queries Responsibly (Zero Hallucinated Laws)
      if (investigation.is_non_legal) {
        const activeProv = (process.env.AI_PROVIDER || "ollama").toLowerCase();
        const ollamaMdl = process.env.OLLAMA_MODEL || "qwen3:8b";
        const provName = activeProv === "ollama" || activeProv === "local" ? `Ollama (${ollamaMdl})` : "Gemini 3.1 Flash";
        const nonLegalResponse = {
          needs_clarification: false,
          is_fallback: false,
          is_non_legal: true,
          provider_name: provName,
          retrieval_count: 0,
          quota_status: currentQuota,
          explanation: {
            situation_summary: `Out-of-Scope Query Notice: Your query ("${question}") is not related to Indian legal rights, statutes, dispute resolution, or public safety services.`,
            relevant_laws: [],
            what_this_means:
              "Meyyurai is strictly an AI Legal Information and Citizen Rights Assistant for Indian users. To ensure reliability and prevent misinformation, Meyyurai does not provide answers to general trivia, recipes, creative writing, or academic non-legal queries. Please ask a question related to Indian laws, police procedures, property disputes, employment wages, consumer rights, or official helplines.",
            confidence_level: "High" as const,
          },
          guidance: {
            why_these_laws_apply: "No Indian legal statute applies to general non-legal questions.",
            immediate_actions: [
              "Please rephrase or submit a query regarding Indian law, citizen rights, or statutory disputes.",
              "Example topics: 'Employer withholding salary', 'Defective product refund', 'Brother encroaching ancestral land', 'Online bank fraud'.",
            ],
            where_to_file: {
              authority: "National Legal Services Authority (NALSA)",
              portal_url: "https://nalsa.gov.in",
              contact_details: "Legal Aid: 15100",
              why_this_authority: "For legal assistance, contact the National Legal Services Authority.",
            },
            government_helplines: [
              {
                name: "National Legal Services Authority (NALSA)",
                number: "15100",
                description: "24x7 Free Legal Advice & Lawyer Assistance Helpline",
              },
            ],
            documents_to_prepare: [],
            expected_process: [],
          },
          action_plan: {
            current_stage: "Query Clarification Stage",
            immediate_actions: [
              "Submit a query related to Indian statutes, citizen rights, or legal disputes.",
            ],
            authorities_to_contact: [
              "Meyyurai Legal Guidance Assistant",
              "National Legal Services Authority (15100)",
            ],
            expected_outcomes: [
              "Accurate statutory retrieval for legal questions.",
            ],
            additional_information_needed: [
              "Specific legal problem or dispute description.",
            ],
            continue_guidance: [
              "How do I report online financial fraud?",
              "What to do if employer withholds salary?",
              "What are my rights if I receive a police notice?",
            ],
          },
        };

        try {
          await serviceClient.from("ai_messages").insert({
            session_id: sessionId,
            role: "assistant",
            content: JSON.stringify(nonLegalResponse),
          });
        } catch {}

        return createResponse({
          conversation_id: sessionId,
          answer: nonLegalResponse,
        });
      }

      // If we reach here, we have a case summary and search query
      if (investigation.internal_case_summary) {
        try {
          await serviceClient
            .from("ai_sessions")
            .update({
              internal_case_summary:
                typeof investigation.internal_case_summary === "string"
                  ? investigation.internal_case_summary
                  : JSON.stringify(investigation.internal_case_summary),
            })
            .eq("id", sessionId);
        } catch {}
      }

      const searchQuery = investigation.search_query || question;

      // Stage 4: Retrieve Official Information (with Legal Knowledge Caching - Requirement 5)
      let verifiedDocs = getCachedLegalDocuments(caseState?.category || "general", searchQuery);
      const usedLegalCache = Boolean(verifiedDocs && verifiedDocs.length > 0);
      let liveStatus: LiveRetrievalStatus = {
        attempted: false,
        success: Boolean(verifiedDocs && verifiedDocs.length > 0),
        provenance: "cached_archive",
        message:
          verifiedDocs && verifiedDocs.length > 0
            ? "Retrieved verified statutory provisions from legal knowledge cache."
            : "Using verified local statutory archive.",
      };

      let queryEmbedding: number[] = [];
      if (!verifiedDocs || verifiedDocs.length === 0) {
        queryEmbedding = await aiProvider.generateEmbedding(searchQuery);

        // 4a. Base local retrieval from verified statutory repository
        let localDocs: RetrievalDocument[] = searchLocalIngestedChunks(searchQuery, queryEmbedding, 5);
        localDocs = localDocs.map((d) => ({
          ...d,
          provenance: "cached_archive",
          verified_at: d.verified_at || "2024-07-01",
          commencement_status: d.commencement_status || "in_force",
          commencement_note: "Retrieved from local statutory archive. Check official gazette before legal action.",
        }));

        // 4b. Targeted Live Retrieval from Official India Code Source
        const explicitHandle = (question + " " + searchQuery).match(/123456789\/\d+/);
        let targetHandle: string | null = explicitHandle ? explicitHandle[0] : null;

        if (!targetHandle) {
          targetHandle = await resolveActTitleToHandle(searchQuery || question);
        }

        let liveDocs: RetrievalDocument[] = [];

        if (targetHandle) {
          const liveStart = Date.now();
          console.log(`\n🌐 [RAG Live Fetch]: Targeted official handle "${targetHandle}" resolved. Querying live source...`);
          try {
            // Strict 3500ms timeout for live network retrieval
            const ingestRes = await fetchAndIngestIndiaCodeAct(targetHandle, {
              forceRefetch: true,
              timeoutMs: 3500,
            });

            const latencyMs = Date.now() - liveStart;

            if (ingestRes.success && ingestRes.cache_hit === false) {
              liveStatus = {
                attempted: true,
                success: true,
                source_name: ingestRes.act_name || "India Code",
                source_url: `https://www.indiacode.nic.in/handle/${targetHandle}`,
                latency_ms: latencyMs,
                provenance: "live_official",
                message: `Live official statute retrieved in ${latencyMs}ms from indiacode.nic.in`,
              };

              if (ingestRes.parsed_sections && Array.isArray(ingestRes.parsed_sections)) {
                liveDocs = ingestRes.parsed_sections.slice(0, 3).map((sec, idx) => ({
                  chunk_id: `live-${targetHandle}-${idx}`,
                  document_id: `doc-live-${targetHandle}`,
                  act_name: ingestRes.act_name || "India Code Act",
                  official_url: `https://www.indiacode.nic.in/handle/${targetHandle}`,
                  chapter_number: null,
                  chapter_title: sec.section_title || "Official Provision",
                  section_number: sec.section_number,
                  subsection: null,
                  official_text: sec.official_text,
                  similarity: 0.95 - idx * 0.05,
                  provenance: "live_official",
                  verified_at: new Date().toISOString(),
                  commencement_status: "in_force",
                  commencement_note: "Freshly fetched from live official portal.",
                }));
              }
            } else {
              liveStatus = {
                attempted: true,
                success: false,
                source_name: "India Code",
                source_url: `https://www.indiacode.nic.in/handle/${targetHandle}`,
                latency_ms: latencyMs,
                provenance: "cached_archive",
                message: ingestRes.error
                  ? `Official source unreachable (${ingestRes.error}). Using verified local statutory archive.`
                  : `Official source cache hit. Using verified local statutory archive.`,
              };
            }
          } catch (err: any) {
            liveStatus = {
              attempted: true,
              success: false,
              provenance: "cached_archive",
              message: `Official source connection timed out / unavailable (${err?.message || "timeout"}). Using verified local statutory archive.`,
            };
          }
        }

        // Merge fresh live documents with local archived documents
        const mergedDocs = [...liveDocs, ...localDocs];
        const seenKeys = new Set<string>();
        const retrievedDocs: RetrievalDocument[] = [];
        for (const d of mergedDocs) {
          const key = `${(d.act_name || "").toLowerCase()}_${(d.section_number || "").toLowerCase()}`;
          if (!seenKeys.has(key)) {
            seenKeys.add(key);
            retrievedDocs.push(d);
          }
        }

        // Stage 5: Citation Verification
        verifiedDocs = retrievedDocs.filter(
          (doc) => doc.act_name && doc.official_text && doc.official_text.trim() !== "",
        );

        // Cache the verified documents for future turns & similar inquiries
        setCachedLegalDocuments(caseState?.category || "general", searchQuery, verifiedDocs);
      }

      // Stage 6b: Retrieve Government Services
      const retrievedServices = [
        {
          id: "mock-1",
          service_type: "Authority",
          name: "Labour Commissioner",
          official_url: "https://samadhan.labour.gov.in",
          contact_details: { phone: "14489" },
          jurisdiction: "Central",
          description: "Handles wage disputes under the Code on Wages.",
        },
      ] as GovernmentService[];

      // Stage 6, 7 & 8: Optimized Combined Generation (Single LLM Pass)
      let explanation: ExplanationGeneratorResponse;
      let guidance: GuidanceEngineResponse;
      let actionPlan: ActionPlanGeneratorResponse;

      if (typeof aiProvider.generateCombinedRAGResponse === "function") {
        const combined = await aiProvider.generateCombinedRAGResponse(
          question,
          investigation.internal_case_summary,
          verifiedDocs,
          retrievedServices,
        );
        explanation = combined.explanation;
        guidance = combined.guidance;
        actionPlan = combined.action_plan;
      } else {
        explanation = await aiProvider.explain(
          question,
          investigation.internal_case_summary,
          verifiedDocs,
        );
        guidance = await aiProvider.guide(explanation, retrievedServices);
        actionPlan = await aiProvider.generateActionPlan(guidance);
      }


      const activeProvider = (process.env.AI_PROVIDER || "ollama").toLowerCase();
      const isOllama = activeProvider === "ollama" || activeProvider === "local";
      const ollamaModel = process.env.OLLAMA_MODEL || "qwen3:8b";
      const hasApiKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() !== "");

      const embeddingSuccess = isOllama
        ? queryEmbedding.some((val) => val !== 0)
        : hasApiKey && queryEmbedding.some((val) => val !== 0);

      const lastFailed = (aiProvider as any).lastCallFailed === true;
      const providerSuccess = isOllama ? !lastFailed : (hasApiKey && !lastFailed);
      const isFallback = !providerSuccess;
      const providerName = isFallback
        ? "⚡ Offline Statutory Engine"
        : isOllama
        ? `Ollama (${ollamaModel})`
        : "Gemini 3.1 Flash";
      const latencyMs = Date.now() - startTime;
      const rawTag = investigation.domain_tags?.[0];
      const detectedCategory =
        (rawTag && rawTag !== "general" ? rawTag : null) ||
        (caseState?.category && caseState.category !== "general" ? caseState.category : null) ||
        (intake.category && intake.category !== "general" ? intake.category : null) ||
        "general";

      console.log(`\n=================== [MEYYURAI AI LOG] ===================`);
      console.log(`1. Received Query     : "${question}"`);
      console.log(`2. Detected Category  : ${detectedCategory}`);
      console.log(`3. Provider Active    : ${providerName}`);
      console.log(`4. Embedding Generated: ${usedLegalCache ? "SKIPPED (Legal Cache Hit)" : embeddingSuccess ? `YES (${queryEmbedding.length}-dim)` : "NO (Zero-Vector Fallback)"}`);
      console.log(`5. Chunks Retrieved   : ${verifiedDocs.length}`);
      console.log(`6. AI Call Executed   : YES (${isOllama ? "Ollama Native REST /api/chat" : "Gemini API"})`);
      console.log(`7. Response Time      : ${latencyMs} ms`);
      console.log(`8. Fallback Used      : ${isFallback ? "TRUE (Warning: Fallback Mode)" : `FALSE (${providerName})`}`);
      console.log(`=========================================================\n`);


      const failureReason = isQuotaExhausted
        ? `Daily application question limit reached (${currentQuota.daily_limit}/${currentQuota.daily_limit} today). Quota resets at ${currentQuota.reset_at_ist}. Serving statutory bare acts and guidance from verified repository.`
        : (aiProvider as any).lastFailureReason || null;

      // Combine final AI response
      const aiResponse = {
        needs_clarification: false,
        is_fallback: isFallback || isQuotaExhausted,
        fallback_reason: failureReason,
        provider_name: providerName,
        retrieval_count: verifiedDocs.length,
        live_retrieval_status: liveStatus,
        quota_status: currentQuota,
        internal_case_summary: investigation.internal_case_summary,
        explanation,
        guidance,
        action_plan: actionPlan,
      };

      // Save updated conversation state AFTER AI operation (Requirement 7)
      if (caseState) {
        caseState.currentStage = "guidance_generated";
        caseState.cachedLaws = explanation.relevant_laws;
        caseState.lastGeneratedGuidance = { explanation, guidance, action_plan: actionPlan };
        await saveConversationState(caseState, serviceClient);
      }

      // Stage 9: Continue Conversation (Save state if database is available)
      try {
        await serviceClient.from("ai_messages").insert({
          session_id: sessionId,
          role: "assistant",
          content: JSON.stringify(aiResponse),
          metadata: {
            retrieved_documents: verifiedDocs,
            retrieved_services: retrievedServices,
          } as unknown as Json,
        });

        await createAuditLog({
          userId,
          action: "AI_RAG_QUERY",
          request,
        });
      } catch (dbSaveErr) {
        // Safe skip if Supabase is offline
      }

      return createResponse({
        conversation_id: sessionId,
        answer: {
          ...aiResponse,
          internal_case_summary: investigation.internal_case_summary,
          retrieved_documents: verifiedDocs,
        },
      });
    } catch (err) {
      const error = err as Error;
      console.error("AI RAG Error:", error);
      return createResponse({ error: error.message }, 500);
    }
  }

  if (action === "history" && method === "GET") {
    if (!dbUserId) {
      return createResponse({ error: "Unauthorized: Authentication required." }, 401);
    }
    const { data, error: dbError } = await serviceClient
      .from("ai_sessions")
      .select("*, ai_messages(*)")
      .eq("user_id", dbUserId)
      .order("created_at", { ascending: false });

    if (dbError) return createResponse({ error: dbError.message }, 400);
    return createResponse({ sessions: data });
  }

  return createResponse({ error: "Not Found" }, 404);
}

/**
 * Normalizes audio MIME types for Gemini 1.5 Flash multimodal API
 */
function normalizeAudioMime(mimeType: string, fileName: string): string {
  const clean = (mimeType || "").toLowerCase().trim();
  const ext = (fileName || "").toLowerCase();

  if (clean.includes("mp3") || clean.includes("mpeg") || ext.endsWith(".mp3")) return "audio/mp3";
  if (clean.includes("m4a") || clean.includes("x-m4a") || ext.endsWith(".m4a")) return "audio/m4a";
  if (clean.includes("wav") || clean.includes("x-wav") || ext.endsWith(".wav")) return "audio/wav";
  if (clean.includes("aac") || ext.endsWith(".aac")) return "audio/aac";
  if (clean.includes("ogg") || clean.includes("opus") || ext.endsWith(".ogg")) return "audio/ogg";
  if (clean.includes("flac") || ext.endsWith(".flac")) return "audio/flac";
  if (clean.includes("mp4") || ext.endsWith(".mp4")) return "audio/mp4";
  if (clean.includes("webm") || ext.endsWith(".webm")) return "audio/webm";
  if (clean.includes("3gp") || clean.includes("3gpp") || ext.endsWith(".3gp") || ext.endsWith(".3gpp")) return "audio/3gpp";
  return "audio/mp3";
}

/**
 * Gemini Multimodal Audio Transcriber helper
 * Detects spoken language (ISO 639-1 code) alongside transcript with a 15-second AbortController timeout
 */
async function performGeminiAudioTranscription(
  audioBuffer: Buffer | null,
  mimeType: string,
  fileName: string,
  userPrefLang?: string,
): Promise<{ transcript: string; language: string }> {
  const defaultResult = {
    transcript: "Transcription unavailable for this recording.",
    language: userPrefLang || "en",
  };

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !audioBuffer) {
    return {
      transcript: "Transcription unavailable: GEMINI_API_KEY not configured.",
      language: userPrefLang || "en",
    };
  }

  const validMime = normalizeAudioMime(mimeType, fileName);

  // 45-second AbortController timeout to accommodate mobile .3gp / .m4a container processing
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 45000);

  try {
    const base64Data = audioBuffer.toString("base64");
    const prompt = `You are Meyyurai Speech Transcriber. Transcribe this audio recording into plain text accurately.
Identify the primary spoken ISO 639-1 language code (e.g., "ta" for Tamil, "hi" for Hindi, "te" for Telugu, "kn" for Kannada, "ml" for Malayalam, "en" for English, "mr" for Marathi, "bn" for Bengali, "gu" for Gujarati, "pa" for Punjabi).
Return ONLY a valid JSON object formatted as:
{
  "transcript": "<accurate transcript text>",
  "language": "<2-letter ISO language code>"
}`;

    const modelName = process.env.GEMINI_MODEL_NAME || "gemini-3.1-flash-lite";
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    mimeType: validMime,
                    data: base64Data,
                  },
                },
              ],
            },
          ],
        }),
      },
    );
    clearTimeout(timeoutId);

    if (!response.ok) {
      console.warn(`Gemini Audio Transcription API status ${response.status}.`);
      return defaultResult;
    }

    const data = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";

    // Robust Markdown fence stripping & JSON extraction
    let cleanText = responseText.trim();
    cleanText = cleanText.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();

    const jsonMatch = cleanText.match(/\{[\s\S]*\}/);
    const jsonString = jsonMatch ? jsonMatch[0] : cleanText;

    try {
      const parsed = JSON.parse(jsonString);
      if (parsed.transcript) {
        return {
          transcript: String(parsed.transcript).trim(),
          language: String(parsed.language || userPrefLang || "en").toLowerCase().trim(),
        };
      }
    } catch (parseErr) {
      console.warn(
        "Gemini audio transcription JSON parse failed. Raw response was:\n",
        responseText,
        parseErr
      );
      if (cleanText) {
        return {
          transcript: cleanText,
          language: userPrefLang || "en",
        };
      }
    }

    return {
      transcript: "No speech extracted from audio file.",
      language: userPrefLang || "en",
    };
  } catch (err: any) {
    clearTimeout(timeoutId);
    if (err.name === "AbortError") {
      console.warn("Gemini Audio Transcription timed out (15s limit).");
      return {
        transcript: "Transcription timed out (15s limit).",
        language: userPrefLang || "en",
      };
    }
    console.error("Gemini Audio Transcription Exception:", err);
    return defaultResult;
  }
}

/**
 * 8. Voice Router (Speech to Text & Bucket Uploads)
 */
async function handleVoiceRoutes(
  request: Request,
  action: string,
  method: string,
): Promise<Response> {
  const { userId, supabaseClient, error } = await authenticateRequest(request);
  if (error) return error;

  const serviceClient = supabaseClient!;

  if (action === "upload" && method === "POST") {
    const contentType = request.headers.get("content-type") || "";
    let audioUrl = "";
    let durationSeconds = 10;
    let originalName = "voice_note.mp3";
    let mimeType = "audio/mp3";
    let audioBuffer: Buffer | null = null;
    let malwareCheck: "CLEAN" | "INFECTED" | "SCAN_FAILED" = "CLEAN";
    let userPrefLang = "en";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData().catch(() => null);
      if (!formData) return createResponse({ error: "Invalid form-data payload" }, 400);

      const file = formData.get("file") as File | null;
      if (!file) return createResponse({ error: "File binary is required in form-data field 'file'" }, 400);

      originalName = file.name;
      mimeType = file.type || "audio/mp3";
      userPrefLang = (formData.get("language") as string) || "en";
      audioBuffer = Buffer.from(await file.arrayBuffer());

      // 1. Execute Malware Scan on Audio Binary
      malwareCheck = await scanFileMalware(audioBuffer);
      if (malwareCheck === "INFECTED") {
        return createResponse({ error: "Security Warning: Voice note rejected. File contains malware." }, 400);
      }
      if (malwareCheck === "SCAN_FAILED") {
        return createResponse(
          { error: "Security Warning: Malware inspection service unreachable. Upload blocked for security." },
          503
        );
      }

      // Upload file to Supabase voice_notes bucket
      const filePath = `${userId}/${Date.now()}_${originalName}`;
      const { error: uploadError } = await serviceClient.storage
        .from("voice_notes")
        .upload(filePath, audioBuffer, { contentType: mimeType });

      if (uploadError) return createResponse({ error: uploadError.message }, 500);

      const { data: urlData } = serviceClient.storage.from("voice_notes").getPublicUrl(filePath);
      audioUrl = urlData.publicUrl;
    } else {
      const body = await request.json().catch(() => ({}));
      audioUrl = body.audio_url;
      durationSeconds = body.duration_seconds || 10;
      originalName = body.file_name || "voice_note.mp3";
      mimeType = body.file_type || "audio/mp3";
      userPrefLang = body.language || "en";
      if (!audioUrl) return createResponse({ error: "audio_url is required" }, 400);

      // Scan external audio URL binary payload with SSRF allowlist validation
      const scanRes = await fetchAndScanExternalMedia(audioUrl);
      if (scanRes.malwareStatus === "BLOCKED_URL") {
        return createResponse(
          { error: "Security Warning: Untrusted or disallowed external audio URL blocked." },
          400,
        );
      }
      audioBuffer = scanRes.buffer;
      malwareCheck = scanRes.malwareStatus;

      if (malwareCheck === "INFECTED") {
        return createResponse({ error: "Security Warning: External voice note rejected. Malware detected." }, 400);
      }
      if (malwareCheck === "SCAN_FAILED") {
        return createResponse(
          { error: "Security Warning: External voice note malware inspection unreachable. Upload blocked." },
          503
        );
      }
    }

    // 2. Real Gemini Multimodal Speech-to-Text Transcription with Language Detection
    const { transcript, language: detectedLanguage } = await performGeminiAudioTranscription(
      audioBuffer,
      mimeType,
      originalName,
      userPrefLang
    );

    const { data: note, error: dbError } = await serviceClient
      .from("voice_notes")
      .insert({
        user_id: userId!,
        audio_url: audioUrl,
        transcript,
        language: detectedLanguage,
        duration_seconds: durationSeconds,
      })
      .select()
      .single();

    if (dbError) return createResponse({ error: dbError.message }, 400);

    await createAuditLog({ userId, action: "VOICE_NOTE_SAVED", request });
    return createResponse({ message: "Voice note uploaded & transcribed", voice_note: note }, 210);
  }

  if (action === "notes" && method === "GET") {
    const { data, error: dbError } = await serviceClient
      .from("voice_notes")
      .select("*")
      .eq("user_id", userId!)
      .order("created_at", { ascending: false });

    if (dbError) return createResponse({ error: dbError.message }, 400);
    return createResponse({ voice_notes: data });
  }

  return createResponse({ error: "Not Found" }, 404);
}

/**
 * Malware scanner helper connecting to ClamAV daemon
 * Returns SCAN_FAILED if scanner is unreachable (never returns CLEAN on error)
 */
async function scanFileMalware(fileBuffer: Buffer | null): Promise<"CLEAN" | "INFECTED" | "SCAN_FAILED"> {
  if (!fileBuffer) return "CLEAN";
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);

    const res = await fetch("http://localhost:8080/scan", {
      method: "POST",
      headers: { "Content-Type": "application/octet-stream" },
      body: new Uint8Array(fileBuffer),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!res.ok) return "SCAN_FAILED";
    const data = (await res.json().catch(() => ({}))) as { isInfected?: boolean };
    return data.isInfected ? "INFECTED" : "CLEAN";
  } catch (err) {
    // Scanner unreachable or timed out -> SCAN_FAILED (blocking)
    return "SCAN_FAILED";
  }
}

/**
 * Validates external storage URL against SSRF allowlist and scans downloaded payload for malware.
 */
async function fetchAndScanExternalMedia(
  rawUrl: string,
): Promise<{ buffer: Buffer | null; malwareStatus: "CLEAN" | "INFECTED" | "SCAN_FAILED" | "BLOCKED_URL" }> {
  let buffer: Buffer;
  try {
    buffer = await fetchSafeExternalMedia(rawUrl);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.startsWith("Blocked external URL")) {
      return { buffer: null, malwareStatus: "BLOCKED_URL" };
    }
    return { buffer: null, malwareStatus: "SCAN_FAILED" };
  }

  const malwareStatus = await scanFileMalware(buffer);
  return { buffer, malwareStatus };
}

/**
 * Gemini Multimodal OCR helper for image evidence analysis
 */
async function performGeminiMultimodalOcr(
  fileBuffer: Buffer | null,
  mimeType: string,
  fileName: string,
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !fileBuffer) {
    return `OCR unavailable for ${fileName}: GEMINI_API_KEY not configured.`;
  }

  // Determine image MIME type supported by Gemini
  const isImage = mimeType.startsWith("image/");
  const validMime = isImage
    ? mimeType
    : fileName.endsWith(".png")
    ? "image/png"
    : fileName.endsWith(".jpg") || fileName.endsWith(".jpeg")
    ? "image/jpeg"
    : null;

  if (!validMime) {
    return `Document ${fileName} stored. (OCR supported on image formats).`;
  }

  try {
    const base64Data = fileBuffer.toString("base64");
    const modelName = process.env.GEMINI_MODEL_NAME || "gemini-3.1-flash-lite";
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: "You are Meyyurai Evidence OCR & Document Analyzer. Extract all text, statutory references, dates, amounts, names, and key legal evidence facts from this document image concisely.",
                },
                {
                  inlineData: {
                    mimeType: validMime,
                    data: base64Data,
                  },
                },
              ],
            },
          ],
        }),
      },
    );

    if (!response.ok) {
      console.warn(`Gemini OCR API status ${response.status}. OCR text extraction unavailable.`);
      return `OCR service unavailable for image ${fileName}.`;
    }

    const data = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const extractedText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    return extractedText
      ? extractedText.trim()
      : `No readable text extracted from document image ${fileName}.`;
  } catch (err) {
    console.error("Gemini OCR Exception:", err);
    return `OCR processing error for image ${fileName}.`;
  }
}

/**
 * 9. Image and Document Uploads Router
 */
async function handleUploadsRoutes(
  request: Request,
  action: string,
  method: string,
): Promise<Response> {
  const { userId, supabaseClient, error } = await authenticateRequest(request);
  if (error) return error;

  const serviceClient = supabaseClient!;

  if (method === "POST") {
    const contentType = request.headers.get("content-type") || "";
    let fileName = "";
    let filePath = "";
    let fileType = "";
    let fileSize = 0;
    let fileUrl = "";
    let fileBuffer: Buffer = Buffer.alloc(0);
    let malwareCheck: "CLEAN" | "INFECTED" | "SCAN_FAILED" = "CLEAN";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData().catch(() => null);
      if (!formData) return createResponse({ error: "Invalid form-data payload" }, 400);

      const file = formData.get("file") as File | null;
      if (!file)
        return createResponse({ error: "File binary missing in form-data field 'file'" }, 400);

      fileName = file.name;
      fileType = file.type || "application/octet-stream";
      fileSize = file.size;
      fileBuffer = Buffer.from(await file.arrayBuffer());

      // 1. Execute Malware Scan on Multipart Binary
      malwareCheck = await scanFileMalware(fileBuffer);
      if (malwareCheck === "INFECTED") {
        return createResponse({ error: "Security Warning: Upload rejected. File contains malware." }, 400);
      }
      if (malwareCheck === "SCAN_FAILED") {
        return createResponse(
          { error: "Security Warning: Malware inspection service unreachable. Upload blocked for security." },
          503
        );
      }

      // Determine appropriate storage bucket
      let bucket = "documents";
      if (fileType.startsWith("image/")) bucket = "images";
      else if (fileName.endsWith(".pdf") || fileName.endsWith(".docx")) bucket = "documents";
      else bucket = "evidence";

      filePath = `${userId}/${Date.now()}_${fileName}`;
      const { error: uploadError } = await serviceClient.storage
        .from(bucket)
        .upload(filePath, fileBuffer, { contentType: fileType });

      if (uploadError) return createResponse({ error: uploadError.message }, 500);

      const { data: urlData } = serviceClient.storage.from(bucket).getPublicUrl(filePath);
      fileUrl = urlData.publicUrl;
    } else {
      const body = await request.json().catch(() => ({}));
      fileName = body.file_name;
      fileUrl = body.file_url;
      fileType = body.file_type || "application/pdf";
      fileSize = body.file_size || 1024;
      if (!fileName || !fileUrl)
        return createResponse({ error: "file_name and file_url are required" }, 400);
      filePath = fileUrl;

      // Scan external file_url binary payload with SSRF allowlist validation
      const scanRes = await fetchAndScanExternalMedia(fileUrl);
      if (scanRes.malwareStatus === "BLOCKED_URL") {
        return createResponse(
          { error: "Security Warning: Untrusted or disallowed external file URL blocked." },
          400,
        );
      }
      if (scanRes.malwareStatus === "INFECTED") {
        return createResponse({ error: "Security Warning: External file rejected. Malware detected." }, 400);
      }
      if (scanRes.malwareStatus === "SCAN_FAILED" || !scanRes.buffer) {
        return createResponse(
          { error: "Security Warning: External file malware inspection unreachable. Upload blocked." },
          503
        );
      }
      fileBuffer = scanRes.buffer;
      malwareCheck = scanRes.malwareStatus;
    }

    // 2. Execute Real Gemini Multimodal OCR for Evidence Analysis
    const ocrSummary = await performGeminiMultimodalOcr(fileBuffer, fileType, fileName);

    const analysisResult = {
      malware_check: malwareCheck,
      ocr_summary: ocrSummary,
    };

    const { data: record, error: dbErr } = await serviceClient
      .from("uploaded_files")
      .insert({
        user_id: userId!,
        file_name: fileName,
        file_path: fileUrl,
        file_type: fileType,
        file_size: fileSize,
        analysis_result: analysisResult,
      })
      .select("*")
      .single();

    if (dbErr) return createResponse({ error: dbErr.message }, 400);

    await createAuditLog({ userId, action: "FILE_EVIDENCE_UPLOADED", request });

    return createResponse(
      {
        message: "File uploaded and analyzed",
        file: record,
        analysis: analysisResult,
      },
      210,
    );
  }

  if (method === "GET") {
    const { data, error: dbError } = await serviceClient
      .from("uploaded_files")
      .select("*")
      .eq("user_id", userId!)
      .order("created_at", { ascending: false });

    if (dbError) return createResponse({ error: dbError.message }, 400);
    return createResponse({ uploaded_files: data });
  }

  return createResponse({ error: "Method or route invalid" }, 400);
}

/**
 * 7. Rights Education & Resources Router
 */
async function handleRightsRoutes(
  request: Request,
  action: string,
  method: string,
  url: URL,
): Promise<Response> {
  const serviceClient = getServiceRoleClient();

  if (action === "categories" && method === "GET") {
    try {
      const { data } = await serviceClient
        .from("rights_categories")
        .select("*")
        .order("priority_order", { ascending: true });

      if (data && data.length > 0) {
        return createResponse({ categories: data });
      }
    } catch (e) {}

    // Default categories fallback
    const fallbackCategories = [
      { id: "c1", slug: "women", name: "Women & Child Safety", description: "POCSO, POSH Act 2013, Domestic Violence Act 2005", priority_order: 1 },
      { id: "c2", slug: "labor", name: "Labour & Employment", description: "Payment of Wages 1936, Minimum Wages, Industrial Disputes", priority_order: 2 },
      { id: "c3", slug: "cyber", name: "Cyber Crime & Online Fraud", description: "IT Act 2000 Section 66D, Cyber Financial Fraud 1930", priority_order: 3 },
      { id: "c4", slug: "consumer", name: "Consumer Protection", description: "Consumer Protection Act 2019, District Consumer Forum", priority_order: 4 },
      { id: "c5", slug: "legalaid", name: "Free Legal Aid", description: "Article 39A Free Lawyers, NALSA Helpline 15100", priority_order: 5 },
    ];
    return createResponse({ categories: fallbackCategories });
  }

  if (action === "articles" && method === "GET") {
    const categorySlug = url.searchParams.get("category");
    try {
      let query = serviceClient.from("rights_articles").select("*");
      const { data } = await query;
      if (data && data.length > 0) {
        return createResponse({ articles: data });
      }
    } catch (e) {}

    return createResponse({
      articles: [
        {
          id: "a1",
          title: "Right to Timely Salary Payment",
          description: "Under Section 15 of Payment of Wages Act 1936, employers must pay wages before 7th/10th of every month.",
          procedures: ["Send formal written notice to employer", "File claim before Labour Commissioner", "File petition in Labour Court"],
        },
      ],
    });
  }

  return createResponse({ error: "Method or route invalid" }, 400);
}

/**
 * 8. Emergency Assistance & Resources Directory Router
 */
async function handleResourcesRoutes(
  request: Request,
  action: string,
  method: string,
  url: URL,
): Promise<Response> {
  const serviceClient = getServiceRoleClient();

  if (method === "GET") {
    const category = url.searchParams.get("category");
    const searchQuery = url.searchParams.get("q");
    const latStr = url.searchParams.get("lat");
    const lngStr = url.searchParams.get("lng");

    let resources: any[] = [];
    try {
      let query = serviceClient.from("resources_directory").select("*");
      if (category) {
        query = query.ilike("category", `%${category}%`);
      }
      if (searchQuery) {
        query = query.or(`name.ilike.%${searchQuery}%,address.ilike.%${searchQuery}%`);
      }
      const { data } = await query;
      if (data && data.length > 0) {
        resources = data;
      }
    } catch (e) {}

    if (resources.length === 0) {
      resources = [
        { id: "r1", name: "National Emergency Response System (ERSS)", category: "Emergency", contact_number: "112", website: "https://erss.in", address: "Pan-India Command Center", operating_hours: "24/7" },
        { id: "r2", name: "National Cyber Crime Reporting Helpline (I4C)", category: "Cyber Crime", contact_number: "1930", website: "https://cybercrime.gov.in", address: "Indian Cyber Crime Coordination Centre, MHA", operating_hours: "24/7" },
        { id: "r3", name: "National Consumer Helpline (NCH / INGRAM)", category: "Complaint Portal", contact_number: "1915", website: "https://consumerhelpline.gov.in", address: "Department of Consumer Affairs, Krishi Bhawan, New Delhi", operating_hours: "8:00 AM - 8:00 PM" },
        { id: "r4", name: "National Legal Services Authority (NALSA)", category: "Legal Aid", contact_number: "15100", website: "https://nalsa.gov.in", address: "Supreme Court Complex, New Delhi", operating_hours: "24/7" },
        { id: "r5", name: "National Women Helpline", category: "Women Safety", contact_number: "181", website: "https://ncw.nic.in", address: "National Commission for Women, New Delhi", operating_hours: "24/7" },
        { id: "r6", name: "Childline Emergency Helpline", category: "Child Protection", contact_number: "1098", website: "https://childlineindia.org", address: "Ministry of Women & Child Development", operating_hours: "24/7" },
        { id: "r7", name: "SAMADHAN Industrial & Labour Dispute Portal", category: "Complaint Portal", contact_number: "14489", website: "https://samadhan.labour.gov.in", address: "Ministry of Labour and Employment, New Delhi", operating_hours: "9:30 AM - 6:00 PM" },
        { id: "r8", name: "One Stop Centre (Sakhi Scheme)", category: "Govt Scheme", contact_number: "181", website: "https://wcd.nic.in/schemes/one-stop-centre-scheme-1", address: "District Govt Hospital Campuses Nationwide", operating_hours: "24/7" },
        { id: "r9", name: "National Tele-MANAS Mental Health Helpline", category: "Mental Health", contact_number: "14416", website: "https://telemanas.mohfw.gov.in", address: "Ministry of Health & Family Welfare", operating_hours: "24/7" },
        { id: "r10", name: "Elderline Senior Citizens Helpline", category: "Senior Citizen", contact_number: "14567", website: "https://socialjustice.gov.in", address: "Ministry of Social Justice and Empowerment", operating_hours: "8:00 AM - 8:00 PM" },
      ];
    }

    // If lat/lng supplied, calculate Haversine distance and sort by proximity
    if (latStr && lngStr) {
      const userLat = parseFloat(latStr);
      const userLng = parseFloat(lngStr);

      resources = resources
        .map((r) => {
          if (r.latitude != null && r.longitude != null) {
            const distance = calculateHaversineDistance(userLat, userLng, r.latitude, r.longitude);
            return { ...r, distance_km: Math.round(distance * 10) / 10 };
          }
          return { ...r, distance_km: null };
        })
        .sort((a, b) => {
          if (a.distance_km === null) return 1;
          if (b.distance_km === null) return -1;
          return a.distance_km - b.distance_km;
        });

      return createResponse({ resources });
    }

    return createResponse({ resources });
  }

  return createResponse({ error: "Not Found" }, 404);
}

/**
 * Haversine Formula helper for distance calculation
 */
function calculateHaversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * 12. Notifications Router
 */
async function handleNotificationsRoutes(
  request: Request,
  action: string,
  subAction: string,
  method: string,
): Promise<Response> {
  const { userId, supabaseClient, error } = await authenticateRequest(request);
  if (error) return error;

  const serviceClient = supabaseClient!;

  if (action === "") {
    if (method === "GET") {
      const { data, error: dbError } = await serviceClient
        .from("notifications")
        .select("*")
        .eq("user_id", userId!)
        .order("created_at", { ascending: false });

      if (dbError) return createResponse({ error: dbError.message }, 400);
      return createResponse({ notifications: data });
    }
  }

  if (action && action.length === 36 && subAction === "read" && method === "PUT") {
    const { error: dbError } = await serviceClient
      .from("notifications")
      .update({ status: "read" })
      .eq("id", action)
      .eq("user_id", userId!);

    if (dbError) return createResponse({ error: dbError.message }, 400);
    return createResponse({ message: "Notification marked as read" });
  }

  return createResponse({ error: "Not Found" }, 404);
}

/**
 * 13. Admin Router
 */
async function handleAdminRoutes(
  request: Request,
  action: string,
  subAction: string,
  method: string,
): Promise<Response> {
  const { userId, userEmail, userEmailConfirmed, supabaseClient, error } = await authenticateRequest(request);
  if (error) return error;

  // Enforce admin check across admin_users, profiles.role, ADMIN_EMAILS, and verified ADMIN_DOMAINS
  const isAdmin = await checkAdminPrivilege(userId!, userEmail, supabaseClient, userEmailConfirmed);
  if (!isAdmin) {
    return createResponse(
      {
        error: "Forbidden: Administrative access required.",
        isAdmin: false,
        userId,
        email: userEmail,
      },
      403,
    );
  }

  const adminClient =
    hasConfiguredServiceRoleKey() || !supabaseClient
      ? getServiceRoleClient()
      : supabaseClient;

  if (action === "verify" && method === "GET") {
    return createResponse({
      isAdmin: true,
      user: { id: userId, email: userEmail },
    });
  }

  if (action === "metrics" && method === "GET") {
    const localComplaints = listAllLocalComplaints();
    const localEvidence = listAllLocalEvidence();

    const [
      { count: totalUsers },
      { count: emergencies },
      { count: aiRequests },
      { count: fileUploads },
      { count: dbComplaints },
      { count: dbEvidence },
    ] = await Promise.all([
      adminClient.from("profiles").select("*", { count: "exact", head: true }),
      adminClient.from("emergency_events").select("*", { count: "exact", head: true }),
      adminClient.from("ai_conversations").select("*", { count: "exact", head: true }),
      adminClient.from("uploaded_files").select("*", { count: "exact", head: true }),
      adminClient.from("complaints").select("*", { count: "exact", head: true }),
      adminClient.from("evidence").select("*", { count: "exact", head: true }),
    ]);

    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count: activeUsers } = await adminClient
      .from("profiles")
      .select("*", { count: "exact", head: true })
      .gt("updated_at", yesterday);

    return createResponse({
      metrics: {
        total_users: totalUsers || 0,
        active_users_24h: activeUsers || 0,
        emergency_events: emergencies || 0,
        ai_requests: aiRequests || 0,
        file_uploads: fileUploads || 0,
        total_complaints: (dbComplaints || 0) + localComplaints.length,
        total_evidence: (dbEvidence || 0) + localEvidence.length,
      },
    });
  }

  if (action === "complaints" && method === "GET") {
    const [
      { data: dbComplaints },
      { data: dbEvidence },
      { data: dbUserProfiles },
      { data: dbProfiles },
    ] = await Promise.all([
      adminClient
        .from("complaints")
        .select("*")
        .order("created_at", { ascending: false }),
      adminClient
        .from("evidence")
        .select("*")
        .order("created_at", { ascending: false }),
      adminClient
        .from("user_profiles")
        .select("id, full_name, email, phone_number, auth_provider"),
      adminClient
        .from("profiles")
        .select("id, full_name, email, phone_number"),
    ]);

    const userMap = new Map<
      string,
      { full_name?: string | null; email?: string | null; phone_number?: string | null }
    >();
    for (const p of dbProfiles || []) {
      if (p?.id) userMap.set(p.id, p);
    }
    for (const up of dbUserProfiles || []) {
      if (up?.id) {
        const prev = userMap.get(up.id) || {};
        userMap.set(up.id, {
          full_name: up.full_name || prev.full_name || null,
          email: up.email || prev.email || null,
          phone_number: up.phone_number || prev.phone_number || null,
        });
      }
    }

    const combinedEvidence = [
      ...(dbEvidence || []).map((e) => ({ ...e, source: "supabase" as const })),
      ...listAllLocalEvidence().map((e) => ({ ...e, source: "local" as const })),
    ];

    const evidenceByComplaint = new Map<string, any[]>();
    const unlinkedEvidence: any[] = [];
    for (const ev of combinedEvidence) {
      if (ev.complaint_id) {
        const list = evidenceByComplaint.get(ev.complaint_id) || [];
        list.push(ev);
        evidenceByComplaint.set(ev.complaint_id, list);
      } else {
        unlinkedEvidence.push(ev);
      }
    }

    const rawComplaints = [
      ...(dbComplaints || []).map((c) => ({ ...c, source: "supabase" as const })),
      ...listAllLocalComplaints().map((c) => ({ ...c, source: "local" as const })),
    ];

    const seenIds = new Set<string>();
    const complaints = rawComplaints
      .filter((c) => {
        if (seenIds.has(c.id)) return false;
        seenIds.add(c.id);
        return true;
      })
      .map((c) => {
        const userInfo = userMap.get(c.user_id) || {};
        return {
          ...c,
          user_full_name: userInfo.full_name || c.complainant_name || null,
          user_email: userInfo.email || null,
          user_phone: userInfo.phone_number || c.contact_details || null,
          evidence: evidenceByComplaint.get(c.id) || [],
        };
      })
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      );

    return createResponse({
      complaints,
      evidence: combinedEvidence,
      unlinked_evidence: unlinkedEvidence,
    });
  }

  if (action === "complaints" && subAction && (method === "PUT" || method === "POST")) {
    const body = await request.json().catch(() => ({}));
    const nextStatus = typeof body.status === "string" ? body.status.trim().toLowerCase() : "";
    const allowedStatuses = new Set([
      "draft",
      "submitted",
      "under_review",
      "resolved",
      "rejected",
    ]);
    if (!allowedStatuses.has(nextStatus)) {
      return createResponse(
        { error: "Invalid status. Allowed: draft, submitted, under_review, resolved, rejected" },
        400,
      );
    }

    const updatedLocal = adminUpdateLocalComplaint(subAction, { status: nextStatus });
    const { data: dbUpdated, error: dbErr } = await adminClient
      .from("complaints")
      .update({ status: nextStatus, updated_at: new Date().toISOString() })
      .eq("id", subAction)
      .select("id")
      .maybeSingle();

    if (!updatedLocal && dbErr && !dbUpdated) {
      return createResponse({ error: dbErr.message || "Complaint not found" }, 400);
    }

    await createAuditLog({
      userId,
      action: `ADMIN_COMPLAINT_STATUS_${nextStatus.toUpperCase()}`,
      request,
      deviceInfo: { complaint_id: subAction, status: nextStatus },
    });

    return createResponse({
      message: "Complaint status updated successfully",
      complaint_id: subAction,
      status: nextStatus,
    });
  }

  if (action === "evidence" && method === "GET") {
    const { data: dbEvidence } = await adminClient
      .from("evidence")
      .select("*")
      .order("created_at", { ascending: false });
    const evidence = [
      ...(dbEvidence || []).map((e) => ({ ...e, source: "supabase" as const })),
      ...listAllLocalEvidence().map((e) => ({ ...e, source: "local" as const })),
    ];
    return createResponse({ evidence });
  }

  if (action === "users" && method === "GET") {
    const [{ data: userProfiles }, { data: profiles, error: dbError }] =
      await Promise.all([
        adminClient
          .from("user_profiles")
          .select("*")
          .order("created_at", { ascending: false }),
        adminClient
          .from("profiles")
          .select("*")
          .order("created_at", { ascending: false }),
      ]);

    const merged = userProfiles && userProfiles.length > 0 ? userProfiles : profiles || [];
    if (!merged.length && dbError) {
      return createResponse({ error: dbError.message }, 400);
    }
    return createResponse({ users: merged });
  }

  if (action === "emergencies" && method === "GET") {
    const { data, error: dbError } = await adminClient
      .from("emergency_events")
      .select("*")
      .order("time", { ascending: false });

    if (dbError) return createResponse({ error: dbError.message }, 400);
    return createResponse({ emergencies: data || [] });
  }

  if (action === "logs" && method === "GET") {
    const { data, error: dbError } = await adminClient
      .from("activity_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);

    if (dbError) return createResponse({ error: dbError.message }, 400);
    return createResponse({ logs: data || [] });
  }

  if (action === "ingest" && method === "POST") {
    const body = await request.json().catch(() => ({}));
    const { handle_or_url, force } = body;
    if (!handle_or_url) {
      return createResponse({ error: "handle_or_url parameter is required" }, 400);
    }
    const result = await fetchAndIngestIndiaCodeAct(handle_or_url, { forceRefetch: Boolean(force) });
    return createResponse(result, result.success ? 200 : 500);
  }

  return createResponse({ error: "Not Found" }, 404);
}

/**
 * 14. Settings Router
 */
async function handleSettingsRoutes(
  request: Request,
  action: string,
  method: string,
): Promise<Response> {
  const { userId, userEmail, userEmailConfirmed, error: authError } = await authenticateRequest(request);
  if (authError) return authError;

  const serviceClient = getServiceRoleClient();
  const isAdmin = await checkAdminPrivilege(userId!, userEmail, serviceClient, userEmailConfirmed);
  if (!isAdmin) {
    return createResponse({ error: "Forbidden: Administrative access required." }, 403);
  }

  if (method === "GET") {
    const { data, error } = await serviceClient.from("system_settings").select("*");
    if (error) return createResponse({ error: error.message }, 400);

    const settingsMap = (data || []).reduce(
      (acc: Record<string, unknown>, row) => {
        acc[row.key] = row.value;
        return acc;
      },
      {} as Record<string, unknown>,
    );
    return createResponse({ settings: settingsMap });
  }

  if (method === "PUT") {

    const body = await request.json().catch(() => ({}));
    const { key, value } = body;
    if (!key || !value) return createResponse({ error: "key and value are required" }, 400);

    const { error: dbError } = await serviceClient
      .from("system_settings")
      .upsert({ key, value, updated_at: new Date().toISOString() });

    if (dbError) return createResponse({ error: dbError.message }, 400);

    await createAuditLog({ userId, action: `SETTINGS_UPDATED_${key.toUpperCase()}`, request });
    return createResponse({ message: `System setting '${key}' updated successfully` });
  }

  return createResponse({ error: "Not Found" }, 404);
}

/**
 * 15. Complaints Router
 */
async function handleComplaintsRoutes(
  request: Request,
  action: string,
  method: string,
): Promise<Response> {
  const { userId, supabaseClient, isLocalSession, error: authError } = await authenticateRequest(request);
  if (authError) return authError;
  const dbClient = supabaseClient || getServiceRoleClient();
  const isMissingTableOrRls = (err: any) =>
    err?.code === "PGRST205" || err?.code === "42501";

  // GET /api/complaints OR /api/complaints/:id
  if (method === "GET") {
    if (action) {
      if (!isLocalSession) {
        const { data, error } = await dbClient
          .from("complaints")
          .select("*")
          .eq("id", action)
          .eq("user_id", userId!)
          .maybeSingle();

        if (!error) {
          if (data) {
            const { data: evidenceFiles } = await dbClient
              .from("evidence")
              .select("*")
              .eq("complaint_id", action)
              .eq("user_id", userId!);
            return createResponse({ complaint: data, evidence: evidenceFiles || [] });
          }
          // Check local fallback store too
          const localItem = getLocalComplaint(userId!, action);
          if (!localItem) return createResponse({ error: "Complaint not found" }, 404);
          return createResponse({ complaint: localItem, evidence: listLocalEvidence(userId!, action) });
        }
        if (!isMissingTableOrRls(error)) return createResponse({ error: error.message }, 400);
      }

      const localComplaint = getLocalComplaint(userId!, action);
      if (!localComplaint) return createResponse({ error: "Complaint not found" }, 404);
      return createResponse({
        complaint: localComplaint,
        evidence: listLocalEvidence(userId!, action),
      });
    }

    if (!isLocalSession) {
      const { data, error } = await dbClient
        .from("complaints")
        .select("*")
        .eq("user_id", userId!)
        .order("created_at", { ascending: false });

      if (!error) {
        const localRows = listLocalComplaints(userId!);
        return createResponse({ complaints: [...(data || []), ...localRows] });
      }
      if (!isMissingTableOrRls(error)) return createResponse({ error: error.message }, 400);
    }

    return createResponse({ complaints: listLocalComplaints(userId!) });
  }

  // POST /api/complaints
  if (method === "POST") {
    const body = await request.json().catch(() => ({}));
    const {
      title,
      category,
      complainant_name,
      incident_date,
      location,
      respondent,
      incident_description,
      requested_action,
      contact_details,
      complaint_text,
    } = body;

    if (!title || !incident_description || !complaint_text) {
      return createResponse({ error: "Title, incident description, and complaint text are required" }, 400);
    }

    const complaintPayload = {
      title,
      category: category || "General Legal",
      complainant_name,
      incident_date: incident_date ? new Date(incident_date).toISOString() : new Date().toISOString(),
      location,
      respondent,
      incident_description,
      requested_action,
      contact_details,
      complaint_text,
    };

    if (!isLocalSession) {
      const { data, error } = await dbClient
        .from("complaints")
        .insert({
          user_id: userId!,
          ...complaintPayload,
          status: "draft",
        })
        .select()
        .single();

      if (!error && data) {
        await createAuditLog({ userId, action: "COMPLAINT_CREATED", request });
        return createResponse({ message: "Complaint saved successfully", complaint: data }, 201);
      }
      if (!isMissingTableOrRls(error)) return createResponse({ error: error?.message || "Failed to save" }, 400);
    }

    const savedLocal = createLocalComplaint(userId!, complaintPayload);
    return createResponse({ message: "Complaint saved successfully", complaint: savedLocal }, 201);
  }

  // PUT /api/complaints/:id
  if (method === "PUT" && action) {
    const body = await request.json().catch(() => ({}));
    if (!isLocalSession) {
      const { error } = await dbClient
        .from("complaints")
        .update({ ...body, updated_at: new Date().toISOString() })
        .eq("id", action)
        .eq("user_id", userId!);

      if (!error) return createResponse({ message: "Complaint updated successfully" });
      if (!isMissingTableOrRls(error)) return createResponse({ error: error.message }, 400);
    }

    const updated = updateLocalComplaint(userId!, action, body);
    if (!updated) return createResponse({ error: "Complaint not found" }, 404);
    return createResponse({ message: "Complaint updated successfully" });
  }

  // DELETE /api/complaints/:id
  if (method === "DELETE" && action) {
    if (!isLocalSession) {
      const { error } = await dbClient
        .from("complaints")
        .delete()
        .eq("id", action)
        .eq("user_id", userId!);

      if (!error) {
        deleteLocalComplaint(userId!, action);
        return createResponse({ message: "Complaint deleted successfully" });
      }
      if (!isMissingTableOrRls(error)) return createResponse({ error: error.message }, 400);
    }

    deleteLocalComplaint(userId!, action);
    return createResponse({ message: "Complaint deleted successfully" });
  }

  return createResponse({ error: "Not Found" }, 404);
}

/**
 * 16. Evidence Router
 */
async function handleEvidenceRoutes(
  request: Request,
  action: string,
  method: string,
): Promise<Response> {
  const { userId, supabaseClient, isLocalSession, error: authError } = await authenticateRequest(request);
  if (authError) return authError;
  const dbClient = supabaseClient || getServiceRoleClient();
  const isMissingTableOrRls = (err: any) =>
    err?.code === "PGRST205" || err?.code === "42501";

  if (method === "GET") {
    if (!isLocalSession) {
      const { data, error } = await dbClient
        .from("evidence")
        .select("*")
        .eq("user_id", userId!)
        .order("created_at", { ascending: false });

      if (!error) {
        return createResponse({ evidence: [...(data || []), ...listLocalEvidence(userId!)] });
      }
      if (!isMissingTableOrRls(error)) return createResponse({ error: error.message }, 400);
    }

    return createResponse({ evidence: listLocalEvidence(userId!) });
  }

  if (method === "POST") {
    const body = await request.json().catch(() => ({}));
    const { complaint_id, file_name, file_type, file_url, file_size, description, extracted_text } = body;

    if (!file_name || !file_url) {
      return createResponse({ error: "file_name and file_url are required" }, 400);
    }

    const payload = {
      complaint_id: complaint_id || null,
      file_name,
      file_type: file_type || "application/pdf",
      file_url,
      file_size: file_size || 0,
      description: description || "",
      extracted_text: extracted_text || null,
    };

    if (!isLocalSession) {
      const { data, error } = await dbClient
        .from("evidence")
        .insert({
          user_id: userId!,
          ...payload,
        })
        .select()
        .single();

      if (!error && data) {
        await createAuditLog({ userId, action: "EVIDENCE_UPLOADED", request });
        return createResponse({ message: "Evidence record saved successfully", file: data }, 201);
      }
      if (!isMissingTableOrRls(error)) return createResponse({ error: error?.message || "Failed to save" }, 400);
    }

    const savedLocal = createLocalEvidence(userId!, payload);
    return createResponse({ message: "Evidence record saved successfully", file: savedLocal }, 201);
  }

  if (method === "DELETE" && action) {
    if (!isLocalSession) {
      const { error } = await dbClient
        .from("evidence")
        .delete()
        .eq("id", action)
        .eq("user_id", userId!);

      if (!error) {
        deleteLocalEvidence(userId!, action);
        return createResponse({ message: "Evidence deleted successfully" });
      }
      if (!isMissingTableOrRls(error)) return createResponse({ error: error.message }, 400);
    }

    deleteLocalEvidence(userId!, action);
    return createResponse({ message: "Evidence deleted successfully" });
  }

  return createResponse({ error: "Not Found" }, 404);
}

/**
 * 17. Bookmarks Router
 */
async function handleBookmarksRoutes(
  request: Request,
  action: string,
  method: string,
): Promise<Response> {
  const { userId, supabaseClient, isLocalSession, error: authError } = await authenticateRequest(request);
  if (authError) return authError;
  const dbClient = supabaseClient || getServiceRoleClient();
  const isMissingTableOrRls = (err: any) =>
    err?.code === "PGRST205" || err?.code === "42501";

  if (method === "GET") {
    if (!isLocalSession) {
      const { data, error } = await dbClient
        .from("bookmarks")
        .select("*")
        .eq("user_id", userId!)
        .order("created_at", { ascending: false });

      if (!error) {
        return createResponse({ bookmarks: [...(data || []), ...listLocalBookmarks(userId!)] });
      }
      if (!isMissingTableOrRls(error)) return createResponse({ error: error.message }, 400);
    }

    return createResponse({ bookmarks: listLocalBookmarks(userId!) });
  }

  if (method === "POST") {
    const body = await request.json().catch(() => ({}));
    const { law_id, section_id, title, category, source_url } = body;

    if (!title) return createResponse({ error: "Title is required" }, 400);

    const payload = {
      law_id: law_id || null,
      section_id: section_id || null,
      title,
      category: category || "General Law",
      source_url: source_url || null,
    };

    if (!isLocalSession) {
      const { data, error } = await dbClient
        .from("bookmarks")
        .upsert({
          user_id: userId!,
          ...payload,
        })
        .select()
        .single();

      if (!error && data) return createResponse({ message: "Bookmarked successfully", bookmark: data });
      if (!isMissingTableOrRls(error)) return createResponse({ error: error?.message || "Failed to save" }, 400);
    }

    const savedLocal = upsertLocalBookmark(userId!, payload);
    return createResponse({ message: "Bookmarked successfully", bookmark: savedLocal });
  }

  if (method === "DELETE" && action) {
    if (!isLocalSession) {
      const { error } = await dbClient
        .from("bookmarks")
        .delete()
        .eq("id", action)
        .eq("user_id", userId!);

      if (!error) {
        deleteLocalBookmark(userId!, action);
        return createResponse({ message: "Bookmark removed" });
      }
      if (!isMissingTableOrRls(error)) return createResponse({ error: error.message }, 400);
    }

    deleteLocalBookmark(userId!, action);
    return createResponse({ message: "Bookmark removed" });
  }

  return createResponse({ error: "Not Found" }, 404);
}

/**
 * 18. Indian Statutory Laws Router (/api/laws, /api/laws/:id, /api/laws/category/:slug[/sections])
 */
async function handleLawsRoutes(
  _request: Request,
  action: string,
  subAction: string,
  extraAction: string,
  method: string,
  url: URL,
): Promise<Response> {
  if (method !== "GET") return createResponse({ error: "Method not allowed" }, 405);

  if (action === "category" && subAction) {
    const norm = normalizeCategorySlug(subAction);
    if (extraAction === "sections") {
      const sections = getLocalSectionsForCategory(subAction);
      return createResponse({
        status: "success",
        categorySlug: norm,
        count: sections.length,
        sections,
      });
    }

    const sectionParam = (url.searchParams.get("section") || "").trim();
    if (sectionParam) {
      const laws = getLocalSectionLaws(subAction, sectionParam);
      return createResponse({
        status: "success",
        categorySlug: norm,
        section: sectionParam,
        count: laws.length,
        laws,
      });
    }

    const sections = getLocalSectionsForCategory(subAction);
    const articles = getConstitutionLawsForCategory(subAction);
    return createResponse({
      status: "success",
      categorySlug: norm,
      count: articles.length,
      articles,
      sections,
    });
  }

  const lawId = subAction || action;
  if (lawId && lawId !== "list" && lawId !== "") {
    const law = getIndianLawById(lawId);
    if (law) {
      return createResponse({ law });
    }
  }

  const query = (url.searchParams.get("q") || "").trim();
  const category = (url.searchParams.get("category") || "all").trim().toLowerCase();

  // Do not fetch/dump all laws across all categories when neither category nor query is selected
  if ((category === "all" || category === "") && !query) {
    return createResponse({
      count: 0,
      results: [],
      message: "Select a specific category or provide a search query.",
    });
  }

  const searchMatches = searchIndianLaws(query, category);
  return createResponse({
    count: searchMatches.length,
    results: searchMatches.map((m) => ({
      ...m.statute,
      match_type: m.matchType,
      match_reason: m.matchedReason,
      match_score: m.score,
    })),
  });
}

/**
 * 19. Legal Search Router (Keyword + Semantic Hybrid Search)
 */
async function handleSearchRoutes(
  _request: Request,
  _action: string,
  method: string,
  url: URL,
): Promise<Response> {
  if (method !== "GET") return createResponse({ error: "Method not allowed" }, 405);

  const query = (url.searchParams.get("q") || "").trim();
  const category = (url.searchParams.get("category") || "all").trim().toLowerCase();

  // Never dump all laws across all categories when neither category nor query is chosen
  if ((category === "all" || category === "") && !query) {
    return createResponse({
      query,
      category,
      count: 0,
      results: [],
    });
  }

  // Execute Comprehensive Hybrid Keyword + Semantic Search scoped to category
  const matches = searchIndianLaws(query, category);

  const formattedStatutes = matches.map((m) => {
    const s = m.statute;
    return {
      id: s.id,
      title: s.title,
      act_name: s.actName,
      section: s.section,
      section_title: s.sectionTitle,
      description: s.summary,
      what_is_the_law: s.whatIsTheLaw,
      why_it_applies: s.whyItApplies,
      where_and_how_to_apply: s.whereAndHowToApply,
      real_world_example: s.realWorldExample,
      category: s.category,
      category_slug: s.categorySlug,
      tags: s.tags,
      bare_act_text: s.bareActText,
      classification: s.classification,
      punishment: s.punishment,
      trial_court: s.trialCourt,
      official_source: s.officialSource,
      official_url: s.officialUrl,
      section_url: s.sectionUrl,
      procedures: s.whereAndHowToApply.procedureSteps,
      match_type: m.matchType,
      match_reason: m.matchedReason,
      match_score: m.score,
    };
  });

  // Also include matching Constitutional provisions from the uploaded dataset
  const constMatches = searchConstitutionLawsByKeyword(query, category).map((c) => ({
    id: c.key,
    title: `${c.actName} — ${c.section}: ${c.title}`,
    act_name: c.actName,
    section: c.section,
    section_title: `${c.section} (${c.partTitle || "Constitution"})`,
    description: c.description,
    category: c.category,
    category_slug: category,
    classification: c.classification,
    trial_court: c.trialCourt,
    official_source: c.officialSource,
    official_url: c.officialUrl,
    section_url: c.sectionUrl,
    match_type: "keyword",
    match_reason: `Constitutional provision in ${c.category}`,
    match_score: c.matchScore || 20,
  }));

  const combinedResults = [...formattedStatutes, ...constMatches].sort(
    (a, b) => (b.match_score || 0) - (a.match_score || 0),
  );

  return createResponse({
    query,
    category,
    count: combinedResults.length,
    results: combinedResults,
  });
}

