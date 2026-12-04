// Runtime permission helpers + live Permissions API subscription for Location,
// Microphone, Camera, and Notifications.

import { toast } from "sonner";

export type PermissionResult = "granted" | "denied" | "prompt" | "unsupported";

export interface DevicePermissionStates {
  location: PermissionResult;
  microphone: PermissionResult;
  camera: PermissionResult;
  notifications: PermissionResult;
}

function getPositionWithOptions(options: PositionOptions): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

/**
 * Fetches browser GPS reliably across desktop (Windows/macOS Wi-Fi location) and mobile:
 * tries high accuracy first, then falls back cleanly to standard network location if
 * high-accuracy GPS hardware times out or is unavailable.
 */
export async function getReliableCurrentPosition(): Promise<{
  position: GeolocationPosition | null;
  errorCode: number | null;
  errorMessage: string | null;
}> {
  if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
    return {
      position: null,
      errorCode: null,
      errorMessage: "Geolocation is not supported in this browser.",
    };
  }

  try {
    // Request fresh, high-accuracy coordinates (matching Google Maps) first
    const pos = await getPositionWithOptions({
      enableHighAccuracy: true,
      timeout: 6000,
      maximumAge: 0,
    });
    return { position: pos, errorCode: null, errorMessage: null };
  } catch (err: any) {
    if (err?.code === 1) {
      return {
        position: null,
        errorCode: 1,
        errorMessage: "Location permission was denied.",
      };
    }
    try {
      const fallbackPos = await getPositionWithOptions({
        enableHighAccuracy: false,
        timeout: 6000,
        maximumAge: 30_000,
      });
      return { position: fallbackPos, errorCode: null, errorMessage: null };
    } catch (fallbackErr: any) {
      return {
        position: null,
        errorCode: typeof fallbackErr?.code === "number" ? fallbackErr.code : null,
        errorMessage:
          fallbackErr?.code === 1
            ? "Location permission was denied."
            : fallbackErr?.message || "Could not obtain GPS signal.",
      };
    }
  }
}

export async function requestLocation(): Promise<GeolocationPosition | null> {
  if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
    toast.error("Location is not supported on this device");
    return null;
  }
  const { position, errorCode } = await getReliableCurrentPosition();
  if (!position) {
    toast.error(
      errorCode === 1
        ? "Location permission denied"
        : "Couldn't access location — check OS location settings or search city manually"
    );
    return null;
  }
  toast.success("Location access allowed and active.");
  return position;
}

export async function requestMicrophone(): Promise<PermissionResult> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia)
    return "unsupported";
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((t) => t.stop());
    toast.success("Microphone access allowed.");
    return "granted";
  } catch (err: any) {
    if (err?.name === "NotFoundError" || err?.name === "DevicesNotFoundError") {
      toast.error("No microphone hardware found on this device.");
      return "unsupported";
    }
    if (err?.name === "NotReadableError" || err?.name === "TrackStartError") {
      toast.error("Microphone is currently in use by another application.");
      return "denied";
    }
    toast.error(
      "Microphone is blocked by browser — click (i) next to localhost:8080, toggle Microphone ON (or Reset to default), then refresh."
    );
    return "denied";
  }
}

export async function requestCamera(): Promise<PermissionResult> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia)
    return "unsupported";
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    stream.getTracks().forEach((t) => t.stop());
    toast.success("Camera access allowed.");
    return "granted";
  } catch (err: any) {
    if (err?.name === "NotFoundError" || err?.name === "DevicesNotFoundError") {
      toast.error("No camera hardware found on this device.");
      return "unsupported";
    }
    if (err?.name === "NotReadableError" || err?.name === "TrackStartError") {
      toast.error("Camera is currently in use by another application.");
      return "denied";
    }
    toast.error(
      "Camera is blocked by browser — click (i) next to localhost:8080, toggle Camera ON (or Reset to default), then refresh."
    );
    return "denied";
  }
}

export async function requestNotifications(): Promise<PermissionResult> {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  if (Notification.permission === "granted") {
    toast.success("Notifications are already allowed.");
    return "granted";
  }
  const result = await Notification.requestPermission();
  if (result === "granted") {
    toast.success("Notification alerts allowed.");
    return "granted";
  }
  toast.error(
    "Notifications are blocked by browser — click (i) next to localhost:8080, toggle Notifications ON (or Reset to default), then refresh."
  );
  return "denied";
}

export async function requestContacts(): Promise<PermissionResult> {
  // @ts-expect-error contacts is experimental
  if (typeof navigator === "undefined" || !navigator.contacts?.select) return "unsupported";
  return "granted";
}

function mapPermissionState(state?: PermissionState | string): PermissionResult {
  if (state === "granted") return "granted";
  if (state === "denied") return "denied";
  if (state === "prompt" || state === "default") return "prompt";
  return "unsupported";
}

export async function querySinglePermission(
  name: "geolocation" | "microphone" | "camera"
): Promise<PermissionResult> {
  if (typeof navigator === "undefined") return "unsupported";
  if (name === "geolocation" && !("geolocation" in navigator)) return "unsupported";
  if ((name === "microphone" || name === "camera") && !navigator.mediaDevices?.getUserMedia) {
    return "unsupported";
  }
  if (!navigator.permissions?.query) return "prompt";
  try {
    const status = await navigator.permissions.query({ name: name as PermissionName });
    return mapPermissionState(status.state);
  } catch {
    return "prompt";
  }
}

export async function getDevicePermissionStates(): Promise<DevicePermissionStates> {
  const [location, microphone, camera] = await Promise.all([
    querySinglePermission("geolocation"),
    querySinglePermission("microphone"),
    querySinglePermission("camera"),
  ]);

  let notifications: PermissionResult = "unsupported";
  if (typeof window !== "undefined" && "Notification" in window) {
    notifications = mapPermissionState(Notification.permission);
  }

  return { location, microphone, camera, notifications };
}

export function subscribeDevicePermissions(onUpdate: () => void): () => void {
  if (typeof navigator === "undefined" || !navigator.permissions?.query) {
    return () => {};
  }

  let active = true;
  const cleanups: Array<() => void> = [];

  (["geolocation", "microphone", "camera", "notifications"] as const).forEach((name) => {
    navigator.permissions
      .query({ name: name as PermissionName })
      .then((status) => {
        if (!active) return;
        const handler = () => onUpdate();
        status.addEventListener("change", handler);
        cleanups.push(() => status.removeEventListener("change", handler));
      })
      .catch(() => {
        // Ignore browsers that reject certain PermissionNames (e.g. camera/microphone on older WebKit)
      });
  });

  return () => {
    active = false;
    cleanups.forEach((fn) => fn());
  };
}
