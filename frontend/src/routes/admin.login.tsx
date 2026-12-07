import React, { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogOut,
  Mail,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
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

function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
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
        setErrorMsg(error.message || "Invalid email or password.");
        return;
      }

      const token = data.session?.access_token;
      if (!token) {
        setErrorMsg("Session token was not issued. Please try again.");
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
      <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900/85 backdrop-blur-xl p-7 sm:p-8 shadow-2xl space-y-6">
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
          Sign in with your administrator credentials to inspect citizen complaints,
          uploaded documentary/photo/video evidence, case statuses, and emergency logs.
        </p>

        {errorMsg && (
          <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-200 flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
            <div className="flex-1">{errorMsg}</div>
          </div>
        )}

        {nonAdminInfo ? (
          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-3 text-xs">
            <div className="flex items-center gap-2 text-amber-300 font-semibold">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>Admin Role Required for {nonAdminInfo.email}</span>
            </div>
            <p className="text-amber-100/80 leading-relaxed">
              Run the SQL below in Supabase SQL Editor (or add{" "}
              <code className="bg-slate-900/80 px-1.5 py-0.5 rounded">
                ADMIN_EMAILS={nonAdminInfo.email}
              </code>{" "}
              to <code className="bg-slate-900/80 px-1.5 py-0.5 rounded">.env</code>
              ), then reload or sign in again:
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
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="admin-email" className="text-xs text-slate-300">
                Administrator Email
              </Label>
              <div className="relative">
                <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-3.5" />
                <Input
                  id="admin-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@meyyurai.gov.in"
                  autoComplete="email"
                  required
                  className="pl-10 h-11 rounded-xl bg-slate-800/70 border-slate-700 text-slate-100 placeholder:text-slate-500 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-password" className="text-xs text-slate-300">
                Password
              </Label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-3.5" />
                <Input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter administrator password"
                  autoComplete="current-password"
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
              disabled={loading}
              className="w-full h-11 rounded-xl font-semibold bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white shadow-lg shadow-teal-700/25 text-sm"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Verifying Administrator Access...
                </>
              ) : (
                "Sign In to Admin Portal"
              )}
            </Button>
          </form>
        )}

        <div className="text-[11px] text-slate-500 text-center pt-2 border-t border-slate-800">
          Protected by JWT Authentication, Role Verification (`admin_users`), &amp; Audit Logging
        </div>
      </div>
    </div>
  );
}
