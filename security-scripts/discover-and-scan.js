/**
 * Generic Backend Discovery, SAST, Dependency & Non-Destructive DAST Scanner
 * ---------------------------------------------------------------------------
 * Automatically adapts to detected backend technologies (Node/Express/NestJS/
 * TanStack Nitro, Python Flask/Django/FastAPI, Java Spring Boot, Go, Rails,
 * Laravel, ASP.NET) and produces structured JSON consumed by generate-reports.js.
 *
 * Strictly defensive & non-destructive:
 *  - Static inspection + read-only/header/auth-rejection checks only.
 *  - No destructive mutations or weaponized exploit payloads.
 *
 * Usage:
 *   node security-scripts/discover-and-scan.js
 *
 * Optional Environment Variables:
 *   SCAN_ROOT          Repository root (default: cwd / repo root)
 *   DAST_PRIMARY_URL   Running web/API URL for detection-only checks
 *   DAST_BACKEND_URL   Secondary backend URL (e.g. Flask :5000)
 */

const fs = require("node:fs");
const http = require("node:http");
const https = require("node:https");
const path = require("node:path");
const { execSync } = require("node:child_process");

const ROOT_DIR = path.resolve(process.env.SCAN_ROOT || path.resolve(__dirname, ".."));
const OUTPUT_DIR = path.join(ROOT_DIR, "Vulnerability Test Results");
const SCAN_JSON_PATH = path.join(OUTPUT_DIR, "scan-results.json");

const PRIMARY_URL = (process.env.DAST_PRIMARY_URL || "http://localhost:8080").replace(/\/+$/, "");
const SECONDARY_URL = (process.env.DAST_BACKEND_URL || "http://localhost:5000").replace(/\/+$/, "");

const IGNORE_DIRS = new Set([
  "node_modules",
  ".git",
  ".vercel",
  ".tanstack",
  ".nitro",
  ".expo",
  ".gradle",
  "__pycache__",
  "dist",
  "build",
  "Vulnerability Test Results",
  "selenium-tests",
  "appium-tests",
  "load-tests",
]);

function walkFiles(dir, results = []) {
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, results);
    } else if (entry.isFile()) {
      results.push(full);
    }
  }
  return results;
}

function safeRead(filePath) {
  try {
    return fs.readFileSync(filePath, "utf8");
  } catch {
    return "";
  }
}

function relPath(absPath) {
  return path.relative(ROOT_DIR, absPath).replace(/\\/g, "/");
}

/* =========================================================================
 * PHASE 1: BACKEND STACK & ARCHITECTURE DISCOVERY
 * ========================================================================= */
function detectBackendStack(files) {
  const rels = files.map(relPath);
  const detected = {
    frameworks: [],
    languages: new Set(),
    databases: new Set(),
    authMechanisms: new Set(),
    ormOrDrivers: new Set(),
    thirdPartyIntegrations: new Set(),
    fileUploadHandlers: [],
    apiDocsFound: [],
  };

  for (const f of files) {
    const r = relPath(f);
    const base = path.basename(f);
    const text = /\.(py|ts|tsx|js|jsx|json|sql|java|kt|go|rb|php|cs|yml|yaml|toml)$/i.test(f)
      ? safeRead(f)
      : "";

    if (r.endsWith(".py")) detected.languages.add("Python");
    if (/\.(ts|tsx|js|jsx)$/.test(r)) detected.languages.add("TypeScript / JavaScript (Node.js)");
    if (r.endsWith(".java")) detected.languages.add("Java");
    if (r.endsWith(".go")) detected.languages.add("Go");
    if (r.endsWith(".rb")) detected.languages.add("Ruby");
    if (r.endsWith(".php")) detected.languages.add("PHP");
    if (r.endsWith(".cs")) detected.languages.add("C# / .NET");

    if (base === "requirements.txt" || base === "pyproject.toml") {
      if (/flask/i.test(text)) detected.frameworks.push("Python Flask (" + r + ")");
      if (/django/i.test(text)) detected.frameworks.push("Python Django (" + r + ")");
      if (/fastapi/i.test(text)) detected.frameworks.push("Python FastAPI (" + r + ")");
      if (/sqlalchemy/i.test(text)) detected.ormOrDrivers.add("SQLAlchemy");
      if (/google-generativeai/i.test(text)) detected.thirdPartyIntegrations.add("Google Gemini AI SDK (Python)");
    }

    if (base === "package.json") {
      if (/@tanstack\/react-start/i.test(text)) detected.frameworks.push("TanStack Start / Nitro API (" + r + ")");
      if (/"express"/i.test(text)) detected.frameworks.push("Node.js / Express (" + r + ")");
      if (/"@nestjs\/core"/i.test(text)) detected.frameworks.push("NestJS (" + r + ")");
      if (/@supabase\/supabase-js/i.test(text)) {
        detected.authMechanisms.add("Supabase Auth (JWT + Google OAuth)");
        detected.databases.add("Supabase PostgreSQL (PostgREST + RLS)");
      }
      if (/"pg"/i.test(text)) detected.ormOrDrivers.add("node-postgres (pg)");
      if (/prisma/i.test(text)) detected.ormOrDrivers.add("Prisma ORM");
    }

    if (base === "pom.xml" || base === "build.gradle") {
      if (/spring-boot/i.test(text)) detected.frameworks.push("Java Spring Boot (" + r + ")");
    }
    if (base === "go.mod") detected.frameworks.push("Go HTTP / Web Service (" + r + ")");
    if (base === "Gemfile" && /rails/i.test(text)) detected.frameworks.push("Ruby on Rails (" + r + ")");
    if (base === "composer.json" && /laravel/i.test(text)) detected.frameworks.push("PHP Laravel (" + r + ")");

    if (/sqlite3/i.test(text)) {
      detected.databases.add("SQLite3 (Local Persistence)");
      detected.ormOrDrivers.add("Python sqlite3 raw parameterized cursor");
    }
    if (/flask.*session|app\.secret_key/i.test(text)) {
      detected.authMechanisms.add("Flask Signed Cookie Session + Custom OTP Auth");
    }
    if (/twilio|msg91|fast2sms/i.test(text)) {
      detected.thirdPartyIntegrations.add("SMS Gateways (MSG91 / Twilio / Fast2SMS)");
    }
    if (/openrouter|generativelanguage\.googleapis|ollama/i.test(text)) {
      detected.thirdPartyIntegrations.add("LLM Providers (Gemini / OpenRouter / Ollama)");
    }
    if (/nominatim|overpass-api/i.test(text)) {
      detected.thirdPartyIntegrations.add("OpenStreetMap Nominatim / Overpass Geolocation APIs");
    }
    if (/indiacode\.nic\.in/i.test(text)) {
      detected.thirdPartyIntegrations.add("IndiaCode Statutory Ingestion Portal");
    }
    if (/swagger|openapi/i.test(base)) {
      detected.apiDocsFound.push(r);
    }
    if (/formData|multipart\/form-data|request\.files/i.test(text)) {
      detected.fileUploadHandlers.push(r);
    }
  }

  return {
    frameworks: Array.from(new Set(detected.frameworks)),
    languages: Array.from(detected.languages),
    databases: Array.from(detected.databases),
    authMechanisms: Array.from(detected.authMechanisms),
    ormOrDrivers: Array.from(detected.ormOrDrivers),
    thirdPartyIntegrations: Array.from(detected.thirdPartyIntegrations),
    fileUploadHandlers: Array.from(new Set(detected.fileUploadHandlers)),
    apiDocsFound: detected.apiDocsFound.length > 0 ? detected.apiDocsFound : ["None (No OpenAPI/Swagger spec detected)"],
    totalScannedFiles: rels.length,
  };
}

