import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Settings, Globe, Bell, Shield, LogOut, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { signOutUser } from "@/lib/auth-helper";
import { LANGUAGES, useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/settings")({
  component: SettingsScreen,
});

function SettingsScreen() {
  const navigate = useNavigate();
  const { lang, setLang, t } = useI18n();
  const [notifications, setNotifications] = useState(true);

  const handleLogout = async () => {
    try {
      await signOutUser();
      toast.success(t("settings.signedOut"));
      navigate({ to: "/login", replace: true });
    } catch {
      toast.error(t("settings.logoutFailed"));
    }
  };

  return (
    <div className="space-y-6 pb-10 max-w-4xl mx-auto">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold font-display flex items-center gap-2">
          <Settings className="w-6 h-6 text-primary" /> {t("settings.title")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {t("settings.subtitle")}
        </p>
      </div>

      {/* Language Preferences */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-4">
        <h2 className="text-base font-bold font-display flex items-center gap-2">
          <Globe className="w-4 h-4 text-primary" /> {t("settings.preferredLanguage")}
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => {
                setLang(l.code);
                toast.success(
                  t("settings.languageUpdated", { lang: `${l.native} (${l.label})` })
                );
              }}
              className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-between transition-all ${
                lang === l.code
                  ? "border-primary bg-primary/10 text-primary shadow-sm"
                  : "border-border bg-card text-foreground hover:bg-muted"
              }`}
            >
              <span>
                {l.native}
                {l.native !== l.label ? ` (${l.label})` : ""}
              </span>
              {lang === l.code && <CheckCircle2 className="w-4 h-4 text-primary" />}
            </button>
          ))}
        </div>
      </div>

      {/* Notifications & Preferences */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-4">
        <h2 className="text-base font-bold font-display flex items-center gap-2">
          <Bell className="w-4 h-4 text-primary" /> {t("settings.notificationsTitle")}
        </h2>

        <div className="flex items-center justify-between py-2 border-b border-border">
          <div>
            <h3 className="text-xs font-bold">{t("settings.emergencyAlertsTitle")}</h3>
            <p className="text-[11px] text-muted-foreground">
              {t("settings.emergencyAlertsDesc")}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setNotifications(!notifications)}
            className={`w-11 h-6 rounded-full p-1 transition-colors ${
              notifications ? "bg-primary" : "bg-muted"
            }`}
          >
            <div
              className={`w-4 h-4 rounded-full bg-white transition-transform ${
                notifications ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </button>
        </div>
      </div>

      {/* Session Logout */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-4">
        <h2 className="text-base font-bold font-display flex items-center gap-2 text-rose-500">
          <Shield className="w-4 h-4" /> {t("settings.sessionTitle")}
        </h2>
        <p className="text-xs text-muted-foreground">
          {t("settings.sessionDesc")}
        </p>
        <Button onClick={handleLogout} variant="destructive" className="w-full sm:w-auto rounded-xl px-6">
          <LogOut className="w-4 h-4 mr-2" /> {t("settings.signOutBtn")}
        </Button>
      </div>
    </div>
  );
}
