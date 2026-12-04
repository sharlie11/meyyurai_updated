import type { Session } from "@supabase/supabase-js";
import { type Href, Stack, usePathname, useRouter } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { I18nProvider } from "@/lib/i18n";
import { supabase, syncMobileUserProfile } from "@/lib/supabase";

SplashScreen.preventAutoHideAsync().catch(() => {});

export const unstable_settings = {
  anchor: "(tabs)",
};

const STACK_SCREEN_OPTIONS = {
  headerShown: false,
};

function RootNavigator() {
  const router = useRouter();
  const pathname = usePathname();
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setSession(data.session ?? null);
        setReady(true);
        SplashScreen.hideAsync().catch(() => {});
      })
      .catch(() => {
        if (!active) return;
        setReady(true);
        SplashScreen.hideAsync().catch(() => {});
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession?.user) {
        void syncMobileUserProfile(nextSession.user);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const isPublicRoute = pathname === "/login" || pathname === "/emergency";
    if (!session && !isPublicRoute) {
      router.replace("/login");
    } else if (session && pathname === "/login") {
      router.replace("/" as Href);
    }
  }, [ready, session, pathname, router]);

  return (
    <View style={styles.root}>
      <Stack screenOptions={STACK_SCREEN_OPTIONS}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="login" />
      </Stack>
      {!ready && (
        <View style={[StyleSheet.absoluteFill, styles.loadingOverlay]}>
          <ActivityIndicator size="large" color="#14B8A6" />
        </View>
      )}
    </View>
  );
}

export default function RootLayout() {
  return (
    <I18nProvider>
      <RootNavigator />
    </I18nProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  loadingOverlay: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0F172A",
  },
});