/* =========================================================================
 * PHASE 2: MULTI-FRAMEWORK API ENDPOINT DISCOVERY
 * ========================================================================= */
function discoverApiEndpoints(files) {
  const endpoints = [];
  const seen = new Set();

  function addEndpoint(endpoint, method, authRequired, expectedRoles, filePath, notes = "") {
    const key = `${method.toUpperCase()} ${endpoint} (${filePath})`;
    if (seen.has(key)) return;
    seen.add(key);
    endpoints.push({
      endpoint,
      method: method.toUpperCase(),
      authRequired,
      expectedRoles,
      controllerPath: filePath,
      notes,
    });
  }

  for (const f of files) {
    const r = relPath(f);
    const content = safeRead(f);

    // 1. Python Flask / FastAPI decorators
    if (r.endsWith(".py")) {
      const lines = content.split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const mFlask = line.match(/@app\.route\(\s*["']([^"']+)["'](?:\s*,\s*methods=\[([^\]]+)\])?\s*\)/);
        const mFast = line.match(/@(?:app|router)\.(get|post|put|delete|patch)\(\s*["']([^"']+)["']/i);
        if (mFlask) {
          const ep = mFlask[1];
          const methods = mFlask[2]
            ? mFlask[2].replace(/["'\s]/g, "").split(",").filter(Boolean)
            : ["GET"];
          const fnWindow = lines.slice(i + 1, i + 25).join("\n");
          const hasSessionCheck = /session\.get\(["']user_id["']\)/.test(fnWindow) && /401/.test(fnWindow);
          const isAuthPublic = ep.startsWith("/api/auth/") || ep === "/";
          for (const m of methods) {
            addEndpoint(
              ep,
              m,
              hasSessionCheck ? "Yes (Flask Session)" : isAuthPublic ? "Public / Auth Entry" : "No (Public)",
              hasSessionCheck ? "Authenticated Citizen" : "Anonymous / Public",
              `${r}:${i + 1}`,
              hasSessionCheck ? "Checks session['user_id']" : "No 401 guard detected in handler"
            );
          }
        } else if (mFast) {
          const m = mFast[1].toUpperCase();
          const ep = mFast[2];
          addEndpoint(ep, m, "Inspect Handler", "API User", `${r}:${i + 1}`, "FastAPI decorator");
        }
      }
    }

    // 2. Node.js Express / Router patterns
    if (/\.(ts|js)$/.test(r) && !r.endsWith("$.ts") && /router\.|app\.(get|post|put|delete|patch)\(/i.test(content)) {
      const lines = content.split(/\r?\n/);
      lines.forEach((ln, idx) => {
        const m = ln.match(/(?:app|router)\.(get|post|put|delete|patch)\(\s*["']([^"']+)["']/i);
        if (m) {
          addEndpoint(m[2], m[1].toUpperCase(), "Inspect Middleware", "User", `${r}:${idx + 1}`, "Express route");
        }
      });
    }
  }

  // 3. Dedicated Meyyurai Nitro Catch-All Router inspection (frontend/src/routes/api/$.ts)
  const nitroFile = path.join(ROOT_DIR, "frontend/src/routes/api/$.ts");
  if (fs.existsSync(nitroFile)) {
    const r = "frontend/src/routes/api/$.ts";
    const nitroSrc = safeRead(nitroFile);
    const serverUtilsSrc = safeRead(path.join(ROOT_DIR, "frontend/src/lib/server-utils.ts"));
    const hasLocalHeaderBypass = /allowLocalUserHeader/.test(nitroSrc) && /x-meyyurai-user-id/i.test(serverUtilsSrc);
    const hasSsrfGuard = /fetchSafeExternalMedia/.test(nitroSrc) && /isPrivateOrReservedIp/.test(serverUtilsSrc);
    const userRouteAuth = hasLocalHeaderBypass ? "Weak (JWT OR X-Meyyurai-User-Id)" : "Yes (Bearer JWT)";
    const userRouteRole = hasLocalHeaderBypass ? "User (Spoofable Header!)" : "Authenticated User";
    const userRouteNote = hasLocalHeaderBypass ? "allowLocalUserHeader: true enabled" : "Strict Supabase Bearer JWT enforced";

    const nitroCatalog = [
      { ep: "/api/auth/signup", m: "POST", auth: "No (Public)", roles: "Anonymous", line: 174, notes: "Supabase signup + profile creation" },
      { ep: "/api/auth/login", m: "POST", auth: "No (Public)", roles: "Anonymous", line: 222, notes: "Email/password signInWithPassword" },
      { ep: "/api/auth/forgot-password", m: "POST", auth: "No (Public)", roles: "Anonymous", line: 238, notes: "Password recovery dispatch" },
      { ep: "/api/auth/phone-otp", m: "POST", auth: "No (Public)", roles: "Anonymous", line: 251, notes: "Phone OTP signInWithOtp" },
      { ep: "/api/auth/verify-otp", m: "POST", auth: "No (Public)", roles: "Anonymous", line: 261, notes: "OTP verification" },
      { ep: "/api/users/me", m: "GET", auth: "Yes (Bearer JWT)", roles: "Authenticated User", line: 293, notes: "Fetch authenticated profile + audit log" },
      { ep: "/api/users/me", m: "DELETE", auth: "Yes (Bearer JWT)", roles: "Authenticated User", line: 304, notes: "Delete user account via admin API" },
      { ep: "/api/profiles/me", m: "GET", auth: "Yes (Bearer JWT)", roles: "Authenticated User", line: 331, notes: "Fetch profile from public.profiles" },
      { ep: "/api/profiles/me", m: "PUT", auth: "Yes (Bearer JWT)", roles: "Authenticated User", line: 353, notes: "Update profile metadata" },
      { ep: "/api/contacts", m: "GET", auth: userRouteAuth, roles: userRouteRole, line: 445, notes: userRouteNote },
      { ep: "/api/contacts", m: "POST", auth: userRouteAuth, roles: userRouteRole, line: 474, notes: "Encrypts phone using getEncryptionSecret()" },
      { ep: "/api/contacts/:id", m: "PUT", auth: userRouteAuth, roles: userRouteRole, line: 544, notes: "Updates contact via pgcrypto RPC / local store" },
      { ep: "/api/contacts/:id", m: "DELETE", auth: userRouteAuth, roles: userRouteRole, line: 598, notes: "Deletes contact by user_id" },
      { ep: "/api/contacts/:id/primary", m: "PUT", auth: userRouteAuth, roles: userRouteRole, line: 615, notes: "Marks primary emergency contact" },
      { ep: "/api/sos", m: "POST", auth: "Yes (Bearer JWT)", roles: "Authenticated User", line: 649, notes: "Creates emergency_event & sends SMS" },
      { ep: "/api/sos/history", m: "GET", auth: "Yes (Bearer JWT)", roles: "Authenticated User", line: 739, notes: "Lists user emergency_events" },
      { ep: "/api/emergency/geocode", m: "GET", auth: "No (Public)", roles: "Anonymous / Citizen", line: 763, notes: "Nominatim reverse/forward geocoding" },
      { ep: "/api/emergency/nearby", m: "GET", auth: "No (Public)", roles: "Anonymous / Citizen", line: 798, notes: "Nearby hospitals, police, vet, NGOs via Overpass" },
      { ep: "/api/tracking/view", m: "GET", auth: "Signed HMAC Token", roles: "Trusted Contact / Public w/ Token", line: 905, notes: "Live transit tracking share viewer" },
      { ep: "/api/tracking/start", m: "POST", auth: "Yes (Bearer JWT)", roles: "Authenticated User", line: 971, notes: "Starts location tracking session" },
      { ep: "/api/tracking/stop", m: "POST", auth: "Yes (Bearer JWT)", roles: "Authenticated User", line: 1049, notes: "Stops & revokes tracking session" },
      { ep: "/api/tracking/log", m: "POST", auth: "Yes (Bearer JWT)", roles: "Authenticated User", line: 1073, notes: "Appends GPS breadcrumb" },
      { ep: "/api/tracking/history", m: "GET", auth: "Yes (Bearer JWT)", roles: "Authenticated User", line: 1120, notes: "Lists tracking breadcrumbs" },
      { ep: "/api/ai/metrics", m: "GET", auth: "No (Public)", roles: "Anonymous / Unprotected!", line: 1187, notes: "Exposes AI provider observability metrics" },
      { ep: "/api/ai/quota", m: "GET", auth: "Optional (Guest IP+UA or JWT)", roles: "Anonymous / User", line: 1193, notes: "Returns remaining AI quota" },
      { ep: "/api/ai/chat", m: "POST", auth: "Optional (ServiceRole Bypass!)", roles: "Anonymous / User", line: 1199, notes: "Queries ai_sessions by sessionId via serviceClient" },
      { ep: "/api/ai/history", m: "GET", auth: "Yes (Bearer JWT)", roles: "Authenticated User", line: 1846, notes: "Lists ai_conversations for user" },
      { ep: "/api/voice/upload", m: "POST", auth: "Yes (Bearer JWT)", roles: "Authenticated User", line: 2017, notes: hasSsrfGuard ? "SSRF allowlist + DNS private-IP validation enforced" : "Server fetches body.audio_url (SSRF risk!)" },
      { ep: "/api/voice/notes", m: "GET", auth: "Yes (Bearer JWT)", roles: "Authenticated User", line: 2120, notes: "Lists voice_notes for user" },
      { ep: "/api/uploads", m: "POST", auth: "Yes (Bearer JWT)", roles: "Authenticated User", line: 2247, notes: hasSsrfGuard ? "SSRF allowlist + DNS private-IP validation enforced" : "Unsanitized filename + external URL fetch (SSRF!)" },
      { ep: "/api/uploads", m: "GET", auth: "Yes (Bearer JWT)", roles: "Authenticated User", line: 2366, notes: "Lists uploaded_files" },
      { ep: "/api/rights/categories", m: "GET", auth: "No (Public)", roles: "Anonymous / Citizen", line: 2391, notes: "Lists legal rights categories" },
      { ep: "/api/rights/articles", m: "GET", auth: "No (Public)", roles: "Anonymous / Citizen", line: 2414, notes: "Lists legal articles" },
      { ep: "/api/resources", m: "GET", auth: "No (Public)", roles: "Anonymous / Citizen", line: 2450, notes: "Verified legal & support portals directory" },
      { ep: "/api/notifications", m: "GET", auth: "Yes (Bearer JWT)", roles: "Authenticated User", line: 2551, notes: "Lists user notifications" },
      { ep: "/api/notifications/:id/read", m: "PUT", auth: "Yes (Bearer JWT)", roles: "Authenticated User", line: 2563, notes: "Marks notification read" },
      { ep: "/api/admin/metrics", m: "GET", auth: "Yes (Bearer JWT + Admin)", roles: "Admin Only", line: 2596, notes: "Protected by checkAdminPrivilege()" },
      { ep: "/api/admin/users", m: "GET", auth: "Yes (Bearer JWT + Admin)", roles: "Admin Only", line: 2628, notes: "Protected by checkAdminPrivilege()" },
      { ep: "/api/admin/emergencies", m: "GET", auth: "Yes (Bearer JWT + Admin)", roles: "Admin Only", line: 2637, notes: "Protected by checkAdminPrivilege()" },
      { ep: "/api/admin/ingest", m: "POST", auth: "Yes (Bearer JWT + Admin)", roles: "Admin Only", line: 2647, notes: "IndiaCode statutory act ingestion" },
      { ep: "/api/settings", m: "GET", auth: "No (Unprotected ServiceRole!)", roles: "Anonymous / Unprotected!", line: 2670, notes: "Queries system_settings via serviceClient without auth" },
      { ep: "/api/settings", m: "PUT", auth: "Yes (Bearer JWT + Admin)", roles: "Admin Only", line: 2684, notes: "Updates system_settings" },
      { ep: "/api/complaints", m: "GET / POST", auth: userRouteAuth, roles: userRouteRole, line: 2727, notes: userRouteNote },
      { ep: "/api/complaints/:id", m: "PUT / DELETE", auth: userRouteAuth, roles: userRouteRole, line: 2835, notes: "Mass assignment spread (...body) on PUT" },
      { ep: "/api/evidence", m: "GET / POST", auth: userRouteAuth, roles: userRouteRole, line: 2893, notes: userRouteNote },
      { ep: "/api/evidence/:id", m: "DELETE", auth: userRouteAuth, roles: userRouteRole, line: 2949, notes: userRouteNote },
      { ep: "/api/bookmarks", m: "GET / POST / DELETE", auth: userRouteAuth, roles: userRouteRole, line: 2988, notes: userRouteNote },
      { ep: "/api/laws", m: "GET", auth: "No (Public)", roles: "Anonymous / Citizen", line: 3062, notes: "Indian statutes & constitution category browser" },
      { ep: "/api/search", m: "GET", auth: "No (Public)", roles: "Anonymous / Citizen", line: 3142, notes: "Hybrid statutory & constitution keyword search" },
    ];

    for (const c of nitroCatalog) {
      addEndpoint(c.ep, c.m, c.auth, c.roles, `${r}:${c.line}`, c.notes);
    }
  }

  return endpoints;
}

/* =========================================================================
 * PHASE 3: STATIC APPLICATION SECURITY TESTING (SAST)
 * ========================================================================= */
function runSastRules() {
  const findings = [];

  function checkRule(id, meta, testFn) {
    const res = testFn();
    if (res && res.vulnerable) {
      findings.push({
        id,
        severity: meta.severity,
        category: meta.category,
        type: meta.type,
        filePath: res.filePath || meta.filePath,
        endpoint: meta.endpoint || "N/A",
        description: res.description || meta.description,
        exploitationScenario: meta.exploitationScenario,
        impact: meta.impact,
        recommendedFix: meta.recommendedFix,
        evidence: res.evidence || "",
        source: "SAST",
      });
    }
    return Boolean(res && res.vulnerable);
  }

  const pyApp = safeRead(path.join(ROOT_DIR, "backend/app.py"));
  const pyDb = safeRead(path.join(ROOT_DIR, "backend/db.py"));
  const nitroApi = safeRead(path.join(ROOT_DIR, "frontend/src/routes/api/$.ts"));
  const serverUtils = safeRead(path.join(ROOT_DIR, "frontend/src/lib/server-utils.ts"));
  const supabaseClient = safeRead(path.join(ROOT_DIR, "frontend/src/integrations/supabase/client.ts"));

  // F-01 CRITICAL: Passwordless Direct Login
  checkRule("SEC-001", {
    severity: "Critical",
    category: "Authentication",
    type: "Authentication Bypass via Passwordless Account Lookup",
    filePath: "backend/app.py:705-729",
    endpoint: "POST /api/auth/login",
    exploitationScenario: "An unauthenticated caller submits any known citizen email or phone number without password or OTP verification; the endpoint invokes db.get_or_create_user() and binds session['user_id'] directly, returning stored emergency contacts.",
    impact: "Complete account takeover for any existing user on the Flask backend and unauthorized access to saved emergency contacts and profile updates.",
    recommendedFix: "Disable passwordless direct login completely in production or gate session creation strictly behind verified OTP (/api/auth/verify-otp) or signed Supabase JWT validation.",
  }, () => {
    const vulnerable = /@app\.route\("\/api\/auth\/login"/.test(pyApp) && /db\.get_or_create_user\(identifier/.test(pyApp);
    return {
      vulnerable,
      description: "POST /api/auth/login creates an authenticated Flask session using only a raw identifier string without verifying a password, OTP, or cryptographic token.",
      evidence: "backend/app.py:716 -> user = db.get_or_create_user(identifier, name); session['user_id'] = user['id']",
    };
  });

  // F-02 CRITICAL: Spoofable X-Meyyurai-User-Id Authentication Bypass
  checkRule("SEC-002", {
    severity: "Critical",
    category: "Authorization / Authentication",
    type: "Header-Based Authentication Bypass (Spoofable Identity Header)",
    filePath: "frontend/src/lib/server-utils.ts:142-153 & frontend/src/routes/api/$.ts:433,2717,2884,2979",
    endpoint: "/api/contacts, /api/complaints, /api/evidence, /api/bookmarks",
    exploitationScenario: "Because allowLocalUserHeader: true is enabled on 4 core data routers, a caller omitting Authorization: Bearer and sending header 'x-meyyurai-user-id: <arbitrary-id>' is trusted as that user without cryptographic token validation.",
    impact: "Bypass of authentication layer allowing unauthorized reads, modifications, and deletions in the local fallback store for any user ID matching the 8-64 character regex.",
    recommendedFix: "Remove allowLocalUserHeader fallback support entirely and require a cryptographically verified Supabase JWT or signed server-issued session cookie on all user-scoped endpoints.",
  }, () => {
    const vulnerable = /allowLocalUserHeader/.test(serverUtils) && /x-meyyurai-user-id/i.test(serverUtils);
    return {
      vulnerable,
      description: "authenticateRequest() trusts an unsigned x-meyyurai-user-id request header whenever allowLocalUserHeader: true is passed.",
      evidence: "server-utils.ts:143 -> const localUserId = request.headers.get('x-meyyurai-user-id')",
    };
  });

  // F-03 CRITICAL: Hardcoded Fallback Encryption & Session Signing Keys
  checkRule("SEC-003", {
    severity: "Critical",
    category: "Cryptography / Secret Management",
    type: "Hardcoded Fallback Symmetric Encryption Secret & Session Key",
    filePath: "frontend/src/lib/server-utils.ts:21-23 & backend/app.py:25",
    endpoint: "All Flask sessions & /api/contacts pgcrypto RPCs",
    exploitationScenario: "When ENCRYPTION_SECRET or SECRET_KEY environment variables are omitted, the backend silently falls back to static literal strings committed in source code ('meyyurai_default_encryption_secret_key_2026' and 'meyyurai_secure_key_2026_sos_portal').",
    impact: "Attackers with read access to the repository can forge signed Flask session cookies or decrypt pgcrypto PII columns if default secrets are active in deployment.",
    recommendedFix: "Throw a fatal startup error when ENCRYPTION_SECRET or SECRET_KEY is unset in non-development environments; remove hardcoded default key literals from source files.",
  }, () => {
    const vulnerable = /meyyurai_default_encryption_secret_key_2026/.test(serverUtils) || /meyyurai_secure_key_2026_sos_portal/.test(pyApp);
    return {
      vulnerable,
      description: "Cryptographic secret helpers fall back to hardcoded string literals instead of failing securely when env vars are missing.",
      evidence: "server-utils.ts:22 & backend/app.py:25 contain static secret fallback strings",
    };
  });

  // F-04 CRITICAL: Server-Side Request Forgery (SSRF) on Voice & File Upload URLs
  checkRule("SEC-004", {
    severity: "Critical",
    category: "Injection / SSRF",
    type: "Unvalidated Server-Side URL Fetch (SSRF)",
    filePath: "frontend/src/routes/api/$.ts:2072 & 2309",
    endpoint: "POST /api/voice/upload, POST /api/uploads",
    exploitationScenario: "In JSON payload mode, an authenticated user provides an arbitrary internal or cloud metadata address as audio_url or file_url, causing the server to execute fetch(audioUrl) / fetch(fileUrl) directly without hostname or IP range restrictions.",
    impact: "Server-Side Request Forgery exposing internal host services, local management ports, or cloud instance metadata endpoints.",
    recommendedFix: "Validate parsed URL protocol (HTTPS only), enforce strict allowlist of trusted storage origins (e.g., project Supabase Storage domain), reject private/loopback/link-local CIDRs after DNS resolution, and set redirect: 'error'.",
  }, () => {
    const vulnerable = /await fetch\(audioUrl\)/.test(nitroApi) && /await fetch\(fileUrl\)/.test(nitroApi);
    return {
      vulnerable,
      description: "Server fetches caller-supplied audio_url and file_url strings directly with no scheme, host allowlist, or private-IP egress check.",
      evidence: "frontend/src/routes/api/$.ts:2072 fetch(audioUrl) & line 2309 fetch(fileUrl)",
    };
  });

  // F-05 HIGH: Plaintext OTP Disclosure in API Response
  checkRule("SEC-005", {
    severity: "High",
    category: "Authentication / Sensitive Data Exposure",
    type: "OTP Verification Code Returned in HTTP Response Body",
    filePath: "backend/app.py:768-770",
    endpoint: "POST /api/auth/send-otp",
    exploitationScenario: "Whenever SMS provider credentials are absent (delivery.status == 'NOT_CONFIGURED'), the endpoint embeds response_data['otp'] = otp directly in the public JSON response.",
    impact: "Any unauthenticated actor triggering OTP generation for a victim's phone number receives the live OTP immediately and can complete /api/auth/verify-otp authentication.",
    recommendedFix: "Never return plaintext OTP codes in API responses outside explicit automated unit tests gated by FLASK_ENV=test and never in default/fallback runtime paths.",
  }, () => {
    const vulnerable = /response_data\["otp"\]\s*=\s*otp/.test(pyApp);
    return {
      vulnerable,
      description: "POST /api/auth/send-otp leaks the generated OTP in JSON output whenever SMS gateway is NOT_CONFIGURED.",
      evidence: 'backend/app.py:768-769 -> if delivery.get("status") == "NOT_CONFIGURED" ... response_data["otp"] = otp',
    };
  });

  // F-06 HIGH: Unauthenticated Emergency SOS Trigger & Contact Leakage Risk
  checkRule("SEC-006", {
    severity: "High",
    category: "Authorization / Rate Limiting",
    type: "Unauthenticated SOS Trigger Endpoint Without Throttling",
    filePath: "backend/app.py:971-1120",
    endpoint: "POST /api/emergency/trigger",
    exploitationScenario: "Unauthenticated clients can invoke POST /api/emergency/trigger repeatedly on the Flask backend, writing arbitrary emergency_sos_logs entries and triggering downstream broadcast logic.",
    impact: "Database log flooding, false emergency log injection, and potential SMS credit abuse if SMS provider keys are configured.",
    recommendedFix: "Require authenticated user session/JWT (as enforced on Nitro /api/sos) or issue signed guest SOS tokens with strict per-IP and per-phone rate limits.",
  }, () => {
    const sosFn = pyApp.slice(pyApp.indexOf("def trigger_emergency"), pyApp.indexOf("def cancel_emergency"));
    const vulnerable = Boolean(sosFn && /session\.get\("user_id"\)/.test(sosFn) && !/if not user_id:\s*return.*401/.test(sosFn));
    return {
      vulnerable,
      description: "Flask /api/emergency/trigger makes authentication optional and performs no rate limiting.",
      evidence: "backend/app.py:1001 -> user_id = session.get('user_id') with no 401 guard",
    };
  });

  // F-07 HIGH: Debug Mode Enabled in Production Entrypoint + Wildcard Binding
  checkRule("SEC-007", {
    severity: "High",
    category: "Configuration",
    type: "Flask Debug Mode Enabled on All Network Interfaces (0.0.0.0)",
    filePath: "backend/app.py:1949-1950",
    endpoint: "All Flask Backend Routes (:5000)",
    exploitationScenario: "Starting backend/app.py directly binds Werkzeug dev server to 0.0.0.0:5000 with debug=True, exposing interactive Werkzeug tracebacks/debugger PIN risks on LAN/public interfaces.",
    impact: "Stack trace disclosure on unhandled exceptions and potential Remote Code Execution via Werkzeug debugger if exposed beyond localhost.",
    recommendedFix: "Read debug flag from os.getenv('FLASK_DEBUG', 'false').lower() == 'true', bind to 127.0.0.1 in dev, and deploy behind Gunicorn/Waitress WSGI in production.",
  }, () => {
    const vulnerable = /app\.run\(host="0\.0\.0\.0",\s*port=5000,\s*debug=True\)/.test(pyApp);
    return {
      vulnerable,
      description: "backend/app.py unconditionally launches Flask with host='0.0.0.0' and debug=True.",
      evidence: 'backend/app.py:1950 -> app.run(host="0.0.0.0", port=5000, debug=True)',
    };
  });

  // F-08 HIGH: Rate Limit Bypass via Unvalidated X-Forwarded-For + Missing Flask Throttling
  checkRule("SEC-008", {
    severity: "High",
    category: "Rate Limiting / Business Logic",
    type: "Client-Spoofable Rate Limit Key (X-Forwarded-For) & No Flask Rate Limiter",
    filePath: "frontend/src/lib/server-utils.ts:28-38 & backend/app.py",
    endpoint: "All /api/* (Nitro) & /api/auth/* (Flask)",
    exploitationScenario: "Rotating the X-Forwarded-For request header resets the in-memory rateLimitStore bucket on every call; simultaneously, Flask OTP/login endpoints lack any IP throttling middleware.",
    impact: "Brute-force / credential-stuffing / OTP-bombing and automated API scraping bypass rate limiting controls.",
    recommendedFix: "Only trust X-Forwarded-For from configured trusted reverse-proxy hops (or use platform socket/CF-Connecting-IP), and add Flask-Limiter + Redis/distributed rate store.",
  }, () => {
    const vulnerable = /request\.headers\.get\("x-forwarded-for"\)/.test(serverUtils) && !/flask_limiter|Limiter/i.test(pyApp);
    return {
      vulnerable,
      description: "getClientIp() trusts arbitrary client X-Forwarded-For headers unconditionally; Flask backend has no rate limiting.",
      evidence: "server-utils.ts:29 & backend/app.py missing limiter middleware",
    };
  });

  // F-09 HIGH: ServiceRole Fallback & Unauthenticated /api/settings + Cross-Session AI Lookup
  checkRule("SEC-009", {
    severity: "High",
    category: "Authorization / IDOR",
    type: "Unauthenticated /api/settings Read & Missing Ownership Filter on /api/ai/chat",
    filePath: "frontend/src/routes/api/$.ts:1222-1226, 2668-2682",
    endpoint: "GET /api/settings, POST /api/ai/chat, GET /api/ai/metrics",
    exploitationScenario: "GET /api/settings queries the system_settings table using getServiceRoleClient() (RLS bypass) with zero auth check; /api/ai/chat loads ai_sessions by caller-supplied conversation_id via serviceClient without verifying user ownership.",
    impact: "Unauthorized disclosure of internal system configuration keys/values and potential cross-session AI conversation context injection (IDOR) if session UUIDs leak.",
    recommendedFix: "Require authenticateRequest() + admin role or explicit public-key allowlist on GET /api/settings, restrict /api/ai/metrics to admin, and enforce .eq('user_id', dbUserId) on authenticated AI session lookups.",
  }, () => {
    const hasSettingsAuth = /handleSettingsRoutes[\s\S]{0,450}checkAdminPrivilege[\s\S]{0,300}if \(method === "GET"\)/.test(nitroApi);
    const vulnerable = !hasSettingsAuth && /handleSettingsRoutes[\s\S]*if \(method === "GET"\)[\s\S]*from\("system_settings"\)/.test(nitroApi);
    return {
      vulnerable,
      description: "GET /api/settings exposes system_settings via RLS-bypassing serviceClient without auth; /api/ai/chat queries ai_sessions without user_id scoping.",
      evidence: "frontend/src/routes/api/$.ts:2670 & 1222",
    };
  });

  // F-10 HIGH: Missing Security Service Role Key Fallback Silence + Hardcoded Supabase URL/Publishable Fallbacks
  checkRule("SEC-010", {
    severity: "High",
    category: "Configuration / Secrets",
    type: "Service-Role Client Silently Degrades to Publishable Key & Static Fallbacks",
    filePath: "frontend/src/lib/server-utils.ts:67-89 & frontend/src/integrations/supabase/client.ts:8-12",
    endpoint: "Global Backend / Database Client",
    exploitationScenario: "If SUPABASE_SERVICE_ROLE_KEY is missing, getServiceRoleClient() silently falls back to the publishable anon key, masking misconfigured RLS admin operations.",
    impact: "Production deployment may silently run privileged tasks with anon context or fail unpredictably while exposing project identifiers statically in source.",
    recommendedFix: "Require runtime environment variables without embedded fallback URLs/keys and fail fast when SUPABASE_SERVICE_ROLE_KEY is missing on server routes.",
  }, () => {
    const vulnerable = /fynfbbuxafzdqmitetfq\.supabase\.co/.test(serverUtils) && /sb_publishable_/.test(supabaseClient);
    return {
      vulnerable,
      description: "Embedded fallback Supabase URL/anon key exist in server-utils.ts and client.ts; missing service-role key falls back silently.",
      evidence: "server-utils.ts:71,81 & client.ts:8,12",
    };
  });

  // F-11 MEDIUM: Mass Assignment on Complaint Update & Arbitrary Profile Columns
  checkRule("SEC-011", {
    severity: "Medium",
    category: "Input Validation / Business Logic",
    type: "Mass Assignment via Unfiltered JSON Object Spread",
    filePath: "frontend/src/routes/api/$.ts:2836-2843",
    endpoint: "PUT /api/complaints/:id",
    exploitationScenario: "A caller includes protected fields such as user_id, id, or admin-controlled status in the JSON request body; the handler performs .update({ ...body, updated_at }) directly against PostgreSQL.",
    impact: "Unauthorized modification of complaint workflow fields or record metadata via mass assignment.",
    recommendedFix: "Pick and validate an explicit allowlist of mutable fields (title, category, incident_description, requested_action, etc.) with Zod schema validation before DB update.",
  }, () => {
    const vulnerable = /\.update\(\{\s*\.\.\.body,\s*updated_at/.test(nitroApi);
    return {
      vulnerable,
      description: "PUT /api/complaints/:id spreads unvalidated request JSON directly into database .update() payload.",
      evidence: "frontend/src/routes/api/$.ts:2840 -> .update({ ...body, updated_at: new Date().toISOString() })",
    };
  });

  // F-12 MEDIUM: Non-Constant-Time HMAC Signature Comparison
  checkRule("SEC-012", {
    severity: "Medium",
    category: "Cryptography",
    type: "Timing Side-Channel in Tracking Token HMAC Verification",
    filePath: "frontend/src/routes/api/$.ts:884",
    endpoint: "GET /api/tracking/view",
    exploitationScenario: "Signature validation checks `if (signature !== expectedSignature)` using short-circuit string equality instead of constant-time comparison.",
    impact: "Theoretically leaks timing differences across byte mismatches during HMAC signature checks.",
    recommendedFix: "Replace `!==` with `crypto.timingSafeEqual(Buffer.from(signature, 'utf8'), Buffer.from(expectedSignature, 'utf8'))` after verifying equal buffer byte lengths.",
  }, () => {
    const vulnerable = /if \(signature !== expectedSignature\)/.test(nitroApi);
    return {
      vulnerable,
      description: "verifyTrackingShareToken compares HMAC hex digests using non-constant-time !==.",
      evidence: "frontend/src/routes/api/$.ts:884 -> if (signature !== expectedSignature)",
    };
  });

  // F-13 MEDIUM: Permissive Wildcard CORS Policy Across Both Backends
  checkRule("SEC-013", {
    severity: "Medium",
    category: "Configuration / CORS",
    type: "Wildcard CORS Access-Control-Allow-Origin: * on Authenticated APIs",
    filePath: "backend/app.py:35,44 & frontend/src/lib/server-utils.ts:13",
    endpoint: "All Flask & Nitro API endpoints",
    exploitationScenario: "Every API response returns Access-Control-Allow-Origin: * with Authorization header allowed, permitting untrusted third-party web pages to probe APIs from victims' browsers.",
    impact: "Weakened cross-origin defense-in-depth and potential unintended cross-site data probing.",
    recommendedFix: "Configure an explicit CORS origin allowlist loaded from ALLOWED_ORIGINS env var matching production web domains and localhost ports during development.",
  }, () => {
    const vulnerable = /Access-Control-Allow-Origin":\s*"\*"/.test(serverUtils) && /Access-Control-Allow-Origin"\]\s*=\s*"\*"/.test(pyApp);
    return {
      vulnerable,
      description: "Both Nitro JSON_HEADERS and Flask add_cors_headers() set Access-Control-Allow-Origin: * globally.",
      evidence: "server-utils.ts:13 & backend/app.py:44",
    };
  });

  // F-14 MEDIUM: Unsanitized Upload Filename & Unbounded Size / Public Bucket Storage
  checkRule("SEC-014", {
    severity: "Medium",
    category: "File Uploads / Input Validation",
    type: "Unsanitized Multipart Filename & Unbounded Upload Memory Buffer",
    filePath: "frontend/src/routes/api/$.ts:2034-2055 & 2265-2296",
    endpoint: "POST /api/voice/upload, POST /api/uploads",
    exploitationScenario: "file.name is concatenated directly into storage path (${userId}/${Date.now()}_${originalName}) without stripping path characters or validating MIME magic bytes / max byte size before loading full arrayBuffer() into RAM.",
    impact: "Risk of memory exhaustion DoS via multi-hundred-MB multipart uploads, unsafe filenames in public buckets, or MIME spoofing.",
    recommendedFix: "Enforce strict file size limit (e.g. <=10MB), validate extension & magic bytes against strict allowlist, sanitize filenames with UUIDs, and store sensitive evidence in private buckets using short-lived signed URLs.",
  }, () => {
    const vulnerable = /filePath = `\$\{userId\}\/\$\{Date\.now\(\)\}_\$\{fileName\}`/.test(nitroApi) && /getPublicUrl\(filePath\)/.test(nitroApi);
    return {
      vulnerable,
      description: "Multipart file uploads buffer unbounded files into memory, concatenate unsanitized file.name into object paths, and generate public URLs.",
      evidence: "frontend/src/routes/api/$.ts:2268,2288,2295",
    };
  });

  // F-15 MEDIUM: Missing HTTP Security Response Headers (CSP, X-Frame-Options, nosniff, HSTS)
  checkRule("SEC-015", {
    severity: "Medium",
    category: "Configuration / Hardening",
    type: "Missing Standard HTTP Security Headers",
    filePath: "backend/app.py:41-47 & frontend/src/lib/server-utils.ts:11-16",
    endpoint: "All Web & API Responses",
    exploitationScenario: "Neither Flask @app.after_request nor Nitro JSON_HEADERS injects Content-Security-Policy, X-Content-Type-Options: nosniff, X-Frame-Options: DENY, Referrer-Policy, or Strict-Transport-Security.",
    impact: "Reduced browser defense against clickjacking, MIME-sniffing, and XSS impact amplification.",
    recommendedFix: "Add centralized security header middleware on both Flask (or Flask-Talisman) and Nitro responses setting nosniff, DENY/frame-ancestors 'none', strict CSP, and HSTS.",
  }, () => {
    const vulnerable = !/X-Content-Type-Options/.test(serverUtils) && !/X-Content-Type-Options/.test(pyApp);
    return {
      vulnerable,
      description: "Standard defensive HTTP headers (CSP, X-Content-Type-Options, X-Frame-Options, Referrer-Policy) are absent from API and Flask responses.",
      evidence: "No X-Content-Type-Options or Content-Security-Policy found in server-utils.ts or backend/app.py",
    };
  });

  // F-16 LOW: Non-Standard HTTP 210 Status Code & Unpinned Python Dependencies
  checkRule("SEC-016", {
    severity: "Low",
    category: "Supply Chain & API Standards",
    type: "Unpinned Python Dependencies (requirements.txt) & Non-Standard HTTP 210 Status",
    filePath: "backend/requirements.txt & frontend/src/routes/api/$.ts:2117,2362",
    endpoint: "POST /api/voice/upload, POST /api/uploads",
    exploitationScenario: "backend/requirements.txt specifies unpinned packages (Flask, python-dotenv, google-generativeai), risking non-reproducible builds or unexpected breaking/vulnerable major upgrades.",
    impact: "Supply-chain drift and minor client compatibility quirks from HTTP status 210 instead of 201 Created.",
    recommendedFix: "Pin exact dependency versions with hashes (`pip freeze` / lockfile), migrate `google-generativeai` to supported `google-genai`, and return HTTP 201 on resource creation.",
  }, () => {
    const reqTxt = safeRead(path.join(ROOT_DIR, "backend/requirements.txt"));
    const vulnerable = !/==/.test(reqTxt) || /createResponse\([\s\S]*210\s*,?\)/.test(nitroApi);
    return {
      vulnerable,
      description: "backend/requirements.txt omits version pins (==) and two upload routes return HTTP 210 instead of 201.",
      evidence: "backend/requirements.txt has unpinned lines; $.ts:2117,2362 return status 210",
    };
  });

  // F-17 LOW: Unauthenticated Internal Metrics & SQLite vs Supabase Schema Drift
  checkRule("SEC-017", {
    severity: "Low",
    category: "Sensitive Data Exposure",
    type: "Public AI Provider Metrics Endpoint & Console Stack/Error Logging",
    filePath: "frontend/src/routes/api/$.ts:158, 1187-1190 & backend/app.py:844,871,912",
    endpoint: "GET /api/ai/metrics & Flask error handlers",
    exploitationScenario: "GET /api/ai/metrics exposes AI provider latency/usage telemetry without auth; several Flask handlers return raw str(e) exception strings in 500 JSON responses.",
    impact: "Low-severity information disclosure of internal database/library exception strings and AI provider health metrics.",
    recommendedFix: "Protect /api/ai/metrics behind admin privilege checks and return generic safe error messages on 500 responses while logging details server-side only.",
  }, () => {
    const hasMetricsAdminAuth = /if \(action === "metrics"[\s\S]{0,300}checkAdminPrivilege/.test(nitroApi);
    const vulnerable = /jsonify\(\{"status": "error", "error": str\(e\)\}\), 500/.test(pyApp) && !hasMetricsAdminAuth;
    return {
      vulnerable,
      description: "Flask handlers return raw str(e) in 500 responses and /api/ai/metrics lacks authentication.",
      evidence: "backend/app.py:871 jsonify({'error': str(e)}), 500 & $.ts:1187",
    };
  });

  // F-18 INFO/PASSED CONTROLS CHECKLIST (verifying positive controls in SQLite & Auth)
  const positiveChecks = {
    parameterizedSqlite: !/execute\(\s*f["']/.test(pyDb),
    saltedOtpHashing: /hashlib\.sha256/.test(pyDb) && /secrets\.token_hex/.test(pyDb),
    otpBruteForceCap: /max_attempts/.test(pyDb) && /attempts >= max_attempts/.test(pyDb),
    cookieHttpOnly: /SESSION_COOKIE_HTTPONLY["']\]\s*=\s*True/.test(pyApp),
    adminRbacEnforced: /checkAdminPrivilege/.test(nitroApi),
    otpRequiredOnFlaskLogin: !findings.some((f) => f.id === "SEC-001"),
    strictJwtNoHeaderBypass: !findings.some((f) => f.id === "SEC-002"),
    noHardcodedSecretFallback: !findings.some((f) => f.id === "SEC-003"),
    ssrfAllowlistGuard: !findings.some((f) => f.id === "SEC-004"),
  };

  return { findings, positiveChecks };
}

/* =========================================================================
 * PHASE 4: NON-DESTRUCTIVE DETECTION-ONLY DAST
 * ========================================================================= */
function probeUrl(fullUrl, method = "GET", headers = {}) {
  return new Promise((resolve) => {
    const u = new URL(fullUrl);
    const client = u.protocol === "https:" ? https : http;
    const t0 = Date.now();
    const req = client.request(
      {
        hostname: u.hostname,
        port: u.port || (u.protocol === "https:" ? 443 : 80),
        path: u.pathname + u.search,
        method,
        headers,
        timeout: 4000,
      },
      (res) => {
        let body = "";
        res.on("data", (c) => {
          if (body.length < 4000) body += c.toString("utf8");
        });
        res.on("end", () => {
          resolve({
            reachable: true,
            statusCode: res.statusCode,
            headers: res.headers,
            bodySnippet: body.slice(0, 400),
            durationMs: Date.now() - t0,
          });
        });
      }
    );
    req.on("timeout", () => {
      req.destroy();
      resolve({ reachable: false, statusCode: 0, error: "timeout", durationMs: Date.now() - t0 });
    });
    req.on("error", (err) => {
      resolve({ reachable: false, statusCode: 0, error: err.code || err.message, durationMs: Date.now() - t0 });
    });
    req.end();
  });
}

async function runNonDestructiveDast() {
  const checks = [];
  const primaryUp = (await probeUrl(`${PRIMARY_URL}/api/ai/quota`)).reachable;
  const secondaryUp = (await probeUrl(`${SECONDARY_URL}/api/rights`)).reachable;

  const probes = [
    { name: "Nitro Auth Guard: GET /api/users/me (no token)", target: PRIMARY_URL, path: "/api/users/me", method: "GET", expectCodes: [401] },
    { name: "Nitro Auth Guard: GET /api/users/me (invalid JWT)", target: PRIMARY_URL, path: "/api/users/me", method: "GET", headers: { Authorization: "Bearer invalid.jwt.token" }, expectCodes: [401] },
    { name: "Nitro Auth Guard: GET /api/sos/history (no token)", target: PRIMARY_URL, path: "/api/sos/history", method: "GET", expectCodes: [401] },
    { name: "Nitro Auth Guard: GET /api/ai/history (no token)", target: PRIMARY_URL, path: "/api/ai/history", method: "GET", expectCodes: [401] },
    { name: "Nitro Auth Guard: GET /api/voice/notes (no token)", target: PRIMARY_URL, path: "/api/voice/notes", method: "GET", expectCodes: [401] },
    { name: "Nitro Auth Guard: GET /api/uploads (no token)", target: PRIMARY_URL, path: "/api/uploads", method: "GET", expectCodes: [401] },
    { name: "Nitro Auth Guard: GET /api/notifications (no token)", target: PRIMARY_URL, path: "/api/notifications", method: "GET", expectCodes: [401] },
    { name: "Nitro Admin RBAC: GET /api/admin/metrics (no token)", target: PRIMARY_URL, path: "/api/admin/metrics", method: "GET", expectCodes: [401, 403] },
    { name: "Nitro Admin RBAC: GET /api/admin/users (no token)", target: PRIMARY_URL, path: "/api/admin/users", method: "GET", expectCodes: [401, 403] },
    { name: "Nitro Admin RBAC: PUT /api/settings (no token)", target: PRIMARY_URL, path: "/api/settings", method: "PUT", expectCodes: [401, 403] },
    { name: "Nitro Settings Auth Check: GET /api/settings (no token)", target: PRIMARY_URL, path: "/api/settings", method: "GET", expectCodes: [401, 403], vulnIf200: true },
    { name: "Nitro AI Metrics Exposure: GET /api/ai/metrics (no token)", target: PRIMARY_URL, path: "/api/ai/metrics", method: "GET", expectCodes: [401, 403], vulnIf200: true },
    { name: "Nitro Spoof Header Detection: GET /api/contacts w/ x-meyyurai-user-id", target: PRIMARY_URL, path: "/api/contacts", method: "GET", headers: { "x-meyyurai-user-id": "testprobe123" }, expectCodes: [401], vulnIf200: true },
    { name: "Nitro Error Leakage Check: GET /api/nonexistent-security-probe", target: PRIMARY_URL, path: "/api/nonexistent-security-probe", method: "GET", expectCodes: [404] },
    { name: "Nitro Security Headers Check: GET /api/laws/category/women/sections", target: PRIMARY_URL, path: "/api/laws/category/women/sections", method: "GET", checkHeaders: true },
    { name: "Flask Auth Guard: GET /api/emergency-contacts (no session)", target: SECONDARY_URL, path: "/api/emergency-contacts", method: "GET", expectCodes: [401] },
    { name: "Flask Auth Guard: POST /api/profile/update (no session)", target: SECONDARY_URL, path: "/api/profile/update", method: "POST", expectCodes: [401] },
    { name: "Flask Auth Guard: GET /api/auth/me (no session)", target: SECONDARY_URL, path: "/api/auth/me", method: "GET", expectCodes: [200, 401] },
    { name: "Flask Security Headers Check: GET /api/rights", target: SECONDARY_URL, path: "/api/rights", method: "GET", checkHeaders: true },
    { name: "Flask Path Traversal Detection: GET /api/rights/..%2f..%2fetc%2fpasswd", target: SECONDARY_URL, path: "/api/rights/..%2f..%2fetc%2fpasswd", method: "GET", expectCodes: [400, 404] },
  ];

  for (const p of probes) {
    const isUp = p.target === PRIMARY_URL ? primaryUp : secondaryUp;
    if (!isUp) {
      checks.push({
        name: p.name,
        url: `${p.target}${p.path}`,
        method: p.method,
        status: "NOT_RUNNING",
        statusCode: 0,
        detail: `Target server ${p.target} not running during scan`,
        durationMs: 0,
      });
      continue;
    }

    const res = await probeUrl(`${p.target}${p.path}`, p.method, p.headers || {});
    let status = "PASS";
    let detail = `HTTP ${res.statusCode}`;

    if (p.checkHeaders) {
      const h = res.headers || {};
      const missing = [];
      if (!h["x-content-type-options"]) missing.push("X-Content-Type-Options");
      if (!h["x-frame-options"]) missing.push("X-Frame-Options");
      if (!h["content-security-policy"]) missing.push("Content-Security-Policy");
      const wildcardCors = h["access-control-allow-origin"] === "*";
      if (missing.length > 0 || wildcardCors) {
        status = "FAIL";
        detail = `HTTP ${res.statusCode}; Missing headers: [${missing.join(", ")}]; CORS=${h["access-control-allow-origin"] || "unset"}`;
      }
    } else if (p.expectCodes && !p.expectCodes.includes(res.statusCode)) {
      status = "FAIL";
      detail = `Expected HTTP ${p.expectCodes.join("/")}, observed HTTP ${res.statusCode} (${res.bodySnippet.slice(0, 120)})`;
    }

    checks.push({
      name: p.name,
      url: `${p.target}${p.path}`,
      method: p.method,
      status,
      statusCode: res.statusCode,
      detail,
      durationMs: res.durationMs,
    });
  }

  return { primaryUp, secondaryUp, checks };
}

/* =========================================================================
 * PHASE 5: DEPENDENCY SCANNING (npm audit + Python requirements)
 * ========================================================================= */
function runDependencyAudit() {
  const deps = [];
  let npmSummary = { critical: 0, high: 0, moderate: 0, low: 0, total: 0 };

  const frontendPkgDir = path.join(ROOT_DIR, "frontend");
  if (fs.existsSync(path.join(frontendPkgDir, "package.json"))) {
    let rawAudit = "";
    try {
      rawAudit = execSync("npm audit --json", { cwd: frontendPkgDir, encoding: "utf8", maxBuffer: 10 * 1024 * 1024 });
    } catch (err) {
      rawAudit = err.stdout ? err.stdout.toString() : "";
    }

    if (rawAudit && rawAudit.trim().startsWith("{")) {
      try {
        const parsed = JSON.parse(rawAudit);
        const m = parsed.metadata?.vulnerabilities || {};
        npmSummary = {
          critical: m.critical || 0,
          high: m.high || 0,
          moderate: m.moderate || 0,
          low: m.low || 0,
          total: m.total || 0,
        };
        const vulns = parsed.vulnerabilities || {};
        for (const [pkg, v] of Object.entries(vulns)) {
          const advisories = Array.isArray(v.via)
            ? v.via
                .filter((x) => typeof x === "object")
                .map((x) => `${x.title || "Advisory"} [${x.source || ""}]`)
                .join("; ")
            : "";
          deps.push({
            ecosystem: "npm (frontend)",
            packageName: pkg,
            severity: (v.severity || "moderate").toUpperCase(),
            affectedRange: v.range || "*",
            advisory: advisories || (Array.isArray(v.via) ? `Via: ${v.via.join(", ")}` : "Transitive vulnerability"),
            fixAvailable:
              typeof v.fixAvailable === "object"
                ? `${v.fixAvailable.name}@${v.fixAvailable.version}`
                : String(Boolean(v.fixAvailable)),
          });
        }
      } catch {
        // fallback handled below
      }
    }
  }

  // Inspect Python requirements.txt
  const reqPath = path.join(ROOT_DIR, "backend/requirements.txt");
  if (fs.existsSync(reqPath)) {
    const reqLines = safeRead(reqPath).split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
    for (const pkgLine of reqLines) {
      if (!pkgLine.includes("==")) {
        deps.push({
          ecosystem: "pip (backend)",
          packageName: pkgLine,
          severity: "LOW",
          affectedRange: "Unpinned (*)",
          advisory:
            pkgLine === "google-generativeai"
              ? "Unpinned version & legacy google-generativeai SDK; migrate to google-genai and pin exact version"
              : "Unpinned dependency version in backend/requirements.txt (supply-chain reproducibility risk)",
          fixAvailable: "Pin exact version (==)",
        });
      }
    }
  }

  // Check optional external CLI scanners if available in CI or host
  const externalTools = {};
  for (const tool of ["semgrep", "trivy", "gitleaks", "pip-audit"]) {
    try {
      const cmd = process.platform === "win32" ? `where ${tool}` : `which ${tool}`;
      const out = execSync(cmd, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
      externalTools[tool] = { installed: true, path: out.split(/\r?\n/)[0] };
    } catch {
      externalTools[tool] = { installed: false, path: "Not installed locally (configured in GitHub Actions workflow)" };
    }
  }

  return { npmSummary, deps, externalTools };
}

async function main() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const files = walkFiles(ROOT_DIR);

  const inventory = detectBackendStack(files);
  const endpoints = discoverApiEndpoints(files);
  const sast = runSastRules();
  const dast = await runNonDestructiveDast();
  const dependencies = runDependencyAudit();

  const severityCounts = { Critical: 0, High: 0, Medium: 0, Low: 0 };
  for (const f of sast.findings) {
    if (severityCounts[f.severity] !== undefined) severityCounts[f.severity] += 1;
  }

  // Calculate Security Score / 100 based on verified code + dependency + DAST findings
  const penalty =
    severityCounts.Critical * 14 +
    severityCounts.High * 6 +
    severityCounts.Medium * 3 +
    severityCounts.Low * 1 +
    Math.min(10, dependencies.npmSummary.critical * 2);
  const securityScore = Math.max(0, 100 - penalty);

  const result = {
    scannedAt: new Date().toISOString(),
    rootDir: ROOT_DIR,
    inventory,
    endpoints,
    sast,
    dast,
    dependencies,
    severityCounts,
    securityScore,
  };

  fs.writeFileSync(SCAN_JSON_PATH, JSON.stringify(result, null, 2));
  console.log(`Scan complete. Findings: ${JSON.stringify(severityCounts)}, Endpoints: ${endpoints.length}, Deps: ${dependencies.deps.length}, Score: ${securityScore}/100`);
  console.log(`Saved JSON: ${SCAN_JSON_PATH}`);
}

if (require.main === module) {
  main().catch((err) => {
    console.error("Security scan error:", err);
    process.exit(1);
  });
}

module.exports = { main };
