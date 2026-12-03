import Constants from "expo-constants";
import { Platform } from "react-native";
import { supabase } from "./supabase";

export function getApiBaseUrl(): string {
  const explicit = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, "");

  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const host = hostUri.split(":")[0];
    if (host) {
      return `http://${host}:8081`;
    }
  }

  const pcIp = process.env.EXPO_PUBLIC_PC_IP?.trim();
  if (Platform.OS !== "web" && pcIp) {
    return `http://${pcIp}:8081`;
  }

  return "http://localhost:8081";
}

export async function getAuthHeaders(): Promise<Record<string, string>> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (session?.access_token) {
    headers.Authorization = `Bearer ${session.access_token}`;
  }
  return headers;
}
