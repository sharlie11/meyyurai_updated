import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { getApiBaseUrl } from "@/lib/api";
import { useI18n } from "@/lib/i18n";

const CATEGORIES = [
  { slug: "all", label: "All" },
  { slug: "civil", label: "Civil" },
  { slug: "criminal", label: "Criminal" },
  { slug: "women", label: "Women & Child" },
  { slug: "consumer", label: "Consumer" },
  { slug: "employee", label: "Labour" },
  { slug: "cyber", label: "Cyber" },
  { slug: "domestic", label: "Domestic Violence" },
  { slug: "property", label: "Property" },
  { slug: "traffic", label: "Traffic" },
];

interface LawItem {
  id: string;
  title: string;
  section?: string;
  actName?: string;
  description: string;
  category?: string;
  officialUrl?: string;
}

const FALLBACK_ESSENTIAL_LAWS: LawItem[] = [
  {
    id: "art-21",
    title: "Article 21 — Protection of Life and Personal Liberty",
    actName: "Constitution of India",
    section: "Article 21",
    description:
      "No person shall be deprived of his life or personal liberty except according to procedure established by law.",
    officialUrl: "https://legislative.gov.in/constitution-of-india/",
  },
  {
    id: "art-14",
    title: "Article 14 — Equality Before Law",
    actName: "Constitution of India",
    section: "Article 14",
    description:
      "The State shall not deny to any person equality before the law or the equal protection of the laws within India.",
    officialUrl: "https://legislative.gov.in/constitution-of-india/",
  },
  {
    id: "art-39a",
    title: "Article 39A — Equal Justice & Free Legal Aid",
    actName: "Constitution of India",
    section: "Article 39A",
    description:
      "Ensures opportunities for securing justice are not denied to any citizen by reason of economic or other disabilities.",
    officialUrl: "https://nalsa.gov.in/",
  },
];

export default function MobileLawsScreen() {
  const { t } = useI18n();
  const params = useLocalSearchParams<{ category?: string }>();
  const [selectedCategory, setSelectedCategory] = useState(
    params.category || "civil"
  );
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<LawItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (params.category) {
      setSelectedCategory(params.category);
    }
  }, [params.category]);

  useEffect(() => {
    if (query.trim()) return;
    if (!selectedCategory || selectedCategory === "all") {
      setItems(FALLBACK_ESSENTIAL_LAWS);
      return;
    }

    let mounted = true;
    setLoading(true);
    fetch(
      `${getApiBaseUrl()}/api/laws/category/${encodeURIComponent(selectedCategory)}/sections`
    )
      .then((r) => r.json())
      .then(async (data) => {
        if (!mounted) return;
        const firstKey = data.sections?.[0]?.key;
        if (!firstKey) {
          setItems(FALLBACK_ESSENTIAL_LAWS);
          return;
        }
        const detailRes = await fetch(
          `${getApiBaseUrl()}/api/laws/category/${encodeURIComponent(
            selectedCategory
          )}/section/${encodeURIComponent(firstKey)}`
        );
        const detailJson = await detailRes.json();
        if (mounted && Array.isArray(detailJson.laws)) {
          setItems(
            detailJson.laws.map((l: any, i: number) => ({
              id: l.id || `${i}`,
              title: l.title,
              section: l.section,
              actName: l.actName || l.act_name,
              description: l.description,
              category: l.category,
              officialUrl: l.officialUrl || l.official_url,
            }))
          );
        }
      })
      .catch(() => {
        if (mounted) setItems(FALLBACK_ESSENTIAL_LAWS);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [selectedCategory, query]);

  const handleSearch = async () => {
    const q = query.trim();
    if (!q) return;
    setLoading(true);
    try {
      const res = await fetch(
        `${getApiBaseUrl()}/api/search?q=${encodeURIComponent(q)}${
          selectedCategory !== "all"
            ? `&category=${encodeURIComponent(selectedCategory)}`
            : ""
        }`
      );
      const data = await res.json();
      const list = Array.isArray(data.results) ? data.results : [];
      setItems(
        list.map((r: any, idx: number) => ({
          id: r.id || `${idx}`,
          title: r.title,
          section: r.section,
          actName: r.act_name || r.actName,
          description: r.description,
          category: r.category,
          officialUrl: r.source_url || r.officialUrl,
        }))
      );
    } catch {
      setItems(
        FALLBACK_ESSENTIAL_LAWS.filter((f) =>
          f.title.toLowerCase().includes(q.toLowerCase())
        )
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>{t("laws.title")}</Text>

      <View style={styles.searchBar}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t("laws.searchPlaceholder")}
          placeholderTextColor="#94A3B8"
          returnKeyType="search"
          onSubmitEditing={handleSearch}
          style={styles.searchInput}
        />
        <TouchableOpacity onPress={handleSearch} style={styles.searchBtn}>
          <Text style={styles.searchBtnText}>{t("laws.searchBtn")}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.pills}
      >
        {CATEGORIES.map((c) => (
          <TouchableOpacity
            key={c.slug}
            onPress={() => {
              setQuery("");
              setSelectedCategory(c.slug);
            }}
            style={[
              styles.pill,
              selectedCategory === c.slug && styles.pillActive,
            ]}
          >
            <Text
              style={[
                styles.pillText,
                selectedCategory === c.slug && styles.pillTextActive,
              ]}
            >
              {c.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <ActivityIndicator
          size="large"
          color="#0F766E"
          style={{ marginTop: 28 }}
        />
      ) : items.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>
            No laws matched. Try another keyword or pick a category pill.
          </Text>
        </View>
      ) : (
        items.map((item) => (
          <View key={item.id} style={styles.lawCard}>
            <Text style={styles.lawTitle}>{item.title}</Text>
            {(item.actName || item.section) && (
              <Text style={styles.lawMeta}>
                {[item.actName, item.section].filter(Boolean).join(" • ")}
              </Text>
            )}
            <Text style={styles.lawDesc}>{item.description}</Text>
            {item.officialUrl && (
              <TouchableOpacity
                onPress={() => Linking.openURL(item.officialUrl!)}
                style={styles.linkRow}
              >
                <Ionicons name="open-outline" size={14} color="#0F766E" />
                <Text style={styles.linkText}>Official Government Source</Text>
              </TouchableOpacity>
            )}
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#F8FAFC" },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  title: { fontSize: 18, fontWeight: "800", color: "#0F172A" },
  searchBar: { flexDirection: "row", gap: 8 },
  searchInput: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderColor: "#CBD5E1",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: "#0F172A",
  },
  searchBtn: {
    backgroundColor: "#0F766E",
    borderRadius: 12,
    paddingHorizontal: 14,
    justifyContent: "center",
  },
  searchBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 13 },
  pills: { gap: 8, paddingVertical: 4 },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#CBD5E1",
  },
  pillActive: { backgroundColor: "#0F766E", borderColor: "#0F766E" },
  pillText: { fontSize: 12, fontWeight: "600", color: "#475569" },
  pillTextActive: { color: "#FFFFFF" },
  emptyBox: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 20,
    alignItems: "center",
  },
  emptyText: { color: "#64748B", fontSize: 13, textAlign: "center" },
  lawCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 14,
    gap: 6,
  },
  lawTitle: { fontSize: 15, fontWeight: "800", color: "#0F172A" },
  lawMeta: { fontSize: 12, fontWeight: "700", color: "#0F766E" },
  lawDesc: { fontSize: 13, color: "#334155", lineHeight: 19 },
  linkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 4,
  },
  linkText: { fontSize: 12, color: "#0F766E", fontWeight: "700" },
});
