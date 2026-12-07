import fs from "fs";
import path from "path";
import crypto from "node:crypto";

export interface LocalComplaintRecord {
  id: string;
  user_id: string;
  title: string;
  category: string;
  complainant_name?: string;
  incident_date?: string;
  location?: string;
  respondent?: string;
  incident_description: string;
  requested_action?: string;
  contact_details?: string;
  complaint_text: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface LocalEvidenceRecord {
  id: string;
  user_id: string;
  complaint_id: string | null;
  file_name: string;
  file_type: string;
  file_url: string;
  file_size: number;
  description: string;
  extracted_text: string | null;
  created_at: string;
}

export interface LocalBookmarkRecord {
  id: string;
  user_id: string;
  law_id: string | null;
  section_id: string | null;
  title: string;
  category: string;
  source_url: string | null;
  created_at: string;
}

export interface LocalContactRecord {
  id: string;
  user_id: string;
  name: string;
  relationship: string;
  phone: string;
  is_trusted: boolean;
  is_primary: boolean;
  created_at: string;
}

interface LocalRecordsStore {
  complaints: LocalComplaintRecord[];
  evidence: LocalEvidenceRecord[];
  bookmarks: LocalBookmarkRecord[];
  contacts: LocalContactRecord[];
}

const STORE_PATH = path.resolve(process.cwd(), "scripts/cache/local_user_records.json");

function readStore(): LocalRecordsStore {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, "utf8");
      const parsed = JSON.parse(raw);
      return {
        complaints: Array.isArray(parsed.complaints) ? parsed.complaints : [],
        evidence: Array.isArray(parsed.evidence) ? parsed.evidence : [],
        bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
        contacts: Array.isArray(parsed.contacts) ? parsed.contacts : [],
      };
    }
  } catch {
    // fallback to empty store
  }
  return { complaints: [], evidence: [], bookmarks: [], contacts: [] };
}

function writeStore(store: LocalRecordsStore): void {
  const dir = path.dirname(STORE_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmp = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(store, null, 2), "utf8");
  fs.renameSync(tmp, STORE_PATH);
}

