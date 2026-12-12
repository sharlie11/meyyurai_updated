import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  checkSupabaseAuthReachability,
  getLocalhostUrlIfLinkLocal,
  supabase,
} from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import {
  ShieldCheck,
  Lock,
  Mail,
  User,
  Smartphone,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  RefreshCw,
  Sparkles,
  Scale,
  FileCheck2,
  PhoneCall,
  Check,
} from "lucide-react";
import {
  getCurrentUser,
  setActiveUser,
  evaluatePasswordStrength,
  syncUserProfile,
  normalizeAuthUser,
} from "@/lib/auth-helper";
import { useI18n, LANGUAGES, type Lang } from "@/lib/i18n";

interface ProductAuthScreenProps {
  initialMode: "login" | "register";
  redirectTarget?: string;
  initialEmail?: string;
  oauthError?: string;
}

function sanitizeRedirect(target?: string): string {
  if (!target || !target.startsWith("/") || target.startsWith("//")) {
    return "/dashboard";
  }
  return target;
}

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  );
}

function isValidEmailAddress(value: string): boolean {
  const email = value.trim();
  if (!email || /\s/.test(email) || email.includes("..")) return false;
  const parts = email.split("@");
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (!local || local.startsWith(".") || local.endsWith(".")) return false;
  if (!/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local)) return false;
  const domainParts = domain.split(".");
  if (domainParts.length < 2) return false;
  return domainParts.every((label) =>
    /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/.test(label)
  );
}

