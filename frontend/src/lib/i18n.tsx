import React, { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { LANGUAGES, translations, type Lang } from "./i18n-locales";

export { LANGUAGES, type Lang };

const NAME_TO_CODE: Record<string, Lang> = {
  en: "en",
  english: "en",
  ta: "ta",
  tamil: "ta",
  hi: "hi",
  hindi: "hi",
  te: "te",
  telugu: "te",
  kn: "kn",
  kannada: "kn",
  ml: "ml",
  malayalam: "ml",
};

export function normalizeLang(value?: string | null): Lang | null {
  if (!value) return null;
  const key = value.trim().toLowerCase();
  if (key in NAME_TO_CODE) return NAME_TO_CODE[key];
  const short = key.slice(0, 2);
  if (short in NAME_TO_CODE) return NAME_TO_CODE[short];
  return null;
}

function detectLang(): Lang {
  if (typeof navigator === "undefined") return "en";
  const stored =
    typeof localStorage !== "undefined" ? localStorage.getItem("meyyurai.lang") : null;
  const parsedStored = normalizeLang(stored);
  if (parsedStored) return parsedStored;
  const nav = normalizeLang(navigator.language);
  return nav || "en";
}

type TemplateVars = Record<string, string | number>;

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string, vars?: TemplateVars) => string;
};

const I18nContext = createContext<Ctx | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    const initial = detectLang();
    setLangState(initial);
    if (typeof document !== "undefined") {
      document.documentElement.lang = initial;
    }

    const syncFromRemoteProfile = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session?.user?.id) return;

        const storedLocal =
          typeof localStorage !== "undefined" ? localStorage.getItem("meyyurai.lang") : null;
        if (storedLocal && normalizeLang(storedLocal)) {
          return;
        }

        const metaLang = normalizeLang(
          session.user.user_metadata?.preferred_language as string | undefined
        );
        if (metaLang) {
          setLangState(metaLang);
          if (typeof localStorage !== "undefined") localStorage.setItem("meyyurai.lang", metaLang);
          if (typeof document !== "undefined") document.documentElement.lang = metaLang;
          return;
        }

        const { data: profile } = await supabase
          .from("profiles")
          .select("preferred_language, language")
          .eq("id", session.user.id)
          .maybeSingle();

        const remoteLang =
          normalizeLang(profile?.language) || normalizeLang(profile?.preferred_language);
        if (remoteLang) {
          setLangState(remoteLang);
          if (typeof localStorage !== "undefined") localStorage.setItem("meyyurai.lang", remoteLang);
          if (typeof document !== "undefined") document.documentElement.lang = remoteLang;
        }
      } catch {
        // Non-blocking remote sync
      }
    };

    void syncFromRemoteProfile();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN") {
        void syncFromRemoteProfile();
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const persistLangRemotely = async (next: Lang) => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.user?.id) return;

      await supabase
        .from("profiles")
        .update({
          preferred_language: next,
          language: next,
          updated_at: new Date().toISOString(),
        })
        .eq("id", session.user.id);

      await supabase.auth.updateUser({
        data: { preferred_language: next },
      });
    } catch {
      // Offline-tolerant
    }
  };

  const setLang = (l: Lang) => {
    setLangState(l);
    if (typeof localStorage !== "undefined") {
      localStorage.setItem("meyyurai.lang", l);
    }
    if (typeof document !== "undefined") {
      document.documentElement.lang = l;
    }
    void persistLangRemotely(l);
  };

  const t = (key: string, vars?: TemplateVars): string => {
    let raw = translations[lang]?.[key] ?? translations.en[key] ?? key;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        raw = raw.replaceAll(`{${k}}`, String(v));
      }
    }
    return raw;
  };

  return <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
