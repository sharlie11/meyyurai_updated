import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  File,
  FileText,
  Film,
  Image as ImageIcon,
  Loader2,
  LogOut,
  MapPin,
  Paperclip,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { signOutUser } from "@/lib/auth-helper";

export const Route = createFileRoute("/admin/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Admin Complaints & Evidence Console — Meyyurai" },
      {
        name: "description",
        content:
          "Review all citizen complaints, attached documentary/photo/video evidence, user records, and emergency SOS logs.",
      },
    ],
  }),
  component: AdminPortalPage,
});

interface AdminEvidenceRecord {
  id: string;
  user_id: string;
  complaint_id: string | null;
  file_name: string;
  file_type: string;
  file_url: string;
  file_size: number;
  description?: string | null;
  extracted_text?: string | null;
  created_at: string;
  source?: "supabase" | "local";
}

interface AdminComplaintRecord {
  id: string;
  user_id: string;
  title: string;
  category: string;
  complainant_name?: string | null;
  incident_date?: string | null;
  location?: string | null;
  respondent?: string | null;
  incident_description: string;
  requested_action?: string | null;
  contact_details?: string | null;
  complaint_text: string;
  status: string;
  created_at: string;
  updated_at?: string;
  source?: "supabase" | "local";
  user_full_name?: string | null;
  user_email?: string | null;
  user_phone?: string | null;
  evidence: AdminEvidenceRecord[];
}

interface AdminMetrics {
  total_users: number;
  active_users_24h: number;
  emergency_events: number;
  ai_requests: number;
  file_uploads: number;
  total_complaints: number;
  total_evidence: number;
}

type AdminTab = "complaints" | "evidence" | "users" | "activity";

const STATUS_OPTIONS = [
  "draft",
  "submitted",
  "under_review",
  "resolved",
  "rejected",
] as const;

const STATUS_STYLE: Record<string, string> = {
  draft: "bg-slate-500/15 text-slate-300 border-slate-500/30",
  submitted: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  under_review: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  resolved: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  rejected: "bg-rose-500/15 text-rose-300 border-rose-500/30",
};

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function classifyEvidenceMedia(ev: { file_name: string; file_type?: string }): "image" | "video" | "doc" {
  const mime = (ev.file_type || "").toLowerCase();
  const ext = ev.file_name.split(".").pop()?.toLowerCase() || "";
  if (mime.startsWith("image/") || ["jpg", "jpeg", "png", "webp", "gif"].includes(ext)) {
    return "image";
  }
  if (mime.startsWith("video/") || ["mp4", "webm", "mov"].includes(ext)) {
    return "video";
  }
  return "doc";
}

