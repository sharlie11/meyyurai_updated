import { createFileRoute, redirect } from "@tanstack/react-router";
import { getCurrentUser } from "@/lib/auth-helper";
import { ProductAuthScreen } from "@/components/auth/ProductAuthScreen";

export const Route = createFileRoute("/login")({
  ssr: false,
  validateSearch: (
    s: Record<string, unknown>
  ): { redirect?: string; oauth_error?: string } => ({
    redirect: typeof s.redirect === "string" ? s.redirect : undefined,
    oauth_error: typeof s.oauth_error === "string" ? s.oauth_error : undefined,
  }),
  beforeLoad: async ({ search }) => {
    const user = await getCurrentUser();
    if (user) {
      throw redirect({ to: (search.redirect || "/dashboard") as any });
    }
  },
  head: () => ({
    meta: [
      { title: "Sign In — Meyyurai Legal & Safety Platform" },
      {
        name: "description",
        content: "Sign in to your Meyyurai account to access AI legal guidance, FIR drafting, and supporting complaint evidence.",
      },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const search = Route.useSearch();
  return (
    <ProductAuthScreen
      initialMode="login"
      redirectTarget={search.redirect || "/dashboard"}
      oauthError={search.oauth_error}
    />
  );
}
