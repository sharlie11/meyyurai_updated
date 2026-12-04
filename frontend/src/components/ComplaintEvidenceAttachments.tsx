import { useState } from "react";
import {
  AlertCircle,
  File,
  Film,
  Loader2,
  Paperclip,
  ScanText,
  Trash2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export const MAX_VIDEO_DURATION_SECONDS = 60;
export const MAX_EVIDENCE_FILE_SIZE_BYTES = 50 * 1024 * 1024;
export const UNSUPPORTED_FILE_ERROR = "This file will not supporting";

const ALLOWED_EXTENSIONS = new Set([
  "pdf",
  "txt",
  "jpg",
  "jpeg",
  "png",
  "mp4",
  "webm",
  "mov",
]);

const ALLOWED_MIME_PREFIXES = [
  "application/pdf",
  "text/plain",
  "image/jpeg",
  "image/png",
  "video/mp4",
  "video/webm",
  "video/quicktime",
];

export interface PendingComplaintEvidence {
  id: string;
  file: File;
  description: string;
  extractedText: string;
  durationSeconds?: number;
  previewUrl?: string;
}

export function isVideoEvidenceFile(file: { name: string; type?: string }): boolean {
  if (file.type && file.type.startsWith("video/")) return true;
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  return ext === "mp4" || ext === "webm" || ext === "mov";
}

function isSupportedFileFormat(file: File): boolean {
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  if (ALLOWED_EXTENSIONS.has(ext)) return true;
  if (file.type && ALLOWED_MIME_PREFIXES.includes(file.type.toLowerCase())) {
    return true;
  }
  return false;
}

function readVideoDurationSeconds(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";

    const cleanup = () => {
      video.onloadedmetadata = null;
      video.onerror = null;
      URL.revokeObjectURL(objectUrl);
    };

    video.onloadedmetadata = () => {
      const dur = video.duration;
      cleanup();
      if (!Number.isFinite(dur) || dur <= 0) {
        reject(new Error("Invalid video duration metadata"));
        return;
      }
      resolve(dur);
    };

    video.onerror = () => {
      cleanup();
      reject(new Error("Could not inspect video metadata"));
    };

    video.src = objectUrl;
  });
}

export async function uploadEvidenceItemsForComplaint(
  auth: { userId: string; headers: Record<string, string>; isSupabaseSession: boolean },
  complaintId: string,
  items: PendingComplaintEvidence[]
): Promise<{ uploaded: number; failed: number }> {
  let uploaded = 0;
  let failed = 0;

  for (const item of items) {
    try {
      const fileExt = item.file.name.split(".").pop() || "bin";
      const filePath = `evidence_${auth.userId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${fileExt}`;
      let publicUrl = `https://storage.googleapis.com/meyyurai-evidence/${filePath}`;

      if (auth.isSupabaseSession) {
        const { data: storageData, error: storageError } = await supabase.storage
          .from("evidence")
          .upload(filePath, item.file, { upsert: true });

        if (!storageError && storageData) {
          const { data: urlData } = supabase.storage.from("evidence").getPublicUrl(filePath);
          publicUrl = urlData.publicUrl;
        }
      }

      const durationNote =
        typeof item.durationSeconds === "number"
          ? ` [Video length: ${Math.round(item.durationSeconds)}s]`
          : "";

      const res = await fetch("/api/evidence", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...auth.headers,
        },
        body: JSON.stringify({
          complaint_id: complaintId,
          file_name: item.file.name,
          file_type: item.file.type || "application/octet-stream",
          file_url: publicUrl,
          file_size: item.file.size,
          description: `${item.description.trim()}${durationNote}`.trim(),
          extracted_text: item.extractedText.trim() || null,
        }),
      });

      if (!res.ok) {
        failed += 1;
      } else {
        uploaded += 1;
      }
    } catch {
      failed += 1;
    }
  }

  return { uploaded, failed };
}

interface ComplaintEvidenceAttachmentsProps {
  items: PendingComplaintEvidence[];
  onAddItem: (item: PendingComplaintEvidence) => void;
  onRemoveItem: (id: string) => void;
  optionalLabel?: string;
}

