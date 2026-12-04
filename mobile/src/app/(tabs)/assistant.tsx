import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { getApiBaseUrl, getAuthHeaders } from "@/lib/api";
import { useI18n } from "@/lib/i18n";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  laws?: Array<{ title?: string; section?: string; explanation?: string }>;
  steps?: string[];
  followUps?: string[];
}

export default function MobileAiScreen() {
  const { t, lang } = useI18n();
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);

  const askAi = async (customText?: string) => {
    const q = (customText ?? question).trim();
    if (!q || loading) return;

    const userMsg: ChatMessage = {
      id: `${Date.now()}_u`,
      role: "user",
      text: q,
    };
    setMessages((prev) => [...prev, userMsg]);
    if (!customText) setQuestion("");
    setLoading(true);

    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`${getApiBaseUrl()}/api/ai/chat`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          question: q,
          language: lang,
          conversation_id: conversationId,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `${Date.now()}_err`,
            role: "assistant",
            text: data.error || `Server error (${res.status}). Ensure Meyyurai server is running at ${getApiBaseUrl()}.`,
          },
        ]);
        return;
      }

      if (data.conversation_id) {
        setConversationId(data.conversation_id);
      }

      const ans = data.answer || {};
      const bodyText =
        ans.summary ||
        ans.explanation ||
        ans.direct_answer ||
        (ans.needs_clarification
          ? "Please clarify a quick detail so I can match exact Indian laws:"
          : JSON.stringify(ans));

      const rawLaws = Array.isArray(ans.relevant_laws)
        ? ans.relevant_laws
        : Array.isArray(ans.citations)
          ? ans.citations
          : [];
      const rawSteps = Array.isArray(ans.action_steps)
        ? ans.action_steps
        : Array.isArray(ans.recommended_steps)
          ? ans.recommended_steps
          : [];
      const rawFollowUps = Array.isArray(ans.follow_up_questions)
        ? ans.follow_up_questions
        : [];

      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}_a`,
          role: "assistant",
          text: String(bodyText),
          laws: rawLaws.map((l: any) =>
            typeof l === "string"
              ? { title: l }
              : {
                  title: l.act_name || l.title || l.law,
                  section: l.section,
                  explanation: l.relevance || l.summary,
                }
          ),
          steps: rawSteps.map((s: any) =>
            typeof s === "string" ? s : s.step || s.action || JSON.stringify(s)
          ),
          followUps: rawFollowUps,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}_net`,
          role: "assistant",
          text: `Could not reach ${getApiBaseUrl()}. Make sure your PC frontend server is running and phone is on the same Wi-Fi.`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.page}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={90}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.chatContent}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.headerTitle}>{t("ai.title")}</Text>

        {messages.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="scale-outline" size={40} color="#0F766E" />
            <Text style={styles.emptyText}>{t("ai.empty")}</Text>
          </View>
        ) : (
          messages.map((m) => (
            <View
              key={m.id}
              style={[
                styles.bubble,
                m.role === "user" ? styles.userBubble : styles.aiBubble,
              ]}
            >
              <Text
                style={m.role === "user" ? styles.userText : styles.aiText}
              >
                {m.text}
              </Text>

              {m.laws && m.laws.length > 0 && (
                <View style={styles.subSection}>
                  <Text style={styles.subHeading}>Relevant Laws</Text>
                  {m.laws.map((l, idx) => (
                    <Text key={idx} style={styles.lawItem}>
                      • {l.title} {l.section ? `(${l.section})` : ""}
                      {l.explanation ? ` — ${l.explanation}` : ""}
                    </Text>
                  ))}
                </View>
              )}

              {m.steps && m.steps.length > 0 && (
                <View style={styles.subSection}>
                  <Text style={styles.subHeading}>Next Steps</Text>
                  {m.steps.map((s, idx) => (
                    <Text key={idx} style={styles.lawItem}>
                      {idx + 1}. {s}
                    </Text>
                  ))}
                </View>
              )}

              {m.followUps && m.followUps.length > 0 && (
                <View style={styles.followUpWrap}>
                  {m.followUps.map((fq, idx) => (
                    <TouchableOpacity
                      key={idx}
                      onPress={() => askAi(fq)}
                      style={styles.followUpBtn}
                    >
                      <Text style={styles.followUpText}>{fq}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          ))
        )}

        {loading && (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color="#0F766E" />
            <Text style={styles.loadingText}>Analyzing Indian legal sources...</Text>
          </View>
        )}
      </ScrollView>

      <View style={styles.inputBar}>
        <TextInput
          value={question}
          onChangeText={setQuestion}
          placeholder={t("ai.placeholder")}
          placeholderTextColor="#94A3B8"
          multiline
          style={styles.input}
        />
        <TouchableOpacity
          onPress={() => askAi()}
          disabled={loading || !question.trim()}
          style={[
            styles.sendBtn,
            (!question.trim() || loading) && { opacity: 0.5 },
          ]}
        >
          <Ionicons name="send" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#F8FAFC" },
  chatContent: { padding: 16, gap: 12, paddingBottom: 24 },
  headerTitle: { fontSize: 16, fontWeight: "800", color: "#0F172A" },
  emptyBox: {
    marginTop: 40,
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 24,
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  emptyText: {
    textAlign: "center",
    fontSize: 13,
    color: "#475569",
    lineHeight: 20,
  },
  bubble: { borderRadius: 16, padding: 14, maxWidth: "92%" },
  userBubble: { alignSelf: "flex-end", backgroundColor: "#0F766E" },
  aiBubble: {
    alignSelf: "flex-start",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  userText: { color: "#FFFFFF", fontSize: 14, lineHeight: 20 },
  aiText: { color: "#0F172A", fontSize: 14, lineHeight: 21 },
  subSection: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    gap: 4,
  },
  subHeading: { fontSize: 12, fontWeight: "800", color: "#0F766E" },
  lawItem: { fontSize: 12, color: "#334155", lineHeight: 18 },
  followUpWrap: { marginTop: 10, gap: 6 },
  followUpBtn: {
    backgroundColor: "#F0FDFA",
    borderColor: "#99F6E4",
    borderWidth: 1,
    borderRadius: 10,
    padding: 9,
  },
  followUpText: { fontSize: 12, color: "#0F766E", fontWeight: "600" },
  loadingRow: { flexDirection: "row", alignItems: "center", gap: 8, padding: 8 },
  loadingText: { fontSize: 12, color: "#64748B" },
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    padding: 12,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
  },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 100,
    backgroundColor: "#F1F5F9",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: "#0F172A",
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#0F766E",
    alignItems: "center",
    justifyContent: "center",
  },
});
