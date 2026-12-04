import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  getMobilePermissionStates,
  type MobilePermissionKey,
  type MobilePermissionStates,
  type MobilePermissionStatus,
  requestMobilePermission,
} from "@/lib/mobile-permissions";

interface MobilePermissionsPanelProps {
  onLocationGranted?: () => void;
}

const PERMISSION_ROWS: Array<{
  key: MobilePermissionKey;
  label: string;
  desc: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
}> = [
  {
    key: "location",
    label: "Location",
    desc: "For emergency and nearby help",
    icon: "location-outline",
  },
  {
    key: "microphone",
    label: "Microphone",
    desc: "For voice conversations",
    icon: "mic-outline",
  },
  {
    key: "camera",
    label: "Camera",
    desc: "For evidence and documents",
    icon: "camera-outline",
  },
  {
    key: "notifications",
    label: "Notifications",
    desc: "For safety alerts and updates",
    icon: "notifications-outline",
  },
];

export function MobilePermissionsPanel({
  onLocationGranted,
}: MobilePermissionsPanelProps) {
  const [states, setStates] = useState<MobilePermissionStates>({
    location: "prompt",
    microphone: "prompt",
    camera: "prompt",
    notifications: "prompt",
  });
  const [busyKey, setBusyKey] = useState<MobilePermissionKey | null>(null);

  const refreshStates = useCallback(async () => {
    const next = await getMobilePermissionStates();
    setStates(next);
  }, []);

  useEffect(() => {
    void refreshStates();
    const sub = AppState.addEventListener("change", (nextAppState) => {
      if (nextAppState === "active") {
        void refreshStates();
      }
    });
    return () => sub.remove();
  }, [refreshStates]);

  const handleRequest = async (key: MobilePermissionKey) => {
    setBusyKey(key);
    try {
      const status = await requestMobilePermission(key);
      setStates((prev) => ({ ...prev, [key]: status }));
      if (key === "location" && status === "granted") {
        onLocationGranted?.();
      }
      await refreshStates();
    } finally {
      setBusyKey(null);
    }
  };

  const renderBadge = (status: MobilePermissionStatus) => {
    if (status === "granted") {
      return (
        <View style={[styles.badge, styles.badgeGranted]}>
          <Ionicons name="checkmark-circle" size={12} color="#047857" />
          <Text style={styles.badgeGrantedText}>Allowed</Text>
        </View>
      );
    }
    if (status === "denied") {
      return (
        <View style={[styles.badge, styles.badgeDenied]}>
          <Ionicons name="close-circle" size={12} color="#B91C1C" />
          <Text style={styles.badgeDeniedText}>Blocked</Text>
        </View>
      );
    }
    return (
      <View style={[styles.badge, styles.badgePrompt]}>
        <Text style={styles.badgePromptText}>Not Asked</Text>
      </View>
    );
  };

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>Device Permissions (Live)</Text>
        <TouchableOpacity
          onPress={() => void Linking.openSettings()}
          style={styles.settingsChip}
        >
          <Ionicons name="options-outline" size={13} color="#0F766E" />
          <Text style={styles.settingsChipText}>App Settings</Text>
        </TouchableOpacity>
      </View>

      {PERMISSION_ROWS.map((row, idx) => {
        const status = states[row.key];
        const isBusy = busyKey === row.key;
        return (
          <View
            key={row.key}
            style={[
              styles.row,
              idx !== PERMISSION_ROWS.length - 1 && styles.rowBorder,
            ]}
          >
            <View style={styles.iconBox}>
              <Ionicons name={row.icon} size={18} color="#0F766E" />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.labelRow}>
                <Text style={styles.rowLabel}>{row.label}</Text>
                {renderBadge(status)}
              </View>
              <Text style={styles.rowDesc}>{row.desc}</Text>
            </View>
            <TouchableOpacity
              onPress={() => void handleRequest(row.key)}
              disabled={isBusy}
              style={[
                styles.actionBtn,
                status === "granted" && styles.actionBtnDone,
              ]}
            >
              {isBusy ? (
                <ActivityIndicator size="small" color="#0F766E" />
              ) : (
                <Text
                  style={[
                    styles.actionBtnText,
                    status === "granted" && styles.actionBtnDoneText,
                  ]}
                >
                  {status === "granted"
                    ? row.key === "location"
                      ? "Refresh"
                      : "Active"
                    : status === "denied"
                      ? "Retry"
                      : "Allow"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 14,
    gap: 8,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0F172A",
  },
  settingsChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#F0FDFA",
    borderColor: "#99F6E4",
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  settingsChipText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0F766E",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "#F0FDFA",
    alignItems: "center",
    justifyContent: "center",
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  rowLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
  },
  rowDesc: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 2,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  badgeGranted: { backgroundColor: "#ECFDF5" },
  badgeGrantedText: { fontSize: 10, fontWeight: "700", color: "#047857" },
  badgeDenied: { backgroundColor: "#FEF2F2" },
  badgeDeniedText: { fontSize: 10, fontWeight: "700", color: "#B91C1C" },
  badgePrompt: { backgroundColor: "#F1F5F9" },
  badgePromptText: { fontSize: 10, fontWeight: "700", color: "#475569" },
  actionBtn: {
    backgroundColor: "#0F766E",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
    minWidth: 64,
    alignItems: "center",
  },
  actionBtnDone: {
    backgroundColor: "#F0FDFA",
    borderWidth: 1,
    borderColor: "#99F6E4",
  },
  actionBtnText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  actionBtnDoneText: {
    color: "#0F766E",
  },
});