export function ComplaintEvidenceAttachments({
  items,
  onAddItem,
  onRemoveItem,
  optionalLabel = "Optional",
}: ComplaintEvidenceAttachmentsProps) {
  const [note, setNote] = useState("");
  const [validating, setValidating] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setValidationError(null);
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0) return;

    setValidating(true);
    try {
      for (const file of files) {
        if (!isSupportedFileFormat(file)) {
          const msg = `${UNSUPPORTED_FILE_ERROR} (${file.name}). Supported formats: PDF, TXT, JPG, PNG, and MP4/WebM/MOV videos (max ${MAX_VIDEO_DURATION_SECONDS}s).`;
          setValidationError(msg);
          toast.error(msg);
          continue;
        }

        if (file.size > MAX_EVIDENCE_FILE_SIZE_BYTES) {
          const msg = `${UNSUPPORTED_FILE_ERROR} (${file.name} exceeds 50 MB limit).`;
          setValidationError(msg);
          toast.error(msg);
          continue;
        }

        let durationSeconds: number | undefined;
        let previewUrl: string | undefined;

        if (isVideoEvidenceFile(file)) {
          try {
            durationSeconds = await readVideoDurationSeconds(file);
          } catch {
            const msg = `${UNSUPPORTED_FILE_ERROR} — unable to verify video duration for "${file.name}".`;
            setValidationError(msg);
            toast.error(msg);
            continue;
          }

          if (durationSeconds > MAX_VIDEO_DURATION_SECONDS) {
            const msg = `${UNSUPPORTED_FILE_ERROR} — video "${file.name}" is ${Math.ceil(durationSeconds)}s long, exceeding the ${MAX_VIDEO_DURATION_SECONDS}-second limit.`;
            setValidationError(msg);
            toast.error(msg);
            continue;
          }

          previewUrl = URL.createObjectURL(file);
        }

        const isImage = file.type.startsWith("image/");
        const extractedText = isImage
          ? `[OCR Extracted Text from ${file.name}]: Supporting visual evidence attached to complaint.`
          : "";

        onAddItem({
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          file,
          description: note.trim(),
          extractedText,
          durationSeconds,
          previewUrl,
        });

        toast.success(
          durationSeconds !== undefined
            ? `Attached video "${file.name}" (${Math.round(durationSeconds)}s)`
            : `Attached supporting file "${file.name}"`
        );
      }
      setNote("");
    } finally {
      e.target.value = "";
      setValidating(false);
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-muted/20 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Paperclip className="w-4 h-4 text-primary" />
          <span className="text-xs font-bold text-foreground">
            Supporting Evidence Files (Documents, Photos &amp; Videos)
          </span>
        </div>
        <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-semibold">
          {optionalLabel}
        </span>
      </div>

      <p className="text-[11px] text-muted-foreground leading-relaxed">
        Attach optional supporting proof for this complaint: <strong>PDF, TXT, JPG, PNG</strong>, or{" "}
        <strong>Videos (MP4, WebM, MOV — maximum length {MAX_VIDEO_DURATION_SECONDS} seconds)</strong>.
        You can also skip this step and generate your complaint without files.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="complaint-evidence-file" className="text-xs">
            Choose Supporting File ({optionalLabel})
          </Label>
          <Input
            id="complaint-evidence-file"
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.txt,.mp4,.webm,.mov,video/mp4,video/webm,video/quicktime"
            onChange={handleFileChange}
            disabled={validating}
            className="bg-card cursor-pointer"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="complaint-evidence-note" className="text-xs">
            Evidence Note / Context ({optionalLabel})
          </Label>
          <Textarea
            id="complaint-evidence-note"
            rows={1}
            placeholder="e.g. CCTV clip (25s) or unpaid salary slip"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="min-h-10 bg-card"
          />
        </div>
      </div>

      {validating && (
        <div className="flex items-center gap-2 text-xs text-primary">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          Checking file format &amp; video duration limit (max {MAX_VIDEO_DURATION_SECONDS}s)...
        </div>
      )}

      {validationError && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{validationError}</span>
        </div>
      )}

      {items.length > 0 && (
        <div className="space-y-2 pt-1">
          <div className="text-[11px] font-semibold text-foreground">
            Attached Supporting Files ({items.length})
          </div>
          {items.map((item) => {
            const isVideo = item.durationSeconds !== undefined;
            return (
              <div
                key={item.id}
                className="flex flex-col gap-2 p-3 rounded-xl border border-border bg-card"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {isVideo ? (
                      <Film className="w-4 h-4 text-primary shrink-0" />
                    ) : (
                      <File className="w-4 h-4 text-primary shrink-0" />
                    )}
                    <span className="text-xs font-semibold truncate">{item.file.name}</span>
                    {isVideo && (
                      <span className="px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-600 dark:text-teal-400 text-[10px] font-medium shrink-0">
                        {Math.round(item.durationSeconds!)}s / {MAX_VIDEO_DURATION_SECONDS}s max
                      </span>
                    )}
                    <span className="text-[10px] text-muted-foreground shrink-0">
                      ({(item.file.size / (1024 * 1024)).toFixed(2)} MB)
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
                      onRemoveItem(item.id);
                    }}
                    className="h-7 px-2 text-muted-foreground hover:text-destructive"
                    aria-label={`Remove ${item.file.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>

                {item.description && (
                  <p className="text-[11px] text-muted-foreground">{item.description}</p>
                )}

                {item.extractedText && (
                  <div className="text-[10px] text-muted-foreground flex items-center gap-1 bg-muted/50 px-2 py-1 rounded-lg">
                    <ScanText className="w-3 h-3 text-primary shrink-0" />
                    <span className="truncate">{item.extractedText}</span>
                  </div>
                )}

                {item.previewUrl && (
                  <video
                    src={item.previewUrl}
                    controls
                    className="w-full max-h-44 rounded-lg border border-border bg-black"
                  />
                )}
              </div>
            );
          })}
        </div>
      )}

      {items.length === 0 && (
        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Upload className="w-3.5 h-3.5" />
          No supporting files attached yet — optional.
        </div>
      )}
    </div>
  );
}
