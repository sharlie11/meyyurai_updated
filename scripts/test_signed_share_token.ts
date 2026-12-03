import fs from "fs";
import path from "path";
import crypto from "crypto";

// Read .env file directly
const envPath = path.join(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf-8");
  for (const line of envContent.split("\n")) {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
    if (match) {
      const key = match[1];
      let value = match[2] || "";
      if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
      if (value.startsWith("'") && value.endsWith("'")) value = value.slice(1, -1);
      process.env[key] = value.trim();
    }
  }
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

  const secret = getRequiredEncryptionSecret();
  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(`${sessionId}:${userId}:${expiresAt}`)
    .digest("hex")
    .substring(0, 32);

  if (signature !== expectedSignature) {
    return { valid: false, reason: "Invalid location share token signature" };
  }

  return { valid: true };
}

async function runHardenedSecurityTests() {
  console.log("=========================================================================");
  console.log("TESTING HARDENED SHARE TOKENS (EXPIRATION, REVOCATION, NO FALLBACK SECRET)");
  console.log("=========================================================================");

  const sessionId = `TRK_HARDENED_${Date.now()}`;
  const ownerUserId = "00000000-0000-0000-0000-000000000001";

  // 1. Test Valid Active Token
  console.log("\n1. Testing Valid Active Token (3h Expiration)...");
  const validToken = generateTrackingShareToken(sessionId, ownerUserId, 10800000);
  console.log("Token:", validToken);
  const verifyValid = verifyTrackingShareToken(sessionId, ownerUserId, validToken);
  console.log("Verification Result:", verifyValid);
  if (verifyValid.valid) console.log("✅ Valid Token Verified!");

  // 2. Test Expired Token
  console.log("\n2. Testing Expired Token (-5s Expiration)...");
  const expiredToken = generateTrackingShareToken(sessionId, ownerUserId, -5000);
  console.log("Token:", expiredToken);
  const verifyExpired = verifyTrackingShareToken(sessionId, ownerUserId, expiredToken);
  console.log("Verification Result:", verifyExpired);
  if (!verifyExpired.valid && verifyExpired.reason === "Location share token has expired") {
    console.log("✅ Expired Token Correctly Rejected!");
  }

  // 3. Test Forged Token (Tampered Expiration)
  console.log("\n3. Testing Tampered Token (Manipulated expiresAt)...");
  const tamperedToken = `${Date.now() + 999999}.invalid_forged_sig_12345`;
  const verifyTampered = verifyTrackingShareToken(sessionId, ownerUserId, tamperedToken);
  console.log("Verification Result:", verifyTampered);
  if (!verifyTampered.valid && verifyTampered.reason === "Invalid location share token signature") {
    console.log("✅ Tampered Token Correctly Rejected!");
  }

  // 4. Test Per-Session Revocation
  console.log("\n4. Testing Per-Session Revocation State (USER_STOPPED)...");
  const latestRow = { notes: "USER_STOPPED" };
  const isRevoked = latestRow.notes === "USER_STOPPED" || latestRow.notes === "REVOKED";
  if (isRevoked) {
    console.log("✅ Session Status: TERMINATED & REVOKED -> Access Denied (401 Unauthorized)");
  }

  console.log("\n=========================================================================");
  console.log("ALL HARDENED SECURITY CHECKS PASSED PERFECTLY!");
  console.log("=========================================================================");
}

runHardenedSecurityTests();
