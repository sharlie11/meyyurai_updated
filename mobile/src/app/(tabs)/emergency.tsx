import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { getApiBaseUrl } from "@/lib/api";
import { MOBILE_HELPLINES, WHAT_HAPPENED_OPTIONS } from "@/lib/helplines";
import { useI18n } from "@/lib/i18n";
import { MobilePermissionsPanel } from "@/components/MobilePermissionsPanel";

function formatPlaceLabel(loc: {
  city?: string;
  district?: string;
  state?: string;
  postcode?: string;
  displayName?: string;
}): string {
  const parts = Array.from(
    new Set(
      [loc.city, loc.district, loc.state]
        .map((v) => (typeof v === "string" ? v.trim() : ""))
        .filter(Boolean)
    )
  );
  const base = parts.join(", ") || loc.displayName || "Current Location";
  return loc.postcode ? `${base} — ${loc.postcode}` : base;
}

interface NearbyService {
  id: string;
  name: string;
  serviceType: string;
  distanceKm: number;
  address: string;
  phone: string | null;
  sourceLabel: string;
  directionsUrl: string;
}

export default function MobileEmergencyScreen() {
  const { t } = useI18n();
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [placeLabel, setPlaceLabel] = useState("Tap GPS or search city");
  const [manualQuery, setManualQuery] = useState("");
  const [services, setServices] = useState<NearbyService[]>([]);
  const [loadingNearby, setLoadingNearby] = useState(false);
  const [selectedSituationId, setSelectedSituationId] = useState<string | null>(
    null
  );

  const loadNearbyByCoords = useCallback(async (lat: number, lon: number) => {
    setLoadingNearby(true);
    try {
      const res = await fetch(
        `${getApiBaseUrl()}/api/emergency/nearby?lat=${lat}&lon=${lon}`
      );
      if (res.ok) {
        const data = await res.json();
        setServices((data.services || []).slice(0, 12));
        if (data.location) {
          setPlaceLabel(formatPlaceLabel(data.location));
          return;
        }
      }
    } catch {
      // Keep verified helplines usable offline
    } finally {
      setLoadingNearby(false);
    }

    try {
      const localGeo = await Location.reverseGeocodeAsync({
        latitude: lat,
        longitude: lon,
      });
      if (localGeo?.[0]) {
        const g = localGeo[0];
        setPlaceLabel(
          formatPlaceLabel({
            city: g.district || g.subregion || g.city || undefined,
            district: g.subregion || g.city || undefined,
            state: g.region || undefined,
            postcode: g.postalCode || undefined,
          })
        );
      }
    } catch {
      // Non-blocking fallback
    }
  }, []);

  const requestGps = useCallback(async () => {
    setLoadingNearby(true);
    setManualQuery("");
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== "granted") {
        setPlaceLabel("GPS denied — allow Location below or enter city/pincode");
        setLoadingNearby(false);
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude });
      setPlaceLabel(
        `${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`
      );
      await loadNearbyByCoords(pos.coords.latitude, pos.coords.longitude);
    } catch {
      setPlaceLabel("GPS unavailable — search city below");
      setLoadingNearby(false);
    }
  }, [loadNearbyByCoords]);

  useEffect(() => {
    void requestGps();
  }, [requestGps]);

  const searchManualPlace = async () => {
    const q = manualQuery.trim();
    if (!q) return;
    setLoadingNearby(true);
    try {
      const res = await fetch(
        `${getApiBaseUrl()}/api/emergency/nearby?q=${encodeURIComponent(q)}`
      );
      const data = await res.json();
      if (res.ok && data.location) {
        setCoords({
          lat: data.location.latitude,
          lon: data.location.longitude,
        });
        setPlaceLabel(formatPlaceLabel({ ...data.location, displayName: q }));
        setServices((data.services || []).slice(0, 12));
      }
    } finally {
      setLoadingNearby(false);
    }
  };

  const dial = (num: string) => {
    const clean = num.replace(/[^+\d]/g, "");
    if (clean) void Linking.openURL(`tel:${clean}`);
  };

  const shareLiveLocationSms = () => {
    const mapUrl = coords
      ? `https://maps.google.com/?q=${coords.lat},${coords.lon}`
      : "";
    const body = `MEYYURAI EMERGENCY ALERT\nArea: ${placeLabel}${
      mapUrl ? `\nLive Location: ${mapUrl}` : ""
    }\nIf unreachable, please contact 112.`;
    void Linking.openURL(`sms:?body=${encodeURIComponent(body)}`);
  };

  const shareNativeSheet = async () => {
    const mapUrl = coords
      ? `https://maps.google.com/?q=${coords.lat},${coords.lon}`
      : "";
    await Share.share({
      message: `MEYYURAI EMERGENCY ALERT\nArea: ${placeLabel}${
        mapUrl ? `\nLive Location: ${mapUrl}` : ""
      }\nCall 112 if unreachable.`,
    });
  };

  const selectedSituation = WHAT_HAPPENED_OPTIONS.find(
    (s) => s.id === selectedSituationId
  );
  const matchedHelplines = selectedSituation
    ? MOBILE_HELPLINES.filter((h) =>
        selectedSituation.helplineIds.includes(h.id)
      )
    : [];
  const animalHelplines = MOBILE_HELPLINES.filter(
    (h) => h.category === "animal_pet"
  );

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {/* Top 112 / 108 Action Bar */}
      <View style={styles.urgentBanner}>
        <Text style={styles.urgentTitle}>{t("emergency.title")}</Text>
        <View style={styles.urgentButtons}>
          <TouchableOpacity
            onPress={() => dial("112")}
            style={[styles.dialMainBtn, { backgroundColor: "#DC2626" }]}
          >
            <Ionicons name="call" size={18} color="#FFFFFF" />
            <Text style={styles.dialMainText}>112 Police / SOS</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => dial("108")}
            style={[styles.dialMainBtn, { backgroundColor: "#B91C1C" }]}
          >
            <Ionicons name="medkit" size={18} color="#FFFFFF" />
            <Text style={styles.dialMainText}>108 Ambulance</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Location + Share Live Location */}
      <View style={styles.card}>
        <Text style={styles.cardLabel}>Active Location: {placeLabel}</Text>
        <View style={styles.rowGap}>
          <TouchableOpacity onPress={requestGps} style={styles.gpsBtn}>
            <Ionicons name="locate" size={16} color="#0F766E" />
            <Text style={styles.gpsBtnText}>{t("emergency.gpsLocate")}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={shareLiveLocationSms} style={styles.smsBtn}>
            <Ionicons name="chatbubble-ellipses-outline" size={16} color="#FFFFFF" />
            <Text style={styles.smsBtnText}>SMS Location</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={shareNativeSheet} style={styles.gpsBtn}>
            <Ionicons name="share-social-outline" size={16} color="#0F766E" />
          </TouchableOpacity>
        </View>

        <View style={[styles.rowGap, { marginTop: 8 }]}>
          <TextInput
            value={manualQuery}
            onChangeText={setManualQuery}
            placeholder={t("emergency.manualPlaceholder")}
            placeholderTextColor="#94A3B8"
            style={styles.input}
          />
          <TouchableOpacity onPress={searchManualPlace} style={styles.goBtn}>
            <Text style={styles.goBtnText}>{t("emergency.nearbyBtn")}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <MobilePermissionsPanel onLocationGranted={() => void requestGps()} />

      {/* What Happened? Smart Triage */}
      <Text style={styles.sectionTitle}>{t("emergency.whatHappened")}</Text>
      <View style={styles.triageGrid}>
        {WHAT_HAPPENED_OPTIONS.map((sit) => {
          const active = sit.id === selectedSituationId;
          return (
            <TouchableOpacity
              key={sit.id}
              onPress={() =>
                setSelectedSituationId(active ? null : sit.id)
              }
              style={[styles.triageBtn, active && styles.triageBtnActive]}
            >
              <Text
                style={[styles.triageText, active && styles.triageTextActive]}
              >
                {sit.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {selectedSituation && (
        <View style={styles.triagePanel}>
          <Text style={styles.triagePanelTitle}>Recommended Action</Text>
          <Text style={styles.triageStep}>{selectedSituation.step}</Text>
          {matchedHelplines.map((h) => (
            <View key={h.id} style={styles.inlineHelplineRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.helplineName}>{h.name}</Text>
                <Text style={styles.helplineWhen}>{h.whenToCall}</Text>
              </View>
              <TouchableOpacity
                onPress={() => dial(h.number)}
                style={styles.callSmallBtn}
              >
                <Text style={styles.callSmallText}>Call {h.number}</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      {/* Nearby Mapped Services */}
      <Text style={styles.sectionTitle}>Nearby Services</Text>
      {loadingNearby ? (
        <ActivityIndicator size="small" color="#0F766E" />
      ) : services.length === 0 ? (
        <Text style={styles.mutedInfo}>
          Search your city or connect over Wi-Fi to load nearby Police,
          Hospitals, Fire, Vet, Women & Legal Aid centres. Verified national/state
          helplines below work anytime.
        </Text>
      ) : (
        services.map((svc) => (
          <View key={svc.id} style={styles.svcCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.svcBadge}>
                {svc.serviceType.replace("_", " ").toUpperCase()} •{" "}
                {svc.distanceKm.toFixed(1)} km • {svc.sourceLabel}
              </Text>
              <Text style={styles.svcName}>{svc.name}</Text>
              <Text style={styles.svcAddr}>{svc.address}</Text>
            </View>
            <View style={styles.rowGap}>
              {svc.phone && (
                <TouchableOpacity
                  onPress={() => dial(svc.phone!)}
                  style={styles.callSmallBtn}
                >
                  <Text style={styles.callSmallText}>{t("emergency.callNow")}</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={() => Linking.openURL(svc.directionsUrl)}
                style={styles.mapBtn}
              >
                <Text style={styles.mapBtnText}>{t("emergency.directions")}</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}

      {/* Animal & Pet Emergencies Spotlight */}
      <View style={styles.animalCard}>
        <Text style={styles.animalTitle}>{t("emergency.animalTitle")}</Text>
        {animalHelplines.map((h) => (
          <View key={h.id} style={styles.inlineHelplineRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.helplineName}>{h.name}</Text>
              <Text style={styles.helplineWhen}>
                {h.whenToCall} ({h.availability})
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => dial(h.number)}
              style={[styles.callSmallBtn, { backgroundColor: "#047857" }]}
            >
              <Text style={styles.callSmallText}>{h.number}</Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>

      {/* Complete Verified Helpline Directory */}
      <Text style={styles.sectionTitle}>Verified Helpline Directory (A–F)</Text>
      {MOBILE_HELPLINES.map((h) => (
        <View key={h.id} style={styles.svcCard}>
          <Text style={styles.svcBadge}>
            {h.sourceLabel.toUpperCase()} • {h.availability}
          </Text>
          <Text style={styles.svcName}>
            {h.name} — {h.number}
          </Text>
          <Text style={styles.svcAddr}>{h.whenToCall}</Text>
          <TouchableOpacity
            onPress={() => dial(h.number)}
            style={styles.callFullBtn}
          >
            <Ionicons name="call" size={16} color="#FFFFFF" />
            <Text style={styles.callFullText}>
              {t("emergency.callNow")} ({h.number})
            </Text>
          </TouchableOpacity>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#F8FAFC" },
  content: { padding: 16, gap: 12, paddingBottom: 40 },
  urgentBanner: {
    backgroundColor: "#FFF1F2",
    borderColor: "#FECDD3",
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    gap: 10,
  },
  urgentTitle: { fontSize: 17, fontWeight: "800", color: "#881337" },
  urgentButtons: { flexDirection: "row", gap: 10 },
  dialMainBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  dialMainText: { color: "#FFFFFF", fontWeight: "800", fontSize: 13 },
  card: {
    backgroundColor: "#FFFFFF",
    borderColor: "#E2E8F0",
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 8,
  },
  cardLabel: { fontSize: 12, fontWeight: "700", color: "#0F172A" },
  rowGap: { flexDirection: "row", gap: 8, alignItems: "center" },
  gpsBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#F0FDFA",
    borderColor: "#99F6E4",
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
  },
  gpsBtnText: { fontSize: 12, fontWeight: "700", color: "#0F766E" },
  smsBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#D97706",
    paddingVertical: 8,
    borderRadius: 10,
  },
  smsBtnText: { fontSize: 12, fontWeight: "700", color: "#FFFFFF" },
  input: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    borderColor: "#CBD5E1",
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: "#0F172A",
  },
  goBtn: {
    backgroundColor: "#0F766E",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  goBtnText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
    marginTop: 4,
  },
  triageGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  triageBtn: {
    width: "48%",
    backgroundColor: "#FFFFFF",
    borderColor: "#CBD5E1",
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  triageBtnActive: { backgroundColor: "#0F766E", borderColor: "#0F766E" },
  triageText: { fontSize: 12, fontWeight: "700", color: "#0F172A" },
  triageTextActive: { color: "#FFFFFF" },
  triagePanel: {
    backgroundColor: "#FFFFFF",
    borderColor: "#0F766E",
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  triagePanelTitle: { fontSize: 14, fontWeight: "800", color: "#0F766E" },
  triageStep: { fontSize: 13, color: "#1E293B", lineHeight: 19 },
  inlineHelplineRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
  },
  helplineName: { fontSize: 13, fontWeight: "700", color: "#0F172A" },
  helplineWhen: { fontSize: 11, color: "#475569", marginTop: 2 },
  callSmallBtn: {
    backgroundColor: "#DC2626",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
  },
  callSmallText: { color: "#FFFFFF", fontSize: 11, fontWeight: "800" },
  mapBtn: {
    backgroundColor: "#F1F5F9",
    borderColor: "#CBD5E1",
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  mapBtnText: { color: "#0F172A", fontSize: 11, fontWeight: "700" },
  svcCard: {
    backgroundColor: "#FFFFFF",
    borderColor: "#E2E8F0",
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    gap: 6,
  },
  svcBadge: { fontSize: 10, fontWeight: "800", color: "#0F766E" },
  svcName: { fontSize: 14, fontWeight: "800", color: "#0F172A" },
  svcAddr: { fontSize: 12, color: "#475569" },
  callFullBtn: {
    marginTop: 6,
    backgroundColor: "#DC2626",
    borderRadius: 10,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  callFullText: { color: "#FFFFFF", fontSize: 13, fontWeight: "800" },
  animalCard: {
    backgroundColor: "#ECFDF5",
    borderColor: "#A7F3D0",
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 8,
  },
  animalTitle: { fontSize: 15, fontWeight: "800", color: "#065F46" },
  mutedInfo: { fontSize: 12, color: "#64748B", lineHeight: 18 },
});
