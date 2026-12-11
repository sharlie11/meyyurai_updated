import React, { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogOut,
  Mail,
  ShieldAlert,
  ShieldCheck,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  checkSupabaseAuthReachability,
  getLocalhostUrlIfLinkLocal,
  supabase,
} from "@/integrations/supabase/client";
import { signOutUser } from "@/lib/auth-helper";

export const Route = createFileRoute("/admin/login")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Admin Login — Meyyurai Administration Portal" },
      {
        name: "description",
        content:
          "Authorized administrator portal to review citizen complaints, uploaded supporting evidence, users, and SOS alerts.",
      },
    ],
  }),
  component: AdminLoginPage,
});

const ALLOWED_COLLEGE_DOMAIN = "saveetha.com";

function isAllowedCollegeEmail(email: string): boolean {
  const parts = email.trim().toLowerCase().split("@");
  return parts.length === 2 && parts[1] === ALLOWED_COLLEGE_DOMAIN;
}

function AdminLoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [nonAdminInfo, setNonAdminInfo] = useState<{
    userId: string;
    email: string;
  } | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);

  const verifyAdminToken = async (accessToken: string) => {
    const res = await fetch("/api/admin/verify", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok && data?.isAdmin === true, status: res.status, data };
  };

  useEffect(() => {
    const safeHostUrl = getLocalhostUrlIfLinkLocal();
    if (safeHostUrl) {
      window.location.replace(safeHostUrl);
      return;
    }

    let active = true;
    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        const session = data?.session;
        if (!session?.access_token) {
          if (active) setCheckingSession(false);
          return;
        }
        try {
          const verified = await verifyAdminToken(session.access_token);
          if (!active) return;
          if (verified.ok) {
            navigate({ to: "/admin", replace: true });
            return;
          }
          if (verified.status === 403 && verified.data?.userId) {
            setNonAdminInfo({
              userId: verified.data.userId,
              email: verified.data.email || session.user?.email || "",
            });
          }
        } catch {
          // Ignore silent check failure
        } finally {
          if (active) setCheckingSession(false);
        }
      })
      .catch(() => {
        if (active) setCheckingSession(false);
      });

    return () => {
      active = false;
    };
  }, [navigate]);

  const handleCollegeGoogleSignIn = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setGoogleLoading(true);
    try {
      const reachability = await checkSupabaseAuthReachability();
      if (!reachability.ok) {
        const msg =
          reachability.reason ||
          "Cannot reach supabase.co on this network for Google SSO. Switch networks or activate your @saveetha.com admin password below.";
        setErrorMsg(msg);
        toast.error(msg);
        setGoogleLoading(false);
        return;
      }

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          skipBrowserRedirect: true,
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent("/admin")}`,
          queryParams: {
            hd: ALLOWED_COLLEGE_DOMAIN,
            prompt: "select_account",
            access_type: "offline",
          },
        },
      });

      if (error || !data?.url) {
        const msg =
          error?.message || "Could not start @saveetha.com Google sign-in.";
        setErrorMsg(msg);
        toast.error(msg);
        setGoogleLoading(false);
        return;
      }

      window.location.assign(data.url);
    } catch (err) {
      setGoogleLoading(false);
      setErrorMsg(
        err instanceof Error ? err.message : "College Google sign-in failed."
      );
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setNonAdminInfo(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg("Enter a valid administrator email address.");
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
        const collegeHint = isAllowedCollegeEmail(cleanEmail)
          ? " If this @saveetha.com email hasn't been registered on Meyyurai yet, click 'Continue with College Google (@saveetha.com)' above or switch to 'Activate @saveetha.com' to verify it once."
          : "";
        setErrorMsg((error.message || "Invalid email or password.") + collegeHint);
        return;
      }

      const token = data.session?.access_token;
      if (!token) {
        setErrorMsg(
          "Please verify your email link first (check your inbox), then sign in again."
        );
        return;
      }

      const verified = await verifyAdminToken(token);
      if (verified.ok) {
        toast.success("Signed in to Meyyurai Admin Portal.");
        navigate({ to: "/admin", replace: true });
        return;
      }

      if (verified.status === 403) {
        setNonAdminInfo({
          userId: verified.data?.userId || data.user?.id || "",
          email: verified.data?.email || cleanEmail,
        });
        setErrorMsg(
          "Your account authenticated successfully, but it does not have administrator privileges yet."
        );
      } else {
        setErrorMsg(
          verified.data?.error || "Could not verify administrator permissions."
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Unable to complete administrator sign in."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCollegeRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (cleanName.length < 2) {
      setErrorMsg("Enter your full name.");
      return;
    }
    if (!isAllowedCollegeEmail(cleanEmail)) {
      setErrorMsg(
        `Only institutional @${ALLOWED_COLLEGE_DOMAIN} emails can self-activate admin access here (e.g. name.sse@${ALLOWED_COLLEGE_DOMAIN}).`
      );
      return;
    }
    if (password.length < 8) {
      setErrorMsg("Choose a password of at least 8 characters.");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent("/admin")}`,
          data: {
            full_name: cleanName,
            auth_provider: "email",
          },
        },
      });

      if (error) {
        setErrorMsg(error.message || "Could not create @saveetha.com admin login.");
        return;
      }

      if (
        data?.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        setErrorMsg(
          "This @saveetha.com email is already registered. Switch to 'Sign In' or click 'Continue with College Google'."
        );
        return;
      }

      if (data.session?.access_token) {
        const verified = await verifyAdminToken(data.session.access_token);
        if (verified.ok) {
          toast.success("College admin account activated.");
          navigate({ to: "/admin", replace: true });
          return;
        }
      }

      setInfoMsg(
        `Verification link sent to ${cleanEmail}. Open that link in your Saveetha inbox to confirm your college email, then you will be redirected straight into the Admin Portal.`
      );
      setMode("login");
      toast.success(`Verification email sent to ${cleanEmail}`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to register college admin."
      );
    } finally {
      setLoading(false);
    }
  };

  const grantSql = nonAdminInfo
    ? `INSERT INTO public.admin_users (id, role) VALUES ('${nonAdminInfo.userId}', 'admin') ON CONFLICT (id) DO UPDATE SET role = 'admin';`
    : "";

  const handleCopySql = () => {
    if (!grantSql) return;
    navigator.clipboard.writeText(grantSql);
    setCopiedSql(true);
    toast.success("Copied admin grant SQL to clipboard.");
    setTimeout(() => setCopiedSql(false), 2000);
  };

  const handleSwitchAccount = async () => {
    await signOutUser();
    setNonAdminInfo(null);
    setErrorMsg(null);
    setInfoMsg(null);
    setPassword("");
    toast.success("Signed out. Enter another administrator account.");
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-slate-950 text-slate-200">
        <div className="flex items-center gap-2 text-sm">
          <Loader2 className="h-4 w-4 animate-spin text-teal-400" />
          <span>Checking administrator session...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 text-slate-100 p-4 sm:p-6">
      <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900/85 backdrop-blur-xl p-7 sm:p-8 shadow-2xl space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-gradient-to-tr from-teal-600 to-emerald-400 p-0.5">
              <div className="h-full w-full rounded-[14px] bg-slate-950 flex items-center justify-center">
                <ShieldCheck className="h-5 w-5 text-teal-400" />
              </div>
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-teal-400 block">
                Meyyurai Authority
              </span>
              <h1 className="text-xl font-bold font-display text-white">
                Admin Portal Login
              </h1>
            </div>
          </div>

          <Link
            to="/login"
            className="text-xs text-slate-400 hover:text-teal-300 inline-flex items-center gap-1"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Citizen Login
          </Link>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          Authorized for registered admins and verified{" "}
          <span className="text-teal-300 font-semibold">
            @{ALLOWED_COLLEGE_DOMAIN}
          </span>{" "}
          accounts to review complaints, uploaded evidence, and SOS logs.
        </p>

        {errorMsg && (
          <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-200 flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
            <div className="flex-1">{errorMsg}</div>
          </div>
        )}

        {infoMsg && (
          <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-200 flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
            <div className="flex-1">{infoMsg}</div>
          </div>
        )}

        {nonAdminInfo ? (
          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-3 text-xs">
            <div className="flex items-center gap-2 text-amber-300 font-semibold">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>Admin Role Required for {nonAdminInfo.email}</span>
            </div>
            <p className="text-amber-100/80 leading-relaxed">
              Sign in with a verified{" "}
              <code className="bg-slate-900/80 px-1.5 py-0.5 rounded">
                @{ALLOWED_COLLEGE_DOMAIN}
              </code>{" "}
              email, or grant admin role in Supabase SQL Editor:
            </p>
            <div className="rounded-xl bg-slate-950/90 border border-slate-800 p-2.5 font-mono text-[11px] text-teal-300 break-all">
              {grantSql}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                onClick={handleCopySql}
                className="rounded-xl bg-teal-600 hover:bg-teal-500 text-white h-8 text-xs"
              >
                {copiedSql ? (
                  <>
                    <Check className="h-3.5 w-3.5 mr-1.5" /> Copied SQL
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 mr-1.5" /> Copy Grant SQL
                  </>
                )}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleSwitchAccount}
                className="rounded-xl border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 h-8 text-xs"
              >
                <LogOut className="h-3.5 w-3.5 mr-1.5" /> Switch Account
              </Button>
            </div>
          </div>
        ) : (
          <>
            {/* Mode Switcher */}
            <div className="grid grid-cols-2 rounded-xl bg-slate-950/70 p-1 border border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setErrorMsg(null);
                }}
                className={`py-2 rounded-lg font-semibold transition-colors ${
                  mode === "login"
                    ? "bg-teal-600 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Admin Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setErrorMsg(null);
                }}
                className={`py-2 rounded-lg font-semibold transition-colors ${
                  mode === "register"
                    ? "bg-teal-600 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Activate @{ALLOWED_COLLEGE_DOMAIN}
              </button>
            </div>

            {/* College Google SSO Button */}
            <Button
              type="button"
              variant="outline"
              onClick={handleCollegeGoogleSignIn}
              disabled={googleLoading || loading}
              className="w-full h-11 rounded-xl bg-white hover:bg-slate-100 text-slate-900 border-slate-200 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 shadow-sm"
            >
              {googleLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-slate-700" />
                  <span>Connecting to College Google...</span>
                </>
              ) : (
                <>
                  <span>Continue with College Google (@{ALLOWED_COLLEGE_DOMAIN})</span>
                </>
              )}
            </Button>

            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-800" />
              <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                {mode === "login"
                  ? "Or sign in with verified password"
                  : "Or verify & set password for @saveetha.com"}
              </span>
              <div className="h-px flex-1 bg-slate-800" />
            </div>

            <form
              onSubmit={mode === "login" ? handleSignIn : handleCollegeRegister}
              className="space-y-4"
            >
              {mode === "register" && (
                <div className="space-y-1.5">
                  <Label htmlFor="admin-name" className="text-xs text-slate-300">
                    Full Name
                  </Label>
                  <div className="relative">
                    <User className="h-4 w-4 text-slate-400 absolute left-3.5 top-3.5" />
                    <Input
                      id="admin-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Sharlie Gifta"
                      required
                      className="pl-10 h-11 rounded-xl bg-slate-800/70 border-slate-700 text-slate-100 placeholder:text-slate-500 text-sm"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="admin-email" className="text-xs text-slate-300">
                  {mode === "register"
                    ? `College Email (*@${ALLOWED_COLLEGE_DOMAIN})`
                    : "Administrator or College Email"}
                </Label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <Input
                    id="admin-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={`192324191.sse@${ALLOWED_COLLEGE_DOMAIN}`}
                    autoComplete="email"
                    required
                    className="pl-10 h-11 rounded-xl bg-slate-800/70 border-slate-700 text-slate-100 placeholder:text-slate-500 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="admin-password" className="text-xs text-slate-300">
                  {mode === "register"
                    ? "Create Meyyurai Admin Password (min 8 chars)"
                    : "Password"}
                </Label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <Input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === "register"
                        ? "Create password (min 8 characters)"
                        : "Enter your password"
                    }
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
                    required
                    className="pl-10 pr-10 h-11 rounded-xl bg-slate-800/70 border-slate-700 text-slate-100 placeholder:text-slate-500 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-200"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                disabled={loading || googleLoading}
                className="w-full h-11 rounded-xl font-semibold bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white shadow-lg shadow-teal-700/25 text-sm"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    {mode === "login"
                      ? "Verifying Administrator Access..."
                      : "Sending Verification Link..."}
                  </>
                ) : mode === "login" ? (
                  "Sign In to Admin Portal"
                ) : (
                  `Send Verification to @${ALLOWED_COLLEGE_DOMAIN}`
                )}
              </Button>
            </form>
          </>
        )}

        <div className="text-[11px] text-slate-500 text-center pt-2 border-t border-slate-800 leading-relaxed">
          External apps cannot read your Google/college mail password directly — use{" "}
          <strong className="text-slate-300">College Google</strong> or activate &amp;
          verify your <strong className="text-slate-300">@{ALLOWED_COLLEGE_DOMAIN}</strong>{" "}
          email once.
        </div>
      </div>
    </div>
  );
}
