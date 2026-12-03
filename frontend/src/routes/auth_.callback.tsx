import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  normalizeAuthUser,
  setActiveUser,
  syncUserProfile,
} from "@/lib/auth-helper";
import { AlertCircle, CheckCircle2, Loader2, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/auth_/callback")({
  ssr: false,
  validateSearch: (
    s: Record<string, unknown>
  ): {
    next?: string;
    code?: string;
    error?: string;
    error_description?: string;
    type?: string;
  } => ({
    next: typeof s.next === "string" ? s.next : undefined,
    code: typeof s.code === "string" ? s.code : undefined,
    error: typeof s.error === "string" ? s.error : undefined,
    error_description:
      typeof s.error_description === "string" ? s.error_description : undefined,
    type: typeof s.type === "string" ? s.type : undefined,
  }),
  head: () => ({ meta: [{ title: "Completing Sign In — Meyyurai" }] }),
  component: AuthCallbackPage,
});

function sanitizeNextPath(next?: string): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) {
    return "/dashboard";
  }
  return next;
}

function AuthCallbackPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [statusMessage, setStatusMessage] = useState(
    "Verifying your authentication with Supabase..."
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    let active = true;

    const finalizeAuth = async () => {
      try {
        const hashParams = new URLSearchParams(
          window.location.hash.startsWith("#")
            ? window.location.hash.slice(1)
            : window.location.hash
        );
        const queryParams = new URLSearchParams(window.location.search);

        const oauthError =
          search.error ||
          queryParams.get("error") ||
          hashParams.get("error") ||
          null;
        const oauthErrorDesc =
          search.error_description ||
          queryParams.get("error_description") ||
          hashParams.get("error_description") ||
          null;

        if (oauthError) {
          const isCancelled =
            oauthError === "access_denied" ||
            /cancel|denied/i.test(oauthErrorDesc || "");
          const friendly = isCancelled
            ? "Google sign-in was cancelled. You can try again or sign in with email and password."
            : oauthErrorDesc ||
              `Authentication failed (${oauthError}). Please try again.`;
          if (active) {
            setErrorMessage(friendly);
          }
          return;
        }

        const code = search.code || queryParams.get("code");
        const flowType =
          search.type || queryParams.get("type") || hashParams.get("type");

        if (code) {
          setStatusMessage("Exchanging secure authorization code...");
          const { error: exchangeErr } =
            await supabase.auth.exchangeCodeForSession(code);
          if (exchangeErr) {
            if (active) {
              setErrorMessage(
                exchangeErr.message ||
                  "Unable to complete sign-in session. Please try logging in again."
              );
            }
            return;
          }
        } else if (
          hashParams.get("access_token") &&
          hashParams.get("refresh_token")
        ) {
          await supabase.auth.setSession({
            access_token: hashParams.get("access_token")!,
            refresh_token: hashParams.get("refresh_token")!,
          });
        }

        const { data: sessionData, error: sessionErr } =
          await supabase.auth.getSession();

        if (sessionErr || !sessionData?.session?.user) {
          if (active) {
            setErrorMessage(
              "No active session was returned. Please try signing in again."
            );
          }
          return;
        }

        if (flowType === "recovery") {
          if (active) {
            navigate({ to: "/reset_password", replace: true });
          }
          return;
        }

        setStatusMessage("Syncing your Meyyurai user profile...");
        const normalized = normalizeAuthUser(sessionData.session.user);
        setActiveUser(normalized);
        await syncUserProfile(normalized);

        if (active) {
          setCompleted(true);
          const target = sanitizeNextPath(search.next);
          navigate({ to: target as any, replace: true });
        }
      } catch (err) {
        if (active) {
          setErrorMessage(
            err instanceof Error
              ? err.message
              : "Unexpected authentication callback error."
          );
        }
      }
    };

    void finalizeAuth();

    return () => {
      active = false;
    };
  }, [
    navigate,
    search.code,
    search.error,
    search.error_description,
    search.next,
    search.type,
  ]);

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-950 to-teal-950 text-slate-100 p-6 font-sans">
      <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900/85 backdrop-blur-xl p-8 text-center space-y-5 shadow-2xl">
        <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-500/10 border border-teal-500/20 text-teal-400 mx-auto">
          {errorMessage ? (
            <AlertCircle className="h-7 w-7 text-rose-400" />
          ) : completed ? (
            <CheckCircle2 className="h-7 w-7 text-emerald-400" />
          ) : (
            <ShieldCheck className="h-7 w-7" />
          )}
        </div>

        <h1 className="text-xl font-bold text-white font-display">
          {errorMessage
            ? "Sign-In Could Not Be Completed"
            : completed
              ? "Welcome to Meyyurai"
              : "Signing You In"}
        </h1>

        {errorMessage ? (
          <>
            <p className="text-sm text-rose-300 leading-relaxed">
              {errorMessage}
            </p>
            <div className="pt-2 flex flex-col gap-2">
              <Link
                to="/login"
                search={{ oauth_error: errorMessage }}
                className="w-full h-11 rounded-xl font-semibold bg-teal-600 hover:bg-teal-500 text-white inline-flex items-center justify-center text-sm transition-colors"
              >
                Return to Sign In
              </Link>
            </div>
          </>
        ) : (
          <div className="flex items-center justify-center gap-2 text-sm text-slate-300">
            <Loader2 className="h-4 w-4 animate-spin text-teal-400" />
            <span>{statusMessage}</span>
          </div>
        )}
      </div>
    </div>
  );
}
