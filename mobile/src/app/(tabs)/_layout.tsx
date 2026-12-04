import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { useI18n } from "@/lib/i18n";

const TABS_SCREEN_OPTIONS = {
  headerStyle: { backgroundColor: "#0F766E" },
  headerTintColor: "#FFFFFF",
  headerTitleStyle: { fontWeight: "700" as const },
  tabBarActiveTintColor: "#0F766E",
  tabBarInactiveTintColor: "#64748B",
};

export default function TabsLayout() {
  const { t } = useI18n();

  return (
    <Tabs screenOptions={TABS_SCREEN_OPTIONS}>
      <Tabs.Screen
        name="index"
        options={{
          title: t("tab.home"),
          headerTitle: "Meyyurai",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home-outline" size={size} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="assistant"
        options={{
          title: t("tab.ai"),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="sparkles-outline" size={size} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="laws"
        options={{
          title: t("tab.laws"),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="book-outline" size={size} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="emergency"
        options={{
          title: t("tab.emergency"),
          tabBarIcon: ({ size }) => (
            <Ionicons name="warning-outline" size={size} color="#DC2626" />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t("tab.profile"),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person-outline" size={size} color={String(color)} />
          ),
        }}
      />
    </Tabs>
  );
}
