import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { Platform } from "react-native";
import { supabase } from "./supabase";

export type Lang = "en" | "ta" | "hi" | "te" | "kn" | "ml";

export const LANGUAGES: { code: Lang; label: string; native: string }[] = [
  { code: "en", label: "English", native: "English" },
  { code: "ta", label: "Tamil", native: "தமிழ்" },
  { code: "hi", label: "Hindi", native: "हिन्दी" },
  { code: "te", label: "Telugu", native: "తెలుగు" },
  { code: "kn", label: "Kannada", native: "ಕನ್ನಡ" },
  { code: "ml", label: "Malayalam", native: "മലയാളം" },
];

type Dict = Record<string, string>;

const translations: Record<Lang, Dict> = {
  en: {
    "tab.home": "Home",
    "tab.ai": "AI Help",
    "tab.laws": "Laws",
    "tab.emergency": "Emergency",
    "tab.profile": "Profile",
    "home.welcome": "Welcome, {name}",
    "home.subtitle": "Safety, Constitutional Rights & Legal Guidance",
    "home.askAi": "Ask AI Legal Assistant",
    "home.searchLaws": "Search Indian Laws",
    "home.emergencySos": "Emergency SOS (112)",
    "home.categories": "Legal Categories",
    "home.serverStatus": "Server Bridge",
    "ai.title": "Meyyurai AI Legal Assistant",
    "ai.placeholder": "Describe your legal situation...",
    "ai.send": "Ask AI",
    "ai.empty": "Ask any question about Indian laws, labour rights, consumer disputes, women safety, or cyber fraud.",
    "laws.title": "Constitution & Statutory Laws",
    "laws.searchPlaceholder": "Search e.g. 'salary', 'Article 21', 'consumer'...",
    "laws.searchBtn": "Search",
    "emergency.title": "Emergency Help & Helplines",
    "emergency.whatHappened": "What Happened?",
    "emergency.gpsLocate": "Use Phone GPS",
    "emergency.manualPlaceholder": "City or pincode (e.g. Chennai)...",
    "emergency.nearbyBtn": "Find Nearby",
    "emergency.callNow": "Call Now",
    "emergency.directions": "Map",
    "emergency.animalTitle": "Animal & Pet Emergencies (1962 / Rescue)",
    "emergency.shareSms": "Share Live Location via SMS",
    "profile.title": "Profile",
    "profile.language": "Preferred Language",
    "profile.edit": "Edit Profile",
    "profile.save": "Save Changes",
    "profile.logout": "Sign Out",
    "auth.signIn": "Sign In",
    "auth.signUp": "Create Account",
    "auth.google": "Continue with Google",
    "auth.forgot": "Forgot Password?",
  },
  ta: {
    "tab.home": "முகப்பு",
    "tab.ai": "AI உதவி",
    "tab.laws": "சட்டங்கள்",
    "tab.emergency": "அவசரம்",
    "tab.profile": "சுயவிவரம்",
    "home.welcome": "நல்வரவு, {name}",
    "home.subtitle": "பாதுகாப்பு, உரிமைகள் & சட்ட வழிகாட்டுதல்",
    "home.askAi": "AI சட்ட உதவியாளரிடம் கேளுங்கள்",
    "home.searchLaws": "இந்திய சட்டங்களைத் தேடுங்கள்",
    "home.emergencySos": "அவசர SOS (112)",
    "home.categories": "சட்டப் பிரிவுகள்",
    "home.serverStatus": "சேவையக இணைப்பு",
    "ai.title": "மெய்யுரை AI சட்ட உதவியாளர்",
    "ai.placeholder": "உங்கள் சட்ட நிலையை விவரிக்கவும்...",
    "ai.send": "கேள்",
    "ai.empty": "தொழிலாளர் உரிமைகள், நுகர்வோர் புகார்கள், பெண்கள் பாதுகாப்பு அல்லது இணைய மோசடி குறித்துக் கேளுங்கள்.",
    "laws.title": "அரசியலமைப்பு & இந்திய சட்டங்கள்",
    "laws.searchPlaceholder": "எ.கா. 'சம்பளம்', 'பிரிவு 21', 'நுகர்வோர்'...",
    "laws.searchBtn": "தேடு",
    "emergency.title": "அவசர உதவி & உதவி எண்கள்",
    "emergency.whatHappened": "என்ன நடந்தது?",
    "emergency.gpsLocate": "தொலைபேசி GPS பயன்படுத்து",
    "emergency.manualPlaceholder": "நகரம் அல்லது அஞ்சல் குறியீடு...",
    "emergency.nearbyBtn": "அருகில் தேடு",
    "emergency.callNow": "அழை",
    "emergency.directions": "வரைபடம்",
    "emergency.animalTitle": "விலங்கு & செல்லப்பிராணி அவசரம் (1962)",
    "emergency.shareSms": "நேரடி இடத்தை SMS மூலம் பகிரவும்",
    "profile.title": "சுயவிவரம்",
    "profile.language": "விரும்பிய மொழி",
    "profile.edit": "சுயவிவரம் திருத்து",
    "profile.save": "மாற்றங்களைச் சேமி",
    "profile.logout": "வெளியேறு",
    "auth.signIn": "உள்நுழைய",
    "auth.signUp": "கணக்கை உருவாக்கு",
    "auth.google": "Google உடன் தொடரவும்",
    "auth.forgot": "கடவுச்சொல் மறந்துவிட்டதா?",
  },
  hi: {
    "tab.home": "होम",
    "tab.ai": "AI सहायता",
    "tab.laws": "कानून",
    "tab.emergency": "आपातकाल",
    "tab.profile": "प्रोफ़ाइल",
    "home.welcome": "स्वागत है, {name}",
    "home.subtitle": "सुरक्षा, संवैधानिक अधिकार और कानूनी मार्गदर्शन",
    "home.askAi": "AI कानूनी सहायक से पूछें",
    "home.searchLaws": "भारतीय कानून खोजें",
    "home.emergencySos": "आपातकालीन SOS (112)",
    "home.categories": "कानूनी श्रेणियाँ",
    "home.serverStatus": "सर्वर स्थिति",
    "ai.title": "मेय्युराई AI कानूनी सहायक",
    "ai.placeholder": "अपनी कानूनी समस्या लिखें...",
    "ai.send": "पूछें",
    "ai.empty": "भारतीय कानूनों, श्रम अधिकारों, उपभोक्ता विवाद या साइबर धोखाधड़ी के बारे में पूछें।",
    "laws.title": "संविधान एवं भारतीय कानून",
    "laws.searchPlaceholder": "जैसे: 'वेतन', 'अनुच्छेद 21', 'उपभोक्ता'...",
    "laws.searchBtn": "खोजें",
    "emergency.title": "आपातकालीन सहायता और हेल्पलाइन",
    "emergency.whatHappened": "क्या हुआ?",
    "emergency.gpsLocate": "फ़ोन GPS उपयोग करें",
    "emergency.manualPlaceholder": "शहर या पिनकोड...",
    "emergency.nearbyBtn": "पास में खोजें",
    "emergency.callNow": "कॉल करें",
    "emergency.directions": "मानचित्र",
    "emergency.animalTitle": "पशु और पालतू आपातकाल (1962)",
    "emergency.shareSms": "SMS से लाइव लोकेशन भेजें",
    "profile.title": "प्रोफ़ाइल",
    "profile.language": "पसंदीदा भाषा",
    "profile.edit": "प्रोफ़ाइल संपादित करें",
    "profile.save": "परिवर्तन सहेजें",
    "profile.logout": "साइन आउट",
    "auth.signIn": "साइन इन",
    "auth.signUp": "खाता बनाएँ",
    "auth.google": "Google के साथ जारी रखें",
    "auth.forgot": "पासवर्ड भूल गए?",
  },
  te: {
    "tab.home": "హోమ్",
    "tab.ai": "AI సహాయం",
    "tab.laws": "చట్టాలు",
    "tab.emergency": "అత్యవసరం",
    "tab.profile": "ప్రొఫైల్",
    "home.welcome": "స్వాగతం, {name}",
    "home.subtitle": "భద్రత, హక్కులు & న్యాయ మార్గదర్శనం",
    "home.askAi": "AI న్యాయ సహాయకుడిని అడగండి",
    "home.searchLaws": "భారతీయ చట్టాలను శోధించండి",
    "home.emergencySos": "అత్యవసర SOS (112)",
    "home.categories": "చట్ట విభాగాలు",
    "home.serverStatus": "సర్వర్ స్థితి",
    "ai.title": "మెయ్యురై AI న్యాయ సహాయకుడు",
    "ai.placeholder": "మీ న్యాయ సమస్యను వివరించండి...",
    "ai.send": "అడగండి",
    "ai.empty": "భారతీయ చట్టాలు, కార్మిక హక్కులు, మహిళా భద్రత లేదా సైబర్ మోసం గురించి అడగండి.",
    "laws.title": "రాజ్యాంగం & భారతీయ చట్టాలు",
    "laws.searchPlaceholder": "ఉదా. 'జీతం', 'అధికరణ 21'...",
    "laws.searchBtn": "శోధించు",
    "emergency.title": "అత్యవసర సహాయం & హెల్ప్‌లైన్‌లు",
    "emergency.whatHappened": "ఏమి జరిగింది?",
    "emergency.gpsLocate": "ఫోన్ GPS ఉపయోగించండి",
    "emergency.manualPlaceholder": "నగరం లేదా పిన్‌కోడ్...",
    "emergency.nearbyBtn": "సమీపంలో",
    "emergency.callNow": "కాల్ చేయండి",
    "emergency.directions": "మ్యాప్",
    "emergency.animalTitle": "జంతు & పెంపుడు జంతువుల అత్యవసరం (1962)",
    "emergency.shareSms": "SMS ద్వారా లైవ్ లొకేషన్ పంపండి",
    "profile.title": "ప్రొఫైల్",
    "profile.language": "ప్రాధాన్య భాష",
    "profile.edit": "ప్రొఫైల్ సవరించండి",
    "profile.save": "సేవ్ చేయండి",
    "profile.logout": "సైన్ అవుట్",
    "auth.signIn": "సైన్ ఇన్",
    "auth.signUp": "ఖాతా సృష్టించండి",
    "auth.google": "Google తో కొనసాగండి",
    "auth.forgot": "పాస్‌వర్డ్ మర్చిపోయారా?",
  },
  kn: {
    "tab.home": "ಮುಖಪುಟ",
    "tab.ai": "AI ಸಹಾಯ",
    "tab.laws": "ಕಾನೂನುಗಳು",
    "tab.emergency": "ತುರ್ತು",
    "tab.profile": "ಪ್ರೊಫೈಲ್",
    "home.welcome": "ಸ್ವಾಗತ, {name}",
    "home.subtitle": "ಸುರಕ್ಷತೆ, ಹಕ್ಕುಗಳು & ಕಾನೂನು ಮಾರ್ಗದರ್ಶನ",
    "home.askAi": "AI ಕಾನೂನು ಸಹಾಯಕರನ್ನು ಕೇಳಿ",
    "home.searchLaws": "ಭಾರತೀಯ ಕಾನೂನು ಹುಡುಕಿ",
    "home.emergencySos": "ತುರ್ತು SOS (112)",
    "home.categories": "ಕಾನೂನು ವಿಭಾಗಗಳು",
    "home.serverStatus": "ಸರ್ವರ್ ಸ್ಥಿತಿ",
    "ai.title": "ಮೆಯ್ಯುರೈ AI ಕಾನೂನು ಸಹಾಯಕ",
    "ai.placeholder": "ನಿಮ್ಮ ಕಾನೂನು ಪರಿಸ್ಥಿತಿಯನ್ನು ವಿವರಿಸಿ...",
    "ai.send": "ಕೇಳಿ",
    "ai.empty": "ಭಾರತೀಯ ಕಾನೂನುಗಳು, ಕಾರ್ಮಿಕ ಹಕ್ಕುಗಳು, ಗ್ರಾಹಕ ವಿವಾದ ಅಥವಾ ಸೈಬರ್ ವಂಚನೆ ಬಗ್ಗೆ ಕೇಳಿ.",
    "laws.title": "ಸಂವಿಧಾನ & ಭಾರತೀಯ ಕಾನೂನುಗಳು",
    "laws.searchPlaceholder": "ಉದಾ. 'ವೇತನ', 'ವಿಧಿ 21'...",
    "laws.searchBtn": "ಹುಡುಕಿ",
    "emergency.title": "ತುರ್ತು ಸಹಾಯ & ಸಹಾಯವಾಣಿಗಳು",
    "emergency.whatHappened": "ಏನಾಯಿತು?",
    "emergency.gpsLocate": "ಫೋನ್ GPS ಬಳಸಿ",
    "emergency.manualPlaceholder": "ನಗರ ಅಥವಾ ಪಿನ್‌ಕೋಡ್...",
    "emergency.nearbyBtn": "ಹತ್ತಿರ ಹುಡುಕಿ",
    "emergency.callNow": "ಕರೆ ಮಾಡಿ",
    "emergency.directions": "ನಕ್ಷೆ",
    "emergency.animalTitle": "ಪ್ರಾಣಿ & ಸಾಕುಪ್ರಾಣಿ ತುರ್ತು (1962)",
    "emergency.shareSms": "SMS ಮೂಲಕ ಲೈವ್ ಸ್ಥಳ ಹಂಚಿ",
    "profile.title": "ಪ್ರೊಫೈಲ್",
    "profile.language": "ಆದ್ಯತೆಯ ಭಾಷೆ",
    "profile.edit": "ಪ್ರೊಫೈಲ್ ಸಂಪಾದಿಸಿ",
    "profile.save": "ಉಳಿಸಿ",
    "profile.logout": "ಸೈನ್ ಔಟ್",
    "auth.signIn": "ಸೈನ್ ಇನ್",
    "auth.signUp": "ಖಾತೆ ರಚಿಸಿ",
    "auth.google": "Google ನೊಂದಿಗೆ ಮುಂದುವರಿಸಿ",
    "auth.forgot": "ಪಾಸ್‌వర్ಡ್ ಮರೆತಿರಾ?",
  },
  ml: {
    "tab.home": "ഹോം",
    "tab.ai": "AI സഹായം",
    "tab.laws": "നിയമങ്ങൾ",
    "tab.emergency": "അടിയന്തരം",
    "tab.profile": "പ്രൊഫൈൽ",
    "home.welcome": "സ്വാഗതം, {name}",
    "home.subtitle": "സുരക്ഷ, അവകാശങ്ങൾ & നിയമ മാർഗ്ഗനിർദ്ദേശം",
    "home.askAi": "AI നിയമ സഹായിയോട് ചോദിക്കുക",
    "home.searchLaws": "ഇന്ത്യൻ നിയമങ്ങൾ തിരയുക",
    "home.emergencySos": "അടിയന്തര SOS (112)",
    "home.categories": "നിയമ വിഭാഗങ്ങൾ",
    "home.serverStatus": "സെർവർ നില",
    "ai.title": "മെയ്യുരൈ AI നിയമ സഹായി",
    "ai.placeholder": "നിങ്ങളുടെ നിയമ പ്രശ്നം വിവരിക്കുക...",
    "ai.send": "ചോദിക്കുക",
    "ai.empty": "ഇന്ത്യൻ നിയമങ്ങൾ, തൊഴിൽ അവകാശങ്ങൾ, ഉപഭോക്തൃ തർക്കങ്ങൾ എന്നിവയെക്കുറിച്ച് ചോദിക്കുക.",
    "laws.title": "ഭരണഘടനയും ഇന്ത്യൻ നിയമങ്ങളും",
    "laws.searchPlaceholder": "ഉദാ. 'ശമ്പളം', 'വകുപ്പ് 21'...",
    "laws.searchBtn": "തിരയുക",
    "emergency.title": "അടിയന്തര സഹായവും ഹെൽപ്പ്‌ലൈനുകളും",
    "emergency.whatHappened": "എന്താണ് സംഭവിച്ചത്?",
    "emergency.gpsLocate": "ഫോൺ GPS ഉപയോഗിക്കുക",
    "emergency.manualPlaceholder": "നഗരം അല്ലെങ്കിൽ പിൻകോഡ്...",
    "emergency.nearbyBtn": "അടുത്ത് തിരയുക",
    "emergency.callNow": "വിളിക്കുക",
    "emergency.directions": "മാപ്പ്",
    "emergency.animalTitle": "മൃഗ & വളർത്തുമൃഗ അടിയന്തരം (1962)",
    "emergency.shareSms": "SMS വഴി തത്സമയ സ്ഥലം പങ്കിടുക",
    "profile.title": "പ്രൊഫൈൽ",
    "profile.language": "ഇഷ്ടഭാഷ",
    "profile.edit": "പ്രൊഫൈൽ എഡിറ്റ് ചെയ്യുക",
    "profile.save": "സംരക്ഷിക്കുക",
    "profile.logout": "സൈൻ ഔട്ട്",
    "auth.signIn": "സൈൻ ഇൻ",
    "auth.signUp": "അക്കൗണ്ട് സൃഷ്ടിക്കുക",
    "auth.google": "Google-മായി തുടരുക",
    "auth.forgot": "പാസ്‌വേഡ് മറന്നോ?",
  },
};

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
};

const I18nCtx = createContext<Ctx | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    const loadStored = async () => {
      try {
        const stored =
          Platform.OS === "web"
            ? localStorage.getItem("meyyurai.lang")
            : await AsyncStorage.getItem("meyyurai.lang");
        if (stored && stored in translations) {
          setLangState(stored as Lang);
        }
      } catch {
        // Ignore storage read failure
      }
    };
    void loadStored();
  }, []);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    if (Platform.OS === "web") {
      try {
        localStorage.setItem("meyyurai.lang", next);
      } catch {
        // ignore
      }
    } else {
      void AsyncStorage.setItem("meyyurai.lang", next);
    }

    void (async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (session?.user?.id) {
          await supabase
            .from("profiles")
            .update({ preferred_language: next, language: next })
            .eq("id", session.user.id);
        }
      } catch {
        // Non-blocking sync
      }
    })();
  }, []);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => {
      let text = translations[lang]?.[key] ?? translations.en[key] ?? key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          text = text.replaceAll(`{${k}}`, String(v));
        }
      }
      return text;
    },
    [lang]
  );

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);

  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nCtx);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
