import * as Location from "expo-location";
import { Alert, Linking, PermissionsAndroid, Platform } from "react-native";

export type MobilePermissionKey =
  | "location"
  | "microphone"
  | "camera"
  | "notifications";

export type MobilePermissionStatus = "granted" | "denied" | "prompt";

export type MobilePermissionStates = Record<
  MobilePermissionKey,
  MobilePermissionStatus
>;

export async function getMobilePermissionStates(): Promise<MobilePermissionStates> {
  const states: MobilePermissionStates = {
    location: "prompt",
    microphone: "prompt",
    camera: "prompt",
    notifications: "prompt",
  };

  try {
    const loc = await Location.getForegroundPermissionsAsync();
    states.location = loc.granted
      ? "granted"
      : loc.canAskAgain === false
        ? "denied"
        : "prompt";
  } catch {
    states.location = "prompt";
  }

  if (Platform.OS === "android") {
    try {
      const micGranted = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO
      );
      states.microphone = micGranted ? "granted" : "prompt";
    } catch {
      states.microphone = "prompt";
    }

    try {
      const camGranted = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.CAMERA
      );
      states.camera = camGranted ? "granted" : "prompt";
    } catch {
      states.camera = "prompt";
    }

    const androidVersion =
      typeof Platform.Version === "number"
        ? Platform.Version
        : parseInt(String(Platform.Version), 10) || 0;
    if (androidVersion >= 33) {
      try {
        const notifPerm = (PermissionsAndroid.PERMISSIONS as any)
          .POST_NOTIFICATIONS;
        if (notifPerm) {
          const notifGranted = await PermissionsAndroid.check(notifPerm);
          states.notifications = notifGranted ? "granted" : "prompt";
        } else {
          states.notifications = "granted";
        }
      } catch {
        states.notifications = "prompt";
      }
    } else {
      states.notifications = "granted";
    }
  } else if (Platform.OS === "web" && typeof navigator !== "undefined") {
    if ("Notification" in window) {
      states.notifications =
        Notification.permission === "granted"
          ? "granted"
          : Notification.permission === "denied"
            ? "denied"
            : "prompt";
    }
  }

  return states;
}

function promptOpenDeviceSettings(label: string) {
  Alert.alert(
    `${label} Permission Needed`,
    `${label} was blocked in device settings. Open App Settings to enable ${label}.`,
    [
      { text: "Cancel", style: "cancel" },
      { text: "Open Settings", onPress: () => void Linking.openSettings() },
    ]
  );
}

export async function requestMobilePermission(
  key: MobilePermissionKey
): Promise<MobilePermissionStatus> {
  if (key === "location") {
    const res = await Location.requestForegroundPermissionsAsync();
    if (res.granted) return "granted";
    if (res.canAskAgain === false) {
      promptOpenDeviceSettings("Location");
      return "denied";
    }
    return "denied";
  }

  if (Platform.OS === "android") {
    const permMap: Record<Exclude<MobilePermissionKey, "location">, any> = {
      microphone: PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
      camera: PermissionsAndroid.PERMISSIONS.CAMERA,
      notifications: (PermissionsAndroid.PERMISSIONS as any)
        .POST_NOTIFICATIONS,
    };
    const labelMap: Record<Exclude<MobilePermissionKey, "location">, string> = {
      microphone: "Microphone",
      camera: "Camera",
      notifications: "Notifications",
    };

    const androidVersion =
      typeof Platform.Version === "number"
        ? Platform.Version
        : parseInt(String(Platform.Version), 10) || 0;
    if (key === "notifications" && (androidVersion < 33 || !permMap[key])) {
      return "granted";
    }

    const res = await PermissionsAndroid.request(permMap[key]);
    if (res === PermissionsAndroid.RESULTS.GRANTED) return "granted";
    if (res === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
      promptOpenDeviceSettings(labelMap[key]);
    }
    return "denied";
  }

  if (Platform.OS === "web") {
    if (key === "notifications" && "Notification" in window) {
      const p = await Notification.requestPermission();
      return p === "granted" ? "granted" : p === "denied" ? "denied" : "prompt";
    }
    if (
      (key === "microphone" || key === "camera") &&
      typeof navigator !== "undefined" &&
      navigator.mediaDevices?.getUserMedia
    ) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia(
          key === "microphone" ? { audio: true } : { video: true }
        );
        stream.getTracks().forEach((tr) => tr.stop());
        return "granted";
      } catch {
        return "denied";
      }
    }
  }

  promptOpenDeviceSettings(
    key.charAt(0).toUpperCase() + key.slice(1)
  );
  return "prompt";
}
