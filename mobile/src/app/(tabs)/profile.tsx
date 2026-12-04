import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { MobilePermissionsPanel } from "@/components/MobilePermissionsPanel";
import { LANGUAGES, useI18n } from "@/lib/i18n";
import {
  supabase,
  syncMobileUserProfile,
  type MobileUserProfile,
} from "@/lib/supabase";

export default function MobileProfileScreen() {
  const router = useRouter();
  const { lang, setLang, t } = useI18n();
  const [profile, setProfile] = useState<MobileUserProfile | null>(null);
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (data.user) {
        const synced = await syncMobileUserProfile(data.user);
        setProfile(synced);
        setFullName(synced?.full_name || "");
        setPhone(synced?.phone_number || "");
      }
    });
  }, []);

  const handleSave = async () => {
    if (!profile?.id) return;
    if (fullName.trim().length < 2) {
      Alert.alert("Validation", "Full name must be at least 2 characters.");
      return;
    }
    setSaving(true);
    try {
      const cleanName = fullName.trim();
      const cleanPhone = phone.trim() || null;

      await supabase.auth.updateUser({
        data: { full_name: cleanName, phone_number: cleanPhone },
      });

      const { data: upData } = await supabase
        .from("user_profiles")
        .upsert(
          {
            id: profile.id,
            full_name: cleanName,
            email: profile.email,
            phone_number: cleanPhone,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "id" }
        )
        .select("*")
        .maybeSingle();

      await supabase
        .from("profiles")
        .update({
          full_name: cleanName,
          phone_number: cleanPhone,
          updated_at: new Date().toISOString(),
        })
        .eq("id", profile.id);

      setProfile(
        (upData as MobileUserProfile) || {
          ...profile,
          full_name: cleanName,
          phone_number: cleanPhone,
        }
      );
      setEditing(false);
      Alert.alert("Saved", "Profile updated.");
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.replace("/login");
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <Text style={styles.header}>{t("profile.title")}</Text>

      {/* Account Card */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {(profile?.full_name || profile?.email || "M")
                .charAt(0)
                .toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>
              {profile?.full_name || "Meyyurai Citizen"}
            </Text>
            <Text style={styles.email}>{profile?.email || "—"}</Text>
            <Text style={styles.badge}>
              {profile?.auth_provider === "google"
                ? "Google Account"
                : "Email & Password"}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => setEditing(!editing)}
            style={styles.editBtn}
          >
            <Ionicons name="pencil" size={16} color="#0F766E" />
          </TouchableOpacity>
        </View>

        <View style={styles.metaBlock}>
          <Text style={styles.metaText}>
            Phone: {profile?.phone_number || "Not added yet"}
          </Text>
          <Text style={styles.metaText}>
            Account Created:{" "}
            {profile?.created_at
              ? new Date(profile.created_at).toLocaleDateString("en-IN")
              : "—"}
          </Text>
        </View>

        {editing && (
          <View style={styles.editForm}>
            <TextInput
              value={fullName}
              onChangeText={setFullName}
              placeholder="Full Name"
              style={styles.input}
            />
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="Phone Number (+91...)"
              keyboardType="phone-pad"
              style={styles.input}
            />
            <TouchableOpacity
              onPress={handleSave}
              disabled={saving}
              style={styles.saveBtn}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.saveText}>{t("profile.save")}</Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </View>

      <MobilePermissionsPanel />

      {/* Language Switcher */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>{t("profile.language")}</Text>
        <View style={styles.langGrid}>
          {LANGUAGES.map((l) => (
            <TouchableOpacity
              key={l.code}
              onPress={() => setLang(l.code)}
              style={[styles.langBtn, lang === l.code && styles.langBtnActive]}
            >
              <Text
                style={[
                  styles.langText,
                  lang === l.code && styles.langTextActive,
                ]}
              >
                {l.native}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <TouchableOpacity onPress={handleSignOut} style={styles.logoutBtn}>
        <Ionicons name="log-out-outline" size={18} color="#FFFFFF" />
        <Text style={styles.logoutText}>{t("profile.logout")}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#F8FAFC" },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  header: { fontSize: 18, fontWeight: "800", color: "#0F172A" },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 16,
    gap: 12,
  },
  rowBetween: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#CCFBF1",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 20, fontWeight: "800", color: "#0F766E" },
  name: { fontSize: 16, fontWeight: "800", color: "#0F172A" },
  email: { fontSize: 12, color: "#475569", marginTop: 2 },
  badge: {
    marginTop: 4,
    fontSize: 10,
    fontWeight: "700",
    color: "#0F766E",
  },
  editBtn: {
    padding: 8,
    borderRadius: 10,
    backgroundColor: "#F0FDFA",
  },
  metaBlock: {
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    paddingTop: 10,
    gap: 4,
  },
  metaText: { fontSize: 12, color: "#334155" },
  editForm: { gap: 8, paddingTop: 6 },
  input: {
    backgroundColor: "#F8FAFC",
    borderColor: "#CBD5E1",
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  saveBtn: {
    backgroundColor: "#0F766E",
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: "center",
  },
  saveText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  sectionTitle: { fontSize: 14, fontWeight: "800", color: "#0F172A" },
  langGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  langBtn: {
    width: "48%",
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    alignItems: "center",
  },
  langBtnActive: { backgroundColor: "#0F766E", borderColor: "#0F766E" },
  langText: { fontSize: 13, fontWeight: "700", color: "#334155" },
  langTextActive: { color: "#FFFFFF" },
  logoutBtn: {
    backgroundColor: "#DC2626",
    borderRadius: 14,
    paddingVertical: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  logoutText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
});
