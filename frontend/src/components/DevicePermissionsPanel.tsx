import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bell,
  Camera,
  CheckCircle2,
  LocateFixed,
  MapPin,
  Mic,
  ShieldAlert,
  Square,
  Volume2,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import {
  getDevicePermissionStates,
  requestCamera,
  requestLocation,
  requestMicrophone,
  requestNotifications,
  subscribeDevicePermissions,
  type DevicePermissionStates,
  type PermissionResult,
} from "@/lib/permissions";

interface DevicePermissionsPanelProps {
  compact?: boolean;
  onLocationResolved?: (coords: { latitude: number; longitude: number }) => void;
}

function StatusPill({ status }: { status: PermissionResult }) {
  if (status === "granted") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
        <CheckCircle2 className="h-3 w-3" /> Allowed
      </span>
    );
  }
  if (status === "denied") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 dark:text-rose-400 border border-rose-500/30">
        <ShieldAlert className="h-3 w-3" /> Blocked
      </span>
    );
  }
  if (status === "unsupported") {
    return (
      <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
        Unsupported
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300 border border-amber-500/30">
      Prompt Ready
    </span>
  );
}

export function DevicePermissionsPanel({
  compact = false,
  onLocationResolved,
}: DevicePermissionsPanelProps) {
  const { t } = useI18n();
  const [states, setStates] = useState<DevicePermissionStates>({
    location: "prompt",
    microphone: "prompt",
    camera: "prompt",
    notifications: "prompt",
  });
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [coordsPreview, setCoordsPreview] = useState<{ lat: number; lon: number } | null>(null);

  // Interactive Microphone Level Test state
  const [micTesting, setMicTesting] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micCtxRef = useRef<AudioContext | null>(null);
  const micRafRef = useRef<number | null>(null);

  // Interactive Camera Live Preview state
  const [camActive, setCamActive] = useState(false);
  const camStreamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const refreshStates = useCallback(async () => {
    const next = await getDevicePermissionStates();
    setStates(next);
  }, []);

  const stopMicTest = useCallback(() => {
    if (micRafRef.current !== null) {
      cancelAnimationFrame(micRafRef.current);
      micRafRef.current = null;
    }
    micStreamRef.current?.getTracks().forEach((tr) => tr.stop());
    micStreamRef.current = null;
    if (micCtxRef.current) {
      void micCtxRef.current.close().catch(() => {});
      micCtxRef.current = null;
    }
    setMicTesting(false);
    setMicLevel(0);
  }, []);

  const stopCamPreview = useCallback(() => {
    camStreamRef.current?.getTracks().forEach((tr) => tr.stop());
    camStreamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCamActive(false);
  }, []);

  useEffect(() => {
    void refreshStates();
    const unsub = subscribeDevicePermissions(() => {
      void refreshStates();
    });
    const onFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        void refreshStates();
      }
    };
    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);
    return () => {
      unsub();
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
      stopMicTest();
      stopCamPreview();
    };
  }, [refreshStates, stopMicTest, stopCamPreview]);

  useEffect(() => {
    if (camActive && videoRef.current && camStreamRef.current) {
      videoRef.current.srcObject = camStreamRef.current;
    }
  }, [camActive]);

  const handleAllowLocation = async () => {
    setBusyKey("location");
    try {
      const pos = await requestLocation();
      await refreshStates();
      if (pos) {
        setCoordsPreview({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        onLocationResolved?.({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleAllowMic = async () => {
    setBusyKey("microphone");
    try {
      await requestMicrophone();
      await refreshStates();
    } finally {
      setBusyKey(null);
    }
  };

  const handleToggleMicTest = async () => {
    if (micTesting) {
      stopMicTest();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      micCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      setMicTesting(true);

      const tick = () => {
        if (!micStreamRef.current) return;
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((sum, v) => sum + v, 0) / data.length;
        setMicLevel(Math.min(100, Math.round((avg / 128) * 100)));
        micRafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      toast.error("Could not start live microphone test.");
    }
  };

  const handleAllowCamera = async () => {
    setBusyKey("camera");
    try {
      await requestCamera();
      await refreshStates();
    } finally {
      setBusyKey(null);
    }
  };

  const handleToggleCameraPreview = async () => {
    if (camActive) {
      stopCamPreview();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      camStreamRef.current = stream;
      setCamActive(true);
    } catch {
      toast.error("Could not open camera preview.");
    }
  };

  const handleAllowNotifications = async () => {
    setBusyKey("notifications");
    try {
      await requestNotifications();
      await refreshStates();
    } finally {
      setBusyKey(null);
    }
  };

  const handleSendTestNotification = () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission !== "granted") {
      void handleAllowNotifications();
      return;
    }
    try {
      new Notification("Meyyurai Safety & SOS Alerts Active", {
        body: "Emergency notifications and safety updates are enabled on this device.",
        icon: "/icon-192.png",
      });
      toast.success("Test notification sent!");
    } catch {
      toast.success("Notifications are allowed and active.");
    }
  };

  const rows = [
    {
      key: "location" as const,
      icon: MapPin,
      label: t("profile.location"),
      desc:
        states.location === "granted" && coordsPreview
          ? `GPS Active (${coordsPreview.lat.toFixed(4)}, ${coordsPreview.lon.toFixed(4)})`
          : t("profile.locationDesc"),
      status: states.location,
      onAllow: handleAllowLocation,
      interactiveControl:
        states.location === "granted" ? (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={busyKey === "location"}
            onClick={handleAllowLocation}
            className="h-8 rounded-full text-xs gap-1.5"
          >
            <LocateFixed className="h-3.5 w-3.5 text-primary" />
            Fetch Live GPS
          </Button>
        ) : null,
    },
    {
      key: "microphone" as const,
      icon: Mic,
      label: t("profile.microphone"),
      desc: micTesting
        ? `Listening live — input level ${micLevel}%`
        : t("profile.microphoneDesc"),
      status: states.microphone,
      onAllow: handleAllowMic,
      interactiveControl:
        states.microphone === "granted" ? (
          <Button
            type="button"
            size="sm"
            variant={micTesting ? "destructive" : "secondary"}
            onClick={handleToggleMicTest}
            className="h-8 rounded-full text-xs gap-1.5"
          >
            {micTesting ? (
              <>
                <Square className="h-3 w-3" /> Stop Mic
              </>
            ) : (
              <>
                <Volume2 className="h-3.5 w-3.5 text-primary" /> Test Mic
              </>
            )}
          </Button>
        ) : null,
    },
    {
      key: "camera" as const,
      icon: Camera,
      label: t("profile.camera"),
      desc: camActive ? "Live camera preview active" : t("profile.cameraDesc"),
      status: states.camera,
      onAllow: handleAllowCamera,
      interactiveControl:
        states.camera === "granted" ? (
          <Button
            type="button"
            size="sm"
            variant={camActive ? "destructive" : "secondary"}
            onClick={handleToggleCameraPreview}
            className="h-8 rounded-full text-xs gap-1.5"
          >
            {camActive ? (
              <>
                <Square className="h-3 w-3" /> Close Camera
              </>
            ) : (
              <>
                <Video className="h-3.5 w-3.5 text-primary" /> Preview Camera
              </>
            )}
          </Button>
        ) : null,
    },
    {
      key: "notifications" as const,
      icon: Bell,
      label: t("profile.notifications"),
      desc:
        states.notifications === "granted"
          ? "Ready to deliver SOS and alert notifications"
          : t("profile.notificationsDesc"),
      status: states.notifications,
      onAllow: handleAllowNotifications,
      interactiveControl:
        states.notifications === "granted" ? (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={handleSendTestNotification}
            className="h-8 rounded-full text-xs gap-1.5"
          >
            <Bell className="h-3.5 w-3.5 text-primary" /> Send Test Alert
          </Button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-3">
      <div
        className={
          compact
            ? "grid grid-cols-1 sm:grid-cols-2 gap-2.5"
            : "overflow-hidden rounded-2xl border border-border bg-card shadow-soft"
        }
      >
        {rows.map((row, idx) => {
          const Icon = row.icon;
          const isLast = idx === rows.length - 1;
          return (
            <div
              key={row.key}
              className={
                compact
                  ? "rounded-xl border border-border bg-surface/40 p-3 flex flex-col justify-between gap-2.5"
                  : `px-4 py-3.5 space-y-2 ${!isLast ? "border-b border-border" : ""}`
              }
            >
              <div className="flex items-center gap-3 flex-wrap sm:flex-nowrap">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary text-foreground shrink-0">
                  <Icon className="h-4 w-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-medium text-foreground">{row.label}</p>
                    <StatusPill status={row.status} />
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">{row.desc}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {row.status === "granted" ? (
                    row.interactiveControl
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busyKey === row.key || row.status === "unsupported"}
                      className="h-8 rounded-full text-xs"
                      onClick={row.onAllow}
                    >
                      {busyKey === row.key
                        ? "Checking..."
                        : row.status === "denied"
                          ? "Retry Allow"
                          : t("profile.allow")}
                    </Button>
                  )}
                </div>
              </div>

              {row.key === "microphone" && micTesting && (
                <div className="space-y-1 pt-1">
                  <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 transition-all duration-75"
                      style={{ width: `${micLevel}%` }}
                    />
                  </div>
                </div>
              )}

              {row.key === "camera" && camActive && (
                <div className="pt-1">
                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className="w-full max-h-48 rounded-xl border border-border bg-black object-cover"
                  />
                </div>
              )}

              {row.status === "denied" && (
                <p className="text-[11px] text-muted-foreground">
                  Turn {row.label} ON via browser site settings (click <strong>(i)</strong> left of URL &rarr; <strong>Reset to default</strong> &rarr; <strong>Refresh</strong>).
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
