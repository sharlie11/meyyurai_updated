import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { getApiBaseUrl } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/lib/supabase";

const CATEGORY_CARDS = [
  { slug: "women", label: "Women & Child", icon: "shield-checkmark-outline" as const },
  { slug: "employee", label: "Labour Rights", icon: "briefcase-outline" as const },
  { slug: "consumer", label: "Consumer", icon: "cart-outline" as const },
  { slug: "cyber", label: "Cyber Crime", icon: "globe-outline" as const },
  { slug: "domestic", label: "Domestic Violence", icon: "home-outline" as const },
  { slug: "property", label: "Property", icon: "document-text-outline" as const },
  { slug: "criminal", label: "Criminal Law", icon: "scale-outline" as const },
  { slug: "civil", label: "Civil Matters", icon: "layers-outline" as const },
];

export default function MobileHomeScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const [userName, setUserName] = useState("Citizen");
  const [serverReachable, setServerReachable] = useState<boolean | null>(null);
  const apiUrl = getApiBaseUrl();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      const u = data?.user;
      if (u) {
        setUserName(
          (u.user_metadata?.full_name as string) ||
            u.email?.split("@")[0] ||
            "Citizen"
        );
      }
    });

    fetch(`${apiUrl}/api/emergency/geocode?q=Chennai`)
      .then((r) => setServerReachable(r.ok))
      .catch(() => setServerReachable(false));
  }, [apiUrl]);

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Welcome Card */}
      <View style={styles.heroCard}>
        <Text style={styles.heroTitle}>{t("home.welcome", { name: userName })}</Text>
        <Text style={styles.heroSub}>{t("home.subtitle")}</Text>

        <View style={styles.statusChip}>
          <View
            style={[
              styles.dot,
              {
                backgroundColor:
                  serverReachable === true
                    ? "#34D399"
                    : serverReachable === false
                      ? "#FBBF24"
                      : "#94A3B8",
              },
            ]}
          />
          <Text style={styles.statusText}>
            {t("home.serverStatus")}:{" "}
            {serverReachable === true
              ? `Connected (${apiUrl})`
              : serverReachable === false
                ? `Offline Mode (${apiUrl})`
                : "Checking..."}
          </Text>
        </View>
      </View>

      {/* Primary Quick Actions */}
      <View style={styles.actionRow}>
        <TouchableOpacity
          onPress={() => router.push("/assistant")}
          style={[styles.actionTile, { backgroundColor: "#ECFEFF", borderColor: "#99F6E4" }]}
        >
          <Ionicons name="sparkles" size={24} color="#0F766E" />
          <Text style={styles.actionTitle}>{t("home.askAi")}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.push("/laws")}
          style={[styles.actionTile, { backgroundColor: "#F0FDF4", borderColor: "#BBF7D0" }]}
        >
          <Ionicons name="book" size={24} color="#15803D" />
          <Text style={styles.actionTitle}>{t("home.searchLaws")}</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        onPress={() => router.push("/emergency")}
        onLongPress={() => Linking.openURL("tel:112")}
        style={styles.sosBtn}
      >
        <Ionicons name="call" size={22} color="#FFFFFF" />
        <View style={{ flex: 1 }}>
          <Text style={styles.sosTitle}>{t("home.emergencySos")}</Text>
          <Text style={styles.sosHint}>
            Tap for Nearby Services & Animal Rescue • Hold to Dial 112
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#FFFFFF" />
      </TouchableOpacity>

      {/* Legal Categories Grid */}
      <Text style={styles.sectionTitle}>{t("home.categories")}</Text>
      <View style={styles.grid}>
        {CATEGORY_CARDS.map((cat) => (
          <TouchableOpacity
            key={cat.slug}
            onPress={() =>
              router.push({ pathname: "/laws", params: { category: cat.slug } })
            }
            style={styles.catCard}
          >
            <Ionicons name={cat.icon} size={22} color="#0F766E" />
            <Text style={styles.catText}>{cat.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Awareness Note */}
      <View style={styles.disclaimer}>
        <Ionicons name="information-circle-outline" size={18} color="#B45309" />
        <Text style={styles.disclaimerText}>
          Meyyurai provides legal information for citizen awareness. For immediate
          danger dial 112.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#F8FAFC" },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  heroCard: {
    backgroundColor: "#0F766E",
    borderRadius: 20,
    padding: 18,
    gap: 8,
  },
  heroTitle: { color: "#FFFFFF", fontSize: 22, fontWeight: "800" },
  heroSub: { color: "#CCFBF1", fontSize: 13 },
  statusChip: {
    marginTop: 4,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(15, 23, 42, 0.25)",
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { color: "#E2E8F0", fontSize: 11, fontWeight: "600" },
  actionRow: { flexDirection: "row", gap: 10 },
  actionTile: {
    flex: 1,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
  },
  actionTitle: { fontSize: 13, fontWeight: "700", color: "#0F172A" },
  sosBtn: {
    backgroundColor: "#DC2626",
    borderRadius: 16,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  sosTitle: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
  sosHint: { color: "#FEE2E2", fontSize: 11, marginTop: 2 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
    marginTop: 4,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  catCard: {
    width: "48%",
    backgroundColor: "#FFFFFF",
    borderColor: "#E2E8F0",
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    gap: 8,
  },
  catText: { fontSize: 13, fontWeight: "700", color: "#1E293B" },
  disclaimer: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: "#FEF3C7",
    borderColor: "#FDE68A",
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
  },
  disclaimerText: { flex: 1, fontSize: 11, color: "#92400E" },
});