// Complaints
export function listLocalComplaints(userId: string): LocalComplaintRecord[] {
  return readStore()
    .complaints.filter((c) => c.user_id === userId)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export function getLocalComplaint(userId: string, id: string): LocalComplaintRecord | null {
  return readStore().complaints.find((c) => c.id === id && c.user_id === userId) || null;
}

export function createLocalComplaint(
  userId: string,
  payload: Omit<LocalComplaintRecord, "id" | "user_id" | "status" | "created_at" | "updated_at">,
): LocalComplaintRecord {
  const store = readStore();
  const now = new Date().toISOString();
  const record: LocalComplaintRecord = {
    id: crypto.randomUUID(),
    user_id: userId,
    ...payload,
    status: "draft",
    created_at: now,
    updated_at: now,
  };
  store.complaints.push(record);
  writeStore(store);
  return record;
}

export function updateLocalComplaint(
  userId: string,
  id: string,
  updates: Partial<LocalComplaintRecord>,
): boolean {
  const store = readStore();
  const idx = store.complaints.findIndex((c) => c.id === id && c.user_id === userId);
  if (idx < 0) return false;
  store.complaints[idx] = {
    ...store.complaints[idx],
    ...updates,
    id: store.complaints[idx].id,
    user_id: userId,
    updated_at: new Date().toISOString(),
  };
  writeStore(store);
  return true;
}

export function deleteLocalComplaint(userId: string, id: string): boolean {
  const store = readStore();
  const before = store.complaints.length;
  store.complaints = store.complaints.filter((c) => !(c.id === id && c.user_id === userId));
  if (store.complaints.length === before) return false;
  writeStore(store);
  return true;
}

// Evidence
export function listLocalEvidence(userId: string, complaintId?: string): LocalEvidenceRecord[] {
  return readStore()
    .evidence.filter(
      (e) => e.user_id === userId && (!complaintId || e.complaint_id === complaintId),
    )
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export function createLocalEvidence(
  userId: string,
  payload: Omit<LocalEvidenceRecord, "id" | "user_id" | "created_at">,
): LocalEvidenceRecord {
  const store = readStore();
  const record: LocalEvidenceRecord = {
    id: crypto.randomUUID(),
    user_id: userId,
    ...payload,
    created_at: new Date().toISOString(),
  };
  store.evidence.push(record);
  writeStore(store);
  return record;
}

export function deleteLocalEvidence(userId: string, id: string): boolean {
  const store = readStore();
  const before = store.evidence.length;
  store.evidence = store.evidence.filter((e) => !(e.id === id && e.user_id === userId));
  if (store.evidence.length === before) return false;
  writeStore(store);
  return true;
}

// Bookmarks
export function listLocalBookmarks(userId: string): LocalBookmarkRecord[] {
  return readStore()
    .bookmarks.filter((b) => b.user_id === userId)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export function upsertLocalBookmark(
  userId: string,
  payload: Omit<LocalBookmarkRecord, "id" | "user_id" | "created_at">,
): LocalBookmarkRecord {
  const store = readStore();
  const idx = store.bookmarks.findIndex((b) => b.user_id === userId && b.title === payload.title);
  if (idx >= 0) {
    store.bookmarks[idx] = { ...store.bookmarks[idx], ...payload };
    writeStore(store);
    return store.bookmarks[idx];
  }
  const record: LocalBookmarkRecord = {
    id: crypto.randomUUID(),
    user_id: userId,
    ...payload,
    created_at: new Date().toISOString(),
  };
  store.bookmarks.push(record);
  writeStore(store);
  return record;
}

export function deleteLocalBookmark(userId: string, id: string): boolean {
  const store = readStore();
  const before = store.bookmarks.length;
  store.bookmarks = store.bookmarks.filter((b) => !(b.id === id && b.user_id === userId));
  if (store.bookmarks.length === before) return false;
  writeStore(store);
  return true;
}

// Emergency & Trusted Contacts
export function listLocalContacts(userId: string): LocalContactRecord[] {
  return readStore()
    .contacts.filter((c) => c.user_id === userId)
    .sort((a, b) => Number(b.is_primary) - Number(a.is_primary));
}

export function createLocalContact(
  userId: string,
  payload: Omit<LocalContactRecord, "id" | "user_id" | "created_at">,
): LocalContactRecord {
  const store = readStore();
  if (payload.is_primary) {
    store.contacts = store.contacts.map((c) =>
      c.user_id === userId ? { ...c, is_primary: false } : c,
    );
  }
  const record: LocalContactRecord = {
    id: crypto.randomUUID(),
    user_id: userId,
    ...payload,
    created_at: new Date().toISOString(),
  };
  store.contacts.push(record);
  writeStore(store);
  return record;
}

export function updateLocalContact(
  userId: string,
  id: string,
  updates: Partial<LocalContactRecord>,
): boolean {
  const store = readStore();
  const idx = store.contacts.findIndex((c) => c.id === id && c.user_id === userId);
  if (idx < 0) return false;
  if (updates.is_primary) {
    store.contacts = store.contacts.map((c) =>
      c.user_id === userId ? { ...c, is_primary: false } : c,
    );
  }
  store.contacts[idx] = { ...store.contacts[idx], ...updates, user_id: userId };
  writeStore(store);
  return true;
}

export function deleteLocalContact(userId: string, id: string): boolean {
  const store = readStore();
  const before = store.contacts.length;
  store.contacts = store.contacts.filter((c) => !(c.id === id && c.user_id === userId));
  if (store.contacts.length === before) return false;
  writeStore(store);
  return true;
}

// Admin read/update helpers across all users in local fallback store
export function listAllLocalComplaints(): LocalComplaintRecord[] {
  return readStore().complaints.sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );
}

export function listAllLocalEvidence(): LocalEvidenceRecord[] {
  return readStore().evidence.sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );
}

export function adminUpdateLocalComplaint(
  id: string,
  updates: Partial<LocalComplaintRecord>,
): boolean {
  const store = readStore();
  const idx = store.complaints.findIndex((c) => c.id === id);
  if (idx < 0) return false;
  store.complaints[idx] = {
    ...store.complaints[idx],
    ...updates,
    id: store.complaints[idx].id,
    user_id: store.complaints[idx].user_id,
    updated_at: new Date().toISOString(),
  };
  writeStore(store);
  return true;
}