function EvidencePreviewCard({ item }: { item: AdminEvidenceRecord }) {
  const kind = classifyEvidenceMedia(item);
  const isHttpUrl = /^https?:\/\//i.test(item.file_url);

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="h-9 w-9 rounded-xl bg-teal-500/15 text-teal-400 flex items-center justify-center shrink-0">
            {kind === "video" ? (
              <Film className="h-4 w-4" />
            ) : kind === "image" ? (
              <ImageIcon className="h-4 w-4" />
            ) : (
              <File className="h-4 w-4" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">
              {item.file_name}
            </p>
            <p className="text-[11px] text-slate-400">
              {item.file_type || "file"} &bull; {formatFileSize(item.file_size)} &bull;{" "}
              {new Date(item.created_at).toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        {isHttpUrl && (
          <a
            href={item.file_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-teal-500/30 bg-teal-500/10 px-3 py-1.5 text-xs font-semibold text-teal-300 hover:bg-teal-500/20"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Open File
          </a>
        )}
      </div>

      {item.description ? (
        <p className="text-xs text-slate-300 bg-slate-900/80 rounded-xl px-3 py-2 border border-slate-800/80">
          {item.description}
        </p>
      ) : null}

      {isHttpUrl && kind === "image" && (
        <a href={item.file_url} target="_blank" rel="noopener noreferrer" className="block">
          <img
            src={item.file_url}
            alt={item.file_name}
            className="max-h-56 w-auto rounded-xl border border-slate-800 object-contain bg-slate-900"
          />
        </a>
      )}

      {isHttpUrl && kind === "video" && (
        <video
          src={item.file_url}
          controls
          preload="metadata"
          className="max-h-64 w-full rounded-xl border border-slate-800 bg-black"
        />
      )}

      {item.extracted_text ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-teal-400">
            Extracted / OCR Notes
          </span>
          <p className="text-xs text-slate-300 whitespace-pre-wrap">
            {item.extracted_text}
          </p>
        </div>
      ) : null}
    </div>
  );
}

function AdminPortalPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string>("");
  const [activeTab, setActiveTab] = useState<AdminTab>("complaints");

  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [complaints, setComplaints] = useState<AdminComplaintRecord[]>([]);
  const [allEvidence, setAllEvidence] = useState<AdminEvidenceRecord[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [emergencies, setEmergencies] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [evidenceFilter, setEvidenceFilter] = useState<"all" | "with" | "without">("all");
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const loadAdminData = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) setRefreshing(true);
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session?.access_token) {
          navigate({ to: "/admin/login", replace: true });
          return;
        }

        const headers = { Authorization: `Bearer ${session.access_token}` };
        const verifyRes = await fetch("/api/admin/verify", { headers });
        if (!verifyRes.ok) {
          navigate({ to: "/admin/login", replace: true });
          return;
        }
        const verifyJson = await verifyRes.json();
        setAdminEmail(verifyJson?.user?.email || session.user?.email || "Admin");

        const [compRes, metRes, usrRes, emgRes, logRes] = await Promise.all([
          fetch("/api/admin/complaints", { headers }),
          fetch("/api/admin/metrics", { headers }),
          fetch("/api/admin/users", { headers }),
          fetch("/api/admin/emergencies", { headers }),
          fetch("/api/admin/logs", { headers }),
        ]);

        if (compRes.ok) {
          const cData = await compRes.json();
          const list: AdminComplaintRecord[] = Array.isArray(cData.complaints)
            ? cData.complaints
            : [];
          setComplaints(list);
          setAllEvidence(Array.isArray(cData.evidence) ? cData.evidence : []);
          if (list.length > 0) {
            setSelectedId((prev) =>
              prev && list.some((item) => item.id === prev) ? prev : list[0].id
            );
          }
        }
        if (metRes.ok) {
          const mData = await metRes.json();
          setMetrics(mData.metrics || null);
        }
        if (usrRes.ok) {
          const uData = await usrRes.json();
          setUsers(Array.isArray(uData.users) ? uData.users : []);
        }
        if (emgRes.ok) {
          const eData = await emgRes.json();
          setEmergencies(Array.isArray(eData.emergencies) ? eData.emergencies : []);
        }
        if (logRes.ok) {
          const lData = await logRes.json();
          setLogs(Array.isArray(lData.logs) ? lData.logs : []);
        }

        if (isManualRefresh) {
          toast.success("Admin portal data refreshed.");
        }
      } catch {
        toast.error("Failed to load admin records.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [navigate]
  );

  useEffect(() => {
    void loadAdminData(false);
  }, [loadAdminData]);

  const categories = useMemo(() => {
    const set = new Set(complaints.map((c) => c.category).filter(Boolean));
    return ["all", ...Array.from(set)];
  }, [complaints]);

  const filteredComplaints = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return complaints.filter((c) => {
      if (categoryFilter !== "all" && c.category !== categoryFilter) return false;
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (evidenceFilter === "with" && c.evidence.length === 0) return false;
      if (evidenceFilter === "without" && c.evidence.length > 0) return false;
      if (!q) return true;
      const haystack = [
        c.id,
        c.title,
        c.category,
        c.complainant_name,
        c.user_full_name,
        c.user_email,
        c.respondent,
        c.location,
        c.incident_description,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [complaints, searchQuery, categoryFilter, statusFilter, evidenceFilter]);

  const selectedComplaint = useMemo(
    () =>
      filteredComplaints.find((c) => c.id === selectedId) ||
      filteredComplaints[0] ||
      null,
    [filteredComplaints, selectedId]
  );

  const complaintTitleMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of complaints) {
      map.set(c.id, c.title);
    }
    return map;
  }, [complaints]);

  const handleUpdateStatus = async (complaintId: string, nextStatus: string) => {
    setUpdatingStatus(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) {
        navigate({ to: "/admin/login", replace: true });
        return;
      }

      const res = await fetch(`/api/admin/complaints/${complaintId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "Could not update status.");
        return;
      }

      setComplaints((prev) =>
        prev.map((c) => (c.id === complaintId ? { ...c, status: nextStatus } : c))
      );
      toast.success(`Complaint marked as "${nextStatus.replace("_", " ")}".`);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "Complaint ID",
      "Title",
      "Category",
      "Status",
      "Complainant Name",
      "User Email",
      "Contact",
      "Respondent",
      "Location",
      "Incident Date",
      "Evidence Count",
      "Source",
      "Created At",
    ];
    const escapeCell = (v: unknown) =>
      `"${String(v ?? "").replace(/"/g, '""').replace(/\r?\n/g, " ")}"`;
    const rows = filteredComplaints.map((c) =>
      [
        c.id,
        c.title,
        c.category,
        c.status,
        c.user_full_name || c.complainant_name || "",
        c.user_email || "",
        c.user_phone || c.contact_details || "",
        c.respondent || "",
        c.location || "",
        c.incident_date || "",
        c.evidence.length,
        c.source || "supabase",
        c.created_at,
      ]
        .map(escapeCell)
        .join(",")
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `meyyurai-complaints-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filteredComplaints.length} complaint(s) to CSV.`);
  };

  const handleSignOut = async () => {
    await signOutUser();
    navigate({ to: "/admin/login", replace: true });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center">
        <div className="flex items-center gap-2.5 text-sm">
          <Loader2 className="h-5 w-5 animate-spin text-teal-400" />
          <span>Loading Meyyurai Admin Portal...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Top Admin Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-900/95 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-teal-600/20 border border-teal-500/30 flex items-center justify-center">
              <ShieldCheck className="h-5 w-5 text-teal-400" />
            </div>
            <div>
              <h1 className="text-base font-bold font-display text-white">
                Meyyurai Admin Portal
              </h1>
              <p className="text-[11px] text-slate-400">
                Signed in as <span className="text-teal-300 font-medium">{adminEmail}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => void loadAdminData(true)}
              disabled={refreshing}
              className="rounded-xl border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 h-9 text-xs"
            >
              <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={handleExportCsv}
              className="rounded-xl border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 h-9 text-xs"
            >
              <Download className="h-3.5 w-3.5 mr-1.5" />
              Export CSV
            </Button>
            <Link
              to="/dashboard"
              className="inline-flex items-center rounded-xl border border-slate-700 bg-slate-800 px-3 h-9 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              Citizen App
            </Link>
            <Button
              size="sm"
              variant="destructive"
              onClick={handleSignOut}
              className="rounded-xl h-9 text-xs"
            >
              <LogOut className="h-3.5 w-3.5 mr-1.5" /> Sign Out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-6 space-y-6">
        {/* KPI Row */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Total Complaints</span>
              <FileText className="h-4 w-4 text-teal-400" />
            </div>
            <p className="text-2xl font-bold text-white">{complaints.length}</p>
            <p className="text-[11px] text-slate-400">
              {complaints.filter((c) => c.status === "resolved").length} resolved &bull;{" "}
              {complaints.filter((c) => c.status === "under_review").length} under review
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Uploaded Evidence</span>
              <Paperclip className="h-4 w-4 text-sky-400" />
            </div>
            <p className="text-2xl font-bold text-white">{allEvidence.length}</p>
            <p className="text-[11px] text-slate-400">
              Photos, PDFs, &amp; video clips attached
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Registered Citizens</span>
              <Users className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="text-2xl font-bold text-white">
              {Math.max(metrics?.total_users || 0, users.length)}
            </p>
            <p className="text-[11px] text-slate-400">
              {metrics?.active_users_24h || 0} active in 24h
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Emergency SOS Events</span>
              <AlertTriangle className="h-4 w-4 text-rose-400" />
            </div>
            <p className="text-2xl font-bold text-white">
              {Math.max(metrics?.emergency_events || 0, emergencies.length)}
            </p>
            <p className="text-[11px] text-slate-400">
              {logs.length} recent audit events
            </p>
          </div>
        </section>

        {/* Tab Bar */}
        <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
          {(
            [
              { id: "complaints", label: `Complaints & Evidence (${complaints.length})`, icon: FileText },
              { id: "evidence", label: `All Evidence Files (${allEvidence.length})`, icon: Paperclip },
              { id: "users", label: `Users (${users.length})`, icon: Users },
              { id: "activity", label: `SOS & Audit Logs (${emergencies.length + logs.length})`, icon: Activity },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                activeTab === id
                  ? "bg-teal-600 text-white shadow-sm"
                  : "bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* TAB 1: COMPLAINTS & EVIDENCE */}
        {activeTab === "complaints" && (
          <section className="space-y-4">
            {/* Search & Filters */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 rounded-2xl border border-slate-800 bg-slate-900 p-4">
              <div className="md:col-span-5 relative">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search title, complainant, email, respondent, location..."
                  className="pl-9 h-10 rounded-xl bg-slate-950 border-slate-800 text-slate-100 text-xs"
                />
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter by category"
                className="md:col-span-3 h-10 rounded-xl bg-slate-950 border border-slate-800 px-3 text-xs text-slate-200"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === "all" ? "All Categories" : cat}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by status"
                className="md:col-span-2 h-10 rounded-xl bg-slate-950 border border-slate-800 px-3 text-xs text-slate-200"
              >
                <option value="all">All Statuses</option>
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st.replace("_", " ").toUpperCase()}
                  </option>
                ))}
              </select>

              <select
                value={evidenceFilter}
                onChange={(e) =>
                  setEvidenceFilter(e.target.value as "all" | "with" | "without")
                }
                aria-label="Filter by evidence"
                className="md:col-span-2 h-10 rounded-xl bg-slate-950 border border-slate-800 px-3 text-xs text-slate-200"
              >
                <option value="all">Any Evidence</option>
                <option value="with">With Evidence</option>
                <option value="without">No Evidence</option>
              </select>
            </div>

            {filteredComplaints.length === 0 ? (
              <div className="rounded-3xl border border-slate-800 bg-slate-900 p-12 text-center space-y-2">
                <FileText className="h-10 w-10 text-slate-500 mx-auto" />
                <h2 className="text-base font-semibold text-white">
                  No Complaints Match Current Filters
                </h2>
                <p className="text-xs text-slate-400">
                  Citizen complaints and uploaded supporting evidence will appear here automatically once submitted.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Complaints List */}
                <div className="lg:col-span-5 space-y-2.5 max-h-[75vh] overflow-y-auto pr-1">
                  {filteredComplaints.map((item) => {
                    const active = selectedComplaint?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedId(item.id)}
                        className={`w-full text-left rounded-2xl border p-4 space-y-2 transition-all ${
                          active
                            ? "border-teal-500 bg-teal-950/30 shadow-md"
                            : "border-slate-800 bg-slate-900 hover:border-slate-700"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-bold text-white line-clamp-2">
                            {item.title}
                          </h3>
                          <span
                            className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                              STATUS_STYLE[item.status] || STATUS_STYLE.draft
                            }`}
                          >
                            {item.status.replace("_", " ")}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                          <span className="rounded-md bg-slate-800 px-2 py-0.5 text-teal-300 font-medium">
                            {item.category}
                          </span>
                          <span className="inline-flex items-center gap-1 text-sky-300">
                            <Paperclip className="h-3 w-3" />
                            {item.evidence.length} evidence
                          </span>
                          <span>&bull; {item.source === "local" ? "Local Store" : "Supabase"}</span>
                        </div>

                        <p className="text-xs text-slate-400 truncate">
                          By:{" "}
                          <span className="text-slate-200 font-medium">
                            {item.user_full_name || item.complainant_name || "Citizen"}
                          </span>
                          {item.user_email ? ` (${item.user_email})` : ""}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Created: {new Date(item.created_at).toLocaleString("en-IN")}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Complaint Full Detail & Evidences */}
                {selectedComplaint && (
                  <div className="lg:col-span-7 rounded-3xl border border-slate-800 bg-slate-900 p-6 space-y-6">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-teal-500/15 border border-teal-500/30 px-2.5 py-0.5 text-[11px] font-bold text-teal-300">
                            {selectedComplaint.category}
                          </span>
                          <span className="text-[11px] text-slate-500 font-mono">
                            ID: {selectedComplaint.id}
                          </span>
                        </div>
                        <h2 className="text-lg font-bold text-white">
                          {selectedComplaint.title}
                        </h2>
                      </div>

                      <div className="flex items-center gap-2">
                        <label
                          htmlFor="admin-status-select"
                          className="text-[11px] text-slate-400 font-medium"
                        >
                          Case Status:
                        </label>
                        <select
                          id="admin-status-select"
                          disabled={updatingStatus}
                          value={selectedComplaint.status}
                          onChange={(e) =>
                            void handleUpdateStatus(selectedComplaint.id, e.target.value)
                          }
                          className="h-9 rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs font-semibold text-white"
                        >
                          {STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st.replace("_", " ").toUpperCase()}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Citizen & Incident Details */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                      <div>
                        <span className="text-slate-400 block">Complainant Name</span>
                        <strong className="text-slate-100">
                          {selectedComplaint.user_full_name ||
                            selectedComplaint.complainant_name ||
                            "—"}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Account Email / Contact</span>
                        <strong className="text-slate-100">
                          {[selectedComplaint.user_email, selectedComplaint.user_phone]
                            .filter(Boolean)
                            .join(" • ") || "—"}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Opposite Party / Respondent</span>
                        <strong className="text-slate-100">
                          {selectedComplaint.respondent || "—"}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Location &amp; Incident Date</span>
                        <strong className="text-slate-100">
                          {selectedComplaint.location || "—"}
                          {selectedComplaint.incident_date
                            ? ` • ${new Date(selectedComplaint.incident_date).toLocaleDateString("en-IN")}`
                            : ""}
                        </strong>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Incident Description &amp; Requested Relief
                      </h3>
                      <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-wrap rounded-2xl border border-slate-800 bg-slate-950/50 p-4">
                        {selectedComplaint.incident_description}
                      </p>
                      {selectedComplaint.requested_action ? (
                        <p className="text-xs text-teal-200 rounded-xl border border-teal-500/20 bg-teal-500/10 p-3">
                          <strong>Requested Action:</strong>{" "}
                          {selectedComplaint.requested_action}
                        </p>
                      ) : null}
                    </div>

                    {/* Full Generated Complaint Draft */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                          Formal Complaint Text
                        </h3>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              navigator.clipboard.writeText(
                                selectedComplaint.complaint_text
                              );
                              toast.success("Complaint text copied.");
                            }}
                            className="h-8 rounded-xl border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 text-xs"
                          >
                            <Copy className="h-3.5 w-3.5 mr-1.5" /> Copy
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => window.print()}
                            className="h-8 rounded-xl border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 text-xs"
                          >
                            <Printer className="h-3.5 w-3.5 mr-1.5" /> Print
                          </Button>
                        </div>
                      </div>
                      <pre className="rounded-2xl border border-slate-800 bg-slate-950 p-4 text-xs text-slate-200 font-sans whitespace-pre-wrap max-h-64 overflow-y-auto leading-relaxed">
                        {selectedComplaint.complaint_text}
                      </pre>
                    </div>

                    {/* Uploaded Evidence */}
                    <div className="space-y-3">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                        <Paperclip className="h-3.5 w-3.5 text-teal-400" />
                        Uploaded Supporting Evidence ({selectedComplaint.evidence.length})
                      </h3>
                      {selectedComplaint.evidence.length === 0 ? (
                        <p className="text-xs text-slate-500 italic rounded-xl border border-slate-800 bg-slate-950/40 p-4">
                          No supporting files were attached to this complaint.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {selectedComplaint.evidence.map((ev) => (
                            <EvidencePreviewCard key={ev.id} item={ev} />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* TAB 2: ALL EVIDENCE GALLERY */}
        {activeTab === "evidence" && (
          <section className="space-y-4">
            {allEvidence.length === 0 ? (
              <div className="rounded-3xl border border-slate-800 bg-slate-900 p-10 text-center text-xs text-slate-400">
                No evidence files uploaded yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {allEvidence.map((ev) => (
                  <div key={ev.id} className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] px-1 text-slate-400">
                      <span className="truncate">
                        Complaint:{" "}
                        <strong className="text-teal-300">
                          {ev.complaint_id
                            ? complaintTitleMap.get(ev.complaint_id) || ev.complaint_id
                            : "Unlinked Upload"}
                        </strong>
                      </span>
                      <span className="uppercase">{ev.source || "supabase"}</span>
                    </div>
                    <EvidencePreviewCard item={ev} />
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 3: REGISTERED USERS */}
        {activeTab === "users" && (
          <section className="rounded-2xl border border-slate-800 bg-slate-900 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-[11px] uppercase text-slate-400 bg-slate-950/60">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Provider</th>
                  <th className="px-4 py-3">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                      No citizen profiles returned (configure `SUPABASE_SERVICE_ROLE_KEY` or grant admin `SELECT` RLS).
                    </td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-medium text-white">
                        {u.full_name || "Citizen"}
                      </td>
                      <td className="px-4 py-3 text-slate-300">{u.email || "—"}</td>
                      <td className="px-4 py-3 text-slate-300">{u.phone_number || "—"}</td>
                      <td className="px-4 py-3 text-teal-300 uppercase text-[10px] font-bold">
                        {u.auth_provider || u.preferred_language || "email"}
                      </td>
                      <td className="px-4 py-3 text-slate-400">
                        {u.created_at
                          ? new Date(u.created_at).toLocaleDateString("en-IN")
                          : "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </section>
        )}

        {/* TAB 4: SOS EVENTS & AUDIT LOGS */}
        {activeTab === "activity" && (
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <MapPin className="h-4 w-4 text-rose-400" /> Emergency SOS Events (
                {emergencies.length})
              </h2>
              {emergencies.length === 0 ? (
                <p className="text-xs text-slate-500">No SOS events recorded.</p>
              ) : (
                <div className="space-y-2.5 max-h-96 overflow-y-auto">
                  {emergencies.map((ev) => (
                    <div
                      key={ev.id}
                      className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs space-y-1"
                    >
                      <div className="flex justify-between">
                        <span className="font-semibold text-rose-300">
                          {ev.emergency_type || "SOS"}
                        </span>
                        <span className="text-slate-500">
                          {new Date(ev.time || ev.created_at).toLocaleString("en-IN")}
                        </span>
                      </div>
                      <p className="text-slate-300">
                        Coords: {ev.latitude ?? "—"}, {ev.longitude ?? "—"} &bull; Status:{" "}
                        {ev.status}
                      </p>
                      {ev.notes ? <p className="text-slate-400">{ev.notes}</p> : null}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-teal-400" /> Recent Audit Logs (
                {logs.length})
              </h2>
              {logs.length === 0 ? (
                <p className="text-xs text-slate-500">No audit activity logs found.</p>
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {logs.map((log) => (
                    <div
                      key={log.id}
                      className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-semibold text-teal-300">{log.action}</p>
                        <p className="text-[11px] text-slate-400">
                          User: {log.user_id || "system"} &bull; IP: {log.ip_address || "—"}
                        </p>
                      </div>
                      <span className="text-[11px] text-slate-500 shrink-0">
                        {new Date(log.created_at).toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
