import { Ionicons } from "@expo/vector-icons";
import { type Href, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LANGUAGES, useI18n } from "@/lib/i18n";
import {
  signInWithGoogleMobile,
  supabase,
  syncMobileUserProfile,
} from "@/lib/supabase";

export default function MobileAuthScreen() {
  const router = useRouter();
  const { lang, setLang, t } = useI18n();
  const [mode, setMode] = useState<"login" | "register" | "forgot">("login");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleSignIn = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg("Enter a valid email address.");
      return;
    }
    if (!password) {
      setErrorMsg("Enter your password.");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      if (data.user) {
        await syncMobileUserProfile(data.user);
      }
      router.replace("/" as Href);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (cleanName.length < 2) {
      setErrorMsg("Please enter your full name.");
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setErrorMsg("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            full_name: cleanName,
            phone_number: phone.trim() || null,
            auth_provider: "email",
          },
        },
      });
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      if (
        data?.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        setErrorMsg("An account is already registered with this email.");
        return;
      }
      if (!data.session && data.user) {
        setInfoMsg(
          `Verification link sent to ${cleanEmail}. Verify your email and sign in.`
        );
        setMode("login");
        return;
      }
      if (data.user) {
        await syncMobileUserProfile(data.user);
      }
      router.replace("/" as Href);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Sign up failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg("Enter your registered email address.");
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail);
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      setInfoMsg(`Password reset instructions sent to ${cleanEmail}.`);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setGoogleLoading(true);
    try {
      const res = await signInWithGoogleMobile();
      if (!res.ok) {
        setErrorMsg(res.error || "Google sign-in failed.");
        return;
      }
      router.replace("/" as Href);
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          {/* Language bar */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.langRow}
          >
            {LANGUAGES.map((l) => (
              <TouchableOpacity
                key={l.code}
                onPress={() => setLang(l.code)}
                style={[
                  styles.langPill,
                  lang === l.code && styles.langPillActive,
                ]}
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
          </ScrollView>

          <View style={styles.brand}>
            <View style={styles.logoCircle}>
              <Ionicons name="shield-checkmark" size={32} color="#14B8A6" />
            </View>
            <Text style={styles.brandTitle}>Meyyurai Mobile</Text>
            <Text style={styles.brandSub}>{t("home.subtitle")}</Text>
          </View>

          {/* Emergency quick bypass during crisis */}
          <TouchableOpacity
            onPress={() => router.push("/emergency")}
            style={styles.sosBanner}
          >
            <Ionicons name="warning" size={18} color="#FFFFFF" />
            <Text style={styles.sosBannerText}>
              {t("home.emergencySos")} — Tap for Immediate Help
            </Text>
          </TouchableOpacity>

          <View style={styles.card}>
            {mode !== "forgot" && (
              <View style={styles.tabRow}>
                <TouchableOpacity
                  onPress={() => {
                    setMode("login");
                    setErrorMsg(null);
                  }}
                  style={[styles.tabBtn, mode === "login" && styles.tabBtnActive]}
                >
                  <Text
                    style={[
                      styles.tabBtnText,
                      mode === "login" && styles.tabBtnTextActive,
                    ]}
                  >
                    {t("auth.signIn")}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    setMode("register");
                    setErrorMsg(null);
                  }}
                  style={[
                    styles.tabBtn,
                    mode === "register" && styles.tabBtnActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.tabBtnText,
                      mode === "register" && styles.tabBtnTextActive,
                    ]}
                  >
                    {t("auth.signUp")}
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {errorMsg ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            {infoMsg ? (
              <View style={styles.infoBox}>
                <Text style={styles.infoText}>{infoMsg}</Text>
              </View>
            ) : null}

            {mode !== "forgot" && (
              <>
                <TouchableOpacity
                  onPress={handleGoogleLogin}
                  disabled={googleLoading || loading}
                  style={styles.googleBtn}
                >
                  {googleLoading ? (
                    <ActivityIndicator size="small" color="#0F172A" />
                  ) : (
                    <>
                      <Ionicons name="logo-google" size={18} color="#EA4335" />
                      <Text style={styles.googleBtnText}>{t("auth.google")}</Text>
                    </>
                  )}
                </TouchableOpacity>
                <Text style={styles.orText}>OR</Text>
              </>
            )}

            {mode === "register" && (
              <>
                <Text style={styles.label}>Full Name</Text>
                <TextInput
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="e.g. Anandha Krishnan"
                  placeholderTextColor="#64748B"
                  style={styles.input}
                />
              </>
            )}

            <Text style={styles.label}>Email</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="citizen@example.com"
              placeholderTextColor="#64748B"
              keyboardType="email-address"
              autoCapitalize="none"
              style={styles.input}
            />

            {mode === "register" && (
              <>
                <Text style={styles.label}>Phone Number (Optional)</Text>
                <TextInput
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="+91 98765 43210"
                  placeholderTextColor="#64748B"
                  keyboardType="phone-pad"
                  style={styles.input}
                />
              </>
            )}

            {mode !== "forgot" && (
              <>
                <Text style={styles.label}>Password</Text>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="••••••••"
                  placeholderTextColor="#64748B"
                  secureTextEntry
                  style={styles.input}
                />
              </>
            )}

            {mode === "register" && (
              <>
                <Text style={styles.label}>Confirm Password</Text>
                <TextInput
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="••••••••"
                  placeholderTextColor="#64748B"
                  secureTextEntry
                  style={styles.input}
                />
              </>
            )}

            {mode === "login" && (
              <TouchableOpacity
                onPress={() => {
                  setMode("forgot");
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                style={{ alignSelf: "flex-end", marginBottom: 12 }}
              >
                <Text style={styles.linkText}>{t("auth.forgot")}</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              onPress={
                mode === "login"
                  ? handleSignIn
                  : mode === "register"
                    ? handleSignUp
                    : handleForgotPassword
              }
              disabled={loading || googleLoading}
              style={styles.submitBtn}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.submitText}>
                  {mode === "login"
                    ? t("auth.signIn")
                    : mode === "register"
                      ? t("auth.signUp")
                      : "Send Reset Link"}
                </Text>
              )}
            </TouchableOpacity>

            {mode === "forgot" && (
              <TouchableOpacity
                onPress={() => {
                  setMode("login");
                  setErrorMsg(null);
                }}
                style={{ alignItems: "center", marginTop: 12 }}
              >
                <Text style={styles.linkText}>Back to Sign In</Text>
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0F172A" },
  container: { padding: 20, gap: 16 },
  langRow: { gap: 8, paddingVertical: 4 },
  langPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: "#1E293B",
  },
  langPillActive: { backgroundColor: "#0F766E" },
  langText: { color: "#94A3B8", fontSize: 12, fontWeight: "600" },
  langTextActive: { color: "#FFFFFF" },
  brand: { alignItems: "center", gap: 6, marginTop: 8 },
  logoCircle: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: "#134E4A",
    alignItems: "center",
    justifyContent: "center",
  },
  brandTitle: { color: "#FFFFFF", fontSize: 24, fontWeight: "800" },
  brandSub: { color: "#94A3B8", fontSize: 13, textAlign: "center" },
  sosBanner: {
    backgroundColor: "#DC2626",
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  sosBannerText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  card: {
    backgroundColor: "#1E293B",
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: "#334155",
  },
  tabRow: {
    flexDirection: "row",
    backgroundColor: "#0F172A",
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  tabBtn: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: "center" },
  tabBtnActive: { backgroundColor: "#0F766E" },
  tabBtnText: { color: "#94A3B8", fontWeight: "700", fontSize: 13 },
  tabBtnTextActive: { color: "#FFFFFF" },
  errorBox: {
    backgroundColor: "#450A0A",
    borderColor: "#DC2626",
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  errorText: { color: "#FCA5A5", fontSize: 12 },
  infoBox: {
    backgroundColor: "#064E3B",
    borderColor: "#10B981",
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  infoText: { color: "#A7F3D0", fontSize: 12 },
  googleBtn: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  googleBtnText: { color: "#0F172A", fontWeight: "700", fontSize: 14 },
  orText: {
    color: "#64748B",
    textAlign: "center",
    fontSize: 11,
    fontWeight: "700",
    marginVertical: 12,
  },
  label: { color: "#CBD5E1", fontSize: 12, fontWeight: "600", marginBottom: 6 },
  input: {
    backgroundColor: "#0F172A",
    borderColor: "#334155",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: "#FFFFFF",
    fontSize: 14,
    marginBottom: 12,
  },
  linkText: { color: "#2DD4BF", fontSize: 12, fontWeight: "600" },
  submitBtn: {
    backgroundColor: "#0F766E",
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
    marginTop: 4,
  },
  submitText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
});