export function ProductAuthScreen({
  initialMode,
  redirectTarget = "/dashboard",
  initialEmail = "",
  oauthError,
}: ProductAuthScreenProps) {
  const navigate = useNavigate();
  const { lang, setLang, t } = useI18n();
  const safeRedirect = sanitizeRedirect(redirectTarget);
  const [mode, setMode] = useState<"login" | "register">(initialMode);

  // Form Fields
  const [name, setName] = useState("");
  const [loginEmail, setLoginEmail] = useState(initialEmail);
  const [email, setEmail] = useState(initialEmail);
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);

  // Status & Error States
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [authFailureNotice, setAuthFailureNotice] = useState<string | null>(null);
  const [accountExistsNotice, setAccountExistsNotice] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [verificationPendingEmail, setVerificationPendingEmail] = useState<string | null>(null);
  const [oauthAlert, setOauthAlert] = useState<string | null>(oauthError || null);

  const strength = evaluatePasswordStrength(password);
  const passwordsMatch = password.length > 0 && password === confirmPassword;

  // Redirect authenticated users straight to dashboard; also inspect URL OAuth error fragments
  useEffect(() => {
    const safeHostUrl = getLocalhostUrlIfLinkLocal();
    if (safeHostUrl) {
      window.location.replace(safeHostUrl);
      return;
    }

    const hashParams = new URLSearchParams(
      window.location.hash.startsWith("#")
        ? window.location.hash.slice(1)
        : window.location.hash
    );
    const queryParams = new URLSearchParams(window.location.search);
    const errParam =
      oauthError ||
      queryParams.get("oauth_error") ||
      queryParams.get("error_description") ||
      queryParams.get("error") ||
      hashParams.get("error_description") ||
      hashParams.get("error");
    if (errParam) {
      const friendly =
        errParam === "access_denied"
          ? "Google sign-in was cancelled. You can retry anytime."
          : errParam;
      setOauthAlert(friendly);
    }

    getCurrentUser().then((user) => {
      if (user) {
        navigate({ to: safeRedirect as any, replace: true });
      }
    });
  }, [navigate, oauthError, safeRedirect]);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  const handleResendVerification = async (targetEmail: string) => {
    const clean = targetEmail.trim().toLowerCase();
    if (!clean) return;
    setResending(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: clean,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeRedirect)}`,
        },
      });
      if (error) {
        toast.error(error.message || "Could not resend verification email.");
        return;
      }
      toast.success(`Verification email sent again to ${clean}.`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to resend verification email."
      );
    } finally {
      setResending(false);
    }
  };

  // -------------------------------------------------------------
  // SIGN IN HANDLER (Supabase Auth)
  // -------------------------------------------------------------
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthFailureNotice(null);
    setUnverifiedEmail(null);
    setOauthAlert(null);

    const cleanLoginEmail = loginEmail.trim().toLowerCase();
    const cleanPassword = password;

    if (!cleanLoginEmail || !isValidEmailAddress(cleanLoginEmail)) {
      toast.error("Please enter your registered email address.");
      return;
    }
    if (!cleanPassword) {
      toast.error("Please enter your password.");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanLoginEmail,
        password: cleanPassword,
      });

      if (error) {
        const msg = error.message || "";
        if (
          error.code === "email_not_confirmed" ||
          /email not confirmed/i.test(msg)
        ) {
          setUnverifiedEmail(cleanLoginEmail);
          toast.error(
            "Please verify your email address before signing in. Check your inbox or resend verification."
          );
          return;
        }
        if (
          error.code === "invalid_credentials" ||
          /invalid login credentials/i.test(msg)
        ) {
          setAuthFailureNotice(
            "Incorrect email/password or unregistered account. Check your credentials, reset your password, or create a new account."
          );
          toast.error("Incorrect password or unregistered email address.");
          return;
        }
        toast.error(msg || "Sign in failed. Please try again.");
        setAuthFailureNotice(msg);
        return;
      }

      if (!data.session || !data.user) {
        toast.error("Sign in could not establish a session. Please try again.");
        return;
      }

      const normalized = normalizeAuthUser(data.user);
      setActiveUser(normalized);
      await syncUserProfile(normalized);

      toast.success(
        `Welcome back, ${normalized.user_metadata?.full_name || cleanLoginEmail}!`
      );
      navigate({ to: safeRedirect as any, replace: true });
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Authentication error occurred. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // -------------------------------------------------------------
  // SIGN UP HANDLER (Supabase Auth + user_profiles Sync)
  // -------------------------------------------------------------
  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccountExistsNotice(false);
    setOauthAlert(null);

    const trimmedName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const digitsOnly = phone.replace(/[^0-9]/g, "");
    const cleanPassword = password;

    if (trimmedName.length < 2) {
      toast.error("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!cleanEmail || !isValidEmailAddress(cleanEmail)) {
      toast.error("Please enter a valid email address.");
      return;
    }
    if (phone.trim() && (digitsOnly.length < 10 || digitsOnly.length > 15)) {
      toast.error("Phone number must be 10 to 15 digits (or leave it blank).");
      return;
    }
    if (cleanPassword.length < 8) {
      toast.error("Password must be at least 8 characters long.");
      return;
    }
    if (cleanPassword !== confirmPassword) {
      toast.error("Passwords do not match. Please verify your password confirmation.");
      return;
    }
    if (!acceptTerms) {
      toast.error("Please accept the Terms of Service and Privacy Policy to proceed.");
      return;
    }

    const formattedPhone = digitsOnly
      ? digitsOnly.length === 10
        ? `+91${digitsOnly}`
        : `+${digitsOnly}`
      : null;

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password: cleanPassword,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeRedirect)}`,
          data: {
            full_name: trimmedName,
            phone_number: formattedPhone,
            phone: formattedPhone,
            auth_provider: "email",
          },
        },
      });

      if (error) {
        const msg = error.message || "";
        if (/already registered|already exists|user already/i.test(msg)) {
          setAccountExistsNotice(true);
          toast.error("An account is already registered with this email address.");
          return;
        }
        toast.error(msg || "Failed to create account. Please try again.");
        return;
      }

      // When email enumeration protection is enabled in Supabase, duplicate signup returns identities: []
      if (
        data?.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        setAccountExistsNotice(true);
        toast.error("An account is already registered with this email address.");
        return;
      }

      if (!data.session && data.user) {
        // Email verification required by Supabase configuration
        setVerificationPendingEmail(cleanEmail);
        toast.success(
          `Verification link sent to ${cleanEmail}. Verify your email to continue.`
        );
        return;
      }

      if (data.session && data.user) {
        const normalized = normalizeAuthUser(data.user);
        setActiveUser(normalized);
        await syncUserProfile(normalized);

        toast.success(`Account created! Welcome to Meyyurai, ${trimmedName}.`);
        navigate({ to: safeRedirect as any, replace: true });
      }
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Failed to create account. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // -------------------------------------------------------------
  // GOOGLE OAUTH HANDLER (Only Social Provider)
  // -------------------------------------------------------------
  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    setOauthAlert(null);
    try {
      const reachability = await checkSupabaseAuthReachability();
      if (!reachability.ok) {
        const msg =
          reachability.reason ||
          "Google authentication is blocked or unreachable from this network. Please use Email & Password.";
        setOauthAlert(msg);
        toast.error(msg);
        setGoogleLoading(false);
        return;
      }

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          skipBrowserRedirect: true,
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeRedirect)}`,
          queryParams: {
            prompt: "select_account",
            access_type: "offline",
          },
        },
      });
      if (error) {
        setGoogleLoading(false);
        setOauthAlert(error.message || "Could not start Google authentication.");
        toast.error(error.message || "Could not authenticate with Google.");
        return;
      }
      if (!data?.url) {
        setGoogleLoading(false);
        const msg = "Could not generate Google sign-in redirect URL. Please use Email & Password.";
        setOauthAlert(msg);
        toast.error(msg);
        return;
      }
      window.location.assign(data.url);
    } catch (err) {
      setGoogleLoading(false);
      const msg =
        err instanceof Error
          ? err.message
          : "Google authentication failed. Please use email and password.";
      setOauthAlert(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-950 to-teal-950 text-slate-100 p-4 sm:p-6 lg:p-10 font-sans selection:bg-teal-500 selection:text-white">
      <div className="w-full max-w-5xl rounded-3xl bg-slate-900/80 backdrop-blur-xl border border-slate-800/80 shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[660px]">
        {/* LEFT COLUMN: BRAND AUTHORITY & TRUST */}
        <div className="lg:col-span-5 bg-gradient-to-b from-teal-950/60 via-slate-900/90 to-slate-950 p-8 sm:p-10 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-800/80 relative overflow-hidden">
          <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-teal-500/15 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />

          <div className="relative z-10 space-y-6">
            <Link to="/" className="inline-flex items-center gap-3 group">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-tr from-teal-600 to-emerald-400 p-0.5 shadow-lg shadow-teal-500/20 group-hover:scale-105 transition-transform duration-300">
                <div className="h-full w-full bg-slate-950 rounded-[14px] flex items-center justify-center">
                  <ShieldCheck className="h-6 w-6 text-teal-400 group-hover:text-teal-300 transition-colors" />
                </div>
              </div>
              <div>
                <span className="text-xl font-bold font-display tracking-tight text-white block">
                  Meyyurai
                </span>
                <span className="text-[11px] font-medium tracking-wider uppercase text-teal-400/90 block">
                  Safety &bull; Rights &bull; Guidance
                </span>
              </div>
            </Link>

            <div className="space-y-3 pt-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/25 text-teal-300 text-xs font-semibold">
                <Sparkles className="h-3.5 w-3.5 text-teal-400" />
                <span>Citizen Legal &amp; Safety Platform</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white font-display leading-tight">
                Your Constitutional Rights. Instant Legal Clarity.
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Access statutory Indian legal guidance, structured complaint drafting, encrypted evidence storage, and location-based emergency help with your personal account.
              </p>
            </div>

            <div className="space-y-3.5 pt-2">
              <div className="flex items-start gap-3 rounded-2xl bg-slate-800/40 border border-slate-700/40 p-3.5">
                <div className="p-2 rounded-xl bg-teal-500/10 text-teal-400 shrink-0">
                  <Scale className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-slate-200">
                    Constitution &amp; Statutory Knowledge Base
                  </h4>
                  <p className="text-[11px] text-slate-400 leading-relaxed mt-0.5">
                    Real-time AI legal advisory referencing Indian constitutional &amp; procedural laws.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl bg-slate-800/40 border border-slate-700/40 p-3.5">
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 shrink-0">
                  <FileCheck2 className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-slate-200">
                    Private Account &amp; Complaint Evidence
                  </h4>
                  <p className="text-[11px] text-slate-400 leading-relaxed mt-0.5">
                    Row-Level Security keeps your profile, complaints, and supporting files accessible only to you.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl bg-slate-800/40 border border-slate-700/40 p-3.5">
                <div className="p-2 rounded-xl bg-red-500/10 text-red-400 shrink-0">
                  <PhoneCall className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-slate-200">
                    Location-Based Emergency &amp; Helpline Directory
                  </h4>
                  <p className="text-[11px] text-slate-400 leading-relaxed mt-0.5">
                    Verified emergency contacts, animal rescue, legal aid, and trusted contact alerts.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="relative z-10 pt-6 mt-6 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-teal-400" /> Supabase Auth Protected
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-teal-400" /> Private RLS Profile
            </span>
          </div>
        </div>

        {/* RIGHT COLUMN: AUTHENTICATION FORM */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center bg-slate-900/40">
          <div className="w-full max-w-md mx-auto space-y-5">
            {/* Email Verification Pending Screen */}
            {verificationPendingEmail ? (
              <div className="rounded-3xl border border-teal-500/35 bg-slate-900/90 p-7 text-center space-y-4 shadow-xl">
                <div className="h-12 w-12 rounded-2xl bg-teal-500/15 border border-teal-500/30 text-teal-400 flex items-center justify-center mx-auto">
                  <Mail className="h-6 w-6" />
                </div>
                <h2 className="text-xl font-bold text-white font-display">
                  Verify Your Email Address
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  We sent an activation link to{" "}
                  <strong className="text-white">{verificationPendingEmail}</strong>.
                  Click the link in your email to verify your account and go straight to your dashboard.
                </p>
                <div className="flex flex-col gap-2.5 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={resending}
                    onClick={() => handleResendVerification(verificationPendingEmail)}
                    className="w-full h-11 rounded-xl bg-slate-800/70 border-slate-700 text-slate-100 hover:bg-slate-700 text-xs font-semibold"
                  >
                    {resending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" /> Sending...
                      </>
                    ) : (
                      <>
                        <RefreshCw className="h-3.5 w-3.5 mr-2" /> Resend Verification Email
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    onClick={() => {
                      setLoginEmail(verificationPendingEmail);
                      setVerificationPendingEmail(null);
                      setMode("login");
                    }}
                    className="w-full h-11 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold"
                  >
                    Proceed to Sign In
                  </Button>
                </div>
              </div>
            ) : (
              <>
                {/* Quick Language Bar */}
                <div className="flex flex-wrap items-center justify-end gap-1.5">
                  {LANGUAGES.map((l) => (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => setLang(l.code as Lang)}
                      className={`px-2 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                        lang === l.code
                          ? "bg-teal-600 text-white"
                          : "bg-slate-800/70 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {l.native}
                    </button>
                  ))}
                </div>

                {/* Mode Switcher Tabs */}
                <div className="flex items-center justify-between p-1 rounded-2xl bg-slate-800/70 border border-slate-700/50">
                  <button
                    type="button"
                    onClick={() => {
                      setMode("login");
                      setAuthFailureNotice(null);
                      setAccountExistsNotice(false);
                      setUnverifiedEmail(null);
                    }}
                    className={`flex-1 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-all duration-200 ${
                      mode === "login"
                        ? "bg-teal-600 text-white shadow-md shadow-teal-700/30"
                        : "text-slate-400 hover:text-slate-200 hover:bg-slate-700/30"
                    }`}
                  >
                    {t("auth.signIn")}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("register");
                      setAuthFailureNotice(null);
                      setAccountExistsNotice(false);
                      setUnverifiedEmail(null);
                    }}
                    className={`flex-1 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-all duration-200 ${
                      mode === "register"
                        ? "bg-teal-600 text-white shadow-md shadow-teal-700/30"
                        : "text-slate-400 hover:text-slate-200 hover:bg-slate-700/30"
                    }`}
                  >
                    {t("auth.signUp")}
                  </button>
                </div>

                {/* Title */}
                <div className="space-y-1 text-center sm:text-left">
                  <h1 className="text-2xl font-bold tracking-tight text-white font-display">
                    {mode === "login" ? t("auth.welcome") : t("auth.createAccountTitle")}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-400">
                    {mode === "login"
                      ? t("auth.subtitle")
                      : t("auth.registerSubtitle")}
                  </p>
                </div>

                {/* OAuth Error / Cancellation Banner */}
                {oauthAlert && (
                  <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-200 flex items-start gap-2.5">
                    <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                    <div className="flex-1">{oauthAlert}</div>
                  </div>
                )}

                {/* Single Social Provider: Continue with Google */}
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleGoogleSignIn}
                  disabled={googleLoading || loading}
                  className="w-full h-11 rounded-xl bg-white hover:bg-slate-100 text-slate-900 border-slate-200 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2.5 shadow-sm transition-colors"
                >
                  {googleLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin text-slate-700" />
                      <span>Connecting to Google...</span>
                    </>
                  ) : (
                    <>
                      <GoogleIcon />
                      <span>{t("auth.continueGoogle")}</span>
                    </>
                  )}
                </Button>

                <div className="flex items-center gap-3">
                  <div className="h-px flex-1 bg-slate-800" />
                  <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                    {mode === "login" ? t("auth.orEmailSignIn") : t("auth.orEmailRegister")}
                  </span>
                  <div className="h-px flex-1 bg-slate-800" />
                </div>

                {/* Unverified Email Notice */}
                {unverifiedEmail && mode === "login" && (
                  <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-2.5">
                    <div className="flex items-center gap-2 font-semibold text-amber-300 text-xs">
                      <Mail className="h-4 w-4" /> Email Verification Required
                    </div>
                    <p className="text-xs text-slate-300">
                      <strong className="text-white">{unverifiedEmail}</strong> has not been verified yet. Check your inbox or resend the verification email below.
                    </p>
                    <Button
                      type="button"
                      disabled={resending}
                      onClick={() => handleResendVerification(unverifiedEmail)}
                      className="w-full h-9 rounded-xl text-xs font-semibold bg-amber-600 hover:bg-amber-500 text-white"
                    >
                      {resending ? "Sending..." : "Resend Verification Email"}
                    </Button>
                  </div>
                )}

                {/* Invalid Credentials / Unregistered Notice */}
                {authFailureNotice && mode === "login" && (
                  <div className="rounded-2xl border border-teal-500/40 bg-teal-500/10 p-4 space-y-2.5">
                    <div className="flex items-center gap-2 font-semibold text-teal-300 text-xs">
                      <AlertCircle className="h-4 w-4" /> Unable to Sign In
                    </div>
                    <p className="text-xs text-slate-300">{authFailureNotice}</p>
                    <div className="flex gap-2">
                      <Link
                        to="/forgot-password"
                        className="flex-1 h-9 rounded-xl text-xs font-semibold border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 inline-flex items-center justify-center"
                      >
                        Reset Password
                      </Link>
                      <Button
                        type="button"
                        onClick={() => {
                          setMode("register");
                          if (loginEmail.includes("@")) setEmail(loginEmail);
                          setAuthFailureNotice(null);
                        }}
                        className="flex-1 h-9 rounded-xl text-xs font-semibold bg-teal-600 hover:bg-teal-500 text-white"
                      >
                        Create Account
                      </Button>
                    </div>
                  </div>
                )}

                {/* Existing Account Notice during Registration */}
                {accountExistsNotice && mode === "register" && (
                  <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-2.5">
                    <div className="flex items-center gap-2 font-semibold text-amber-300 text-xs">
                      <AlertCircle className="h-4 w-4" /> Email Already Registered
                    </div>
                    <p className="text-xs text-slate-300">
                      An account already exists for <strong className="text-white">{email}</strong>. Sign in instead instead of creating a duplicate account.
                    </p>
                    <Button
                      type="button"
                      onClick={() => {
                        setMode("login");
                        setLoginEmail(email);
                        setAccountExistsNotice(false);
                      }}
                      className="w-full h-9 rounded-xl text-xs font-semibold bg-amber-600 hover:bg-amber-500 text-white"
                    >
                      Sign In with Existing Account &rarr;
                    </Button>
                  </div>
                )}

                {/* VIEW 1: LOGIN FORM */}
                {mode === "login" && (
                  <form onSubmit={handleSignIn} className="space-y-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="login-email" className="text-xs font-medium text-slate-300">
                        {t("auth.email")}
                      </Label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                          <Mail className="h-4 w-4" />
                        </div>
                        <Input
                          id="login-email"
                          type="email"
                          placeholder="citizen@example.com"
                          value={loginEmail}
                          onChange={(e) => {
                            setLoginEmail(e.target.value);
                            if (authFailureNotice) setAuthFailureNotice(null);
                            if (unverifiedEmail) setUnverifiedEmail(null);
                          }}
                          required
                          autoComplete="email"
                          className="pl-10 h-11 rounded-xl bg-slate-800/60 border-slate-700/80 text-slate-100 placeholder:text-slate-500 focus-visible:ring-teal-500 text-sm"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="login-password" className="text-xs font-medium text-slate-300">
                          {t("auth.password")}
                        </Label>
                        <Link
                          to="/forgot-password"
                          className="text-[11px] font-medium text-teal-400 hover:text-teal-300 hover:underline"
                        >
                          {t("auth.forgot")}
                        </Link>
                      </div>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                          <Lock className="h-4 w-4" />
                        </div>
                        <Input
                          id="login-password"
                          type={showPassword ? "text" : "password"}
                          placeholder="••••••••"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                          autoComplete="current-password"
                          className="pl-10 pr-10 h-11 rounded-xl bg-slate-800/60 border-slate-700/80 text-slate-100 placeholder:text-slate-500 focus-visible:ring-teal-500 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-200"
                          aria-label={showPassword ? "Hide password" : "Show password"}
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <Button
                      type="submit"
                      disabled={loading || googleLoading}
                      className="w-full h-11 rounded-xl font-semibold bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white shadow-lg shadow-teal-700/25 transition-all text-sm mt-2"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin mr-2" /> Signing In...
                        </>
                      ) : (
                        t("auth.signInSubmit")
                      )}
                    </Button>

                    <div className="text-center text-xs text-slate-400 pt-3 border-t border-slate-800">
                      <button
                        type="button"
                        onClick={() => setMode("register")}
                        className="text-teal-400 font-semibold hover:text-teal-300 hover:underline inline-flex items-center gap-1"
                      >
                        {t("auth.noAccount")} <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  </form>
                )}

                {/* VIEW 2: SIGN UP FORM */}
                {mode === "register" && (
                  <form onSubmit={handleCreateAccount} className="space-y-3.5">
                    <div className="space-y-1.5">
                      <Label htmlFor="signup-name" className="text-xs font-medium text-slate-300">
                        {t("auth.fullName")}
                      </Label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                          <User className="h-4 w-4" />
                        </div>
                        <Input
                          id="signup-name"
                          type="text"
                          placeholder="e.g. Anandha Krishnan"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          required
                          autoComplete="name"
                          className="pl-10 h-11 rounded-xl bg-slate-800/60 border-slate-700/80 text-slate-100 placeholder:text-slate-500 focus-visible:ring-teal-500 text-sm"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="signup-email" className="text-xs font-medium text-slate-300">
                        {t("auth.email")}
                      </Label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                          <Mail className="h-4 w-4" />
                        </div>
                        <Input
                          id="signup-email"
                          type="email"
                          placeholder="citizen@example.com"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (accountExistsNotice) setAccountExistsNotice(false);
                          }}
                          required
                          autoComplete="email"
                          className="pl-10 h-11 rounded-xl bg-slate-800/60 border-slate-700/80 text-slate-100 placeholder:text-slate-500 focus-visible:ring-teal-500 text-sm"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="signup-phone" className="text-xs font-medium text-slate-300">
                          {t("auth.phoneOptional")}
                        </Label>
                        <span className="text-[10px] text-slate-500 font-medium">Optional</span>
                      </div>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                          <Smartphone className="h-4 w-4" />
                        </div>
                        <Input
                          id="signup-phone"
                          type="tel"
                          maxLength={15}
                          placeholder="+91 98765 43210 (Optional)"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          autoComplete="tel"
                          className="pl-10 h-11 rounded-xl bg-slate-800/60 border-slate-700/80 text-slate-100 placeholder:text-slate-500 focus-visible:ring-teal-500 text-sm"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="signup-password" className="text-xs font-medium text-slate-300">
                        Password
                      </Label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                          <Lock className="h-4 w-4" />
                        </div>
                        <Input
                          id="signup-password"
                          type={showPassword ? "text" : "password"}
                          placeholder="Minimum 8 characters"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                          minLength={8}
                          autoComplete="new-password"
                          className="pl-10 pr-10 h-11 rounded-xl bg-slate-800/60 border-slate-700/80 text-slate-100 placeholder:text-slate-500 focus-visible:ring-teal-500 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-200"
                          aria-label={showPassword ? "Hide password" : "Show password"}
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>

                      {password.length > 0 && (
                        <div className="pt-1.5 space-y-1.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-slate-400">Password Strength:</span>
                            <span
                              className={`font-semibold ${
                                strength.score >= 3
                                  ? "text-emerald-400"
                                  : strength.score === 2
                                    ? "text-amber-400"
                                    : "text-red-400"
                              }`}
                            >
                              {strength.label}
                            </span>
                          </div>
                          <div className="grid grid-cols-4 gap-1.5 h-1.5">
                            <div className={`rounded-full ${strength.score >= 1 ? strength.color : "bg-slate-800"}`} />
                            <div className={`rounded-full ${strength.score >= 2 ? strength.color : "bg-slate-800"}`} />
                            <div className={`rounded-full ${strength.score >= 3 ? strength.color : "bg-slate-800"}`} />
                            <div className={`rounded-full ${strength.score >= 4 ? strength.color : "bg-slate-800"}`} />
                          </div>
                          <div className="grid grid-cols-2 gap-x-2 gap-y-1 pt-1 text-[10px] text-slate-400">
                            <span className={`flex items-center gap-1 ${strength.checks.minLength ? "text-emerald-400" : ""}`}>
                              <Check className="h-3 w-3" /> 8+ characters
                            </span>
                            <span className={`flex items-center gap-1 ${strength.checks.hasUpper ? "text-emerald-400" : ""}`}>
                              <Check className="h-3 w-3" /> Uppercase letter
                            </span>
                            <span className={`flex items-center gap-1 ${strength.checks.hasNumber ? "text-emerald-400" : ""}`}>
                              <Check className="h-3 w-3" /> Number (0-9)
                            </span>
                            <span className={`flex items-center gap-1 ${strength.checks.hasSpecial ? "text-emerald-400" : ""}`}>
                              <Check className="h-3 w-3" /> Special character
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="signup-confirm-password" className="text-xs font-medium text-slate-300">
                          Confirm Password
                        </Label>
                        {confirmPassword.length > 0 && (
                          <span
                            className={`text-[11px] font-semibold flex items-center gap-1 ${
                              passwordsMatch ? "text-emerald-400" : "text-red-400"
                            }`}
                          >
                            {passwordsMatch ? (
                              <>
                                <CheckCircle2 className="h-3 w-3" /> Matches
                              </>
                            ) : (
                              "Does not match"
                            )}
                          </span>
                        )}
                      </div>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                          <Lock className="h-4 w-4" />
                        </div>
                        <Input
                          id="signup-confirm-password"
                          type={showConfirmPassword ? "text" : "password"}
                          placeholder="Re-enter password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          required
                          autoComplete="new-password"
                          className="pl-10 pr-10 h-11 rounded-xl bg-slate-800/60 border-slate-700/80 text-slate-100 placeholder:text-slate-500 focus-visible:ring-teal-500 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-200"
                          aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                        >
                          {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-400 select-none pt-1">
                      <Checkbox
                        checked={acceptTerms}
                        onCheckedChange={(v) => setAcceptTerms(Boolean(v))}
                        className="mt-0.5 rounded border-slate-700 data-[state=checked]:bg-teal-600 data-[state=checked]:border-teal-600"
                      />
                      <span>
                        I agree to the{" "}
                        <Link to="/" className="text-teal-400 hover:underline">
                          Terms of Service
                        </Link>{" "}
                        and acknowledge the{" "}
                        <Link to="/" className="text-teal-400 hover:underline">
                          Privacy Policy
                        </Link>
                        .
                      </span>
                    </label>

                    <Button
                      type="submit"
                      disabled={loading || googleLoading}
                      className="w-full h-11 rounded-xl font-semibold bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white shadow-lg shadow-teal-700/25 transition-all text-sm mt-2"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin mr-2" /> Creating Account...
                        </>
                      ) : (
                        t("auth.signUp")
                      )}
                    </Button>

                    <div className="text-center text-xs text-slate-400 pt-2 border-t border-slate-800">
                      <button
                        type="button"
                        onClick={() => setMode("login")}
                        className="text-teal-400 font-semibold hover:text-teal-300 hover:underline"
                      >
                        {t("auth.haveAccount")}
                      </button>
                    </div>
                  </form>
                )}
              </>
            )}

            <div className="mt-5 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
              <span>Meyyurai Citizen Access</span>
              <Link
                to="/admin/login"
                className="text-teal-400 hover:text-teal-300 font-semibold hover:underline"
              >
                Admin Portal →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
