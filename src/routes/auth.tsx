import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { MailCheck } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Logo } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { homeFor, STAFF_EMAIL_DOMAIN } from "@/lib/accounts";
import { supabase } from "@/integrations/supabase/client";

type Mode = "signin" | "signup" | "forgot";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { redirect?: string; mode?: Mode } => {
    const r = s["redirect"];
    const m = s["mode"];
    return {
      ...(typeof r === "string" && r.startsWith("/") && !r.startsWith("//") ? { redirect: r } : {}),
      ...(m === "signup" || m === "forgot" ? { mode: m } : {}),
    };
  },
  head: () => ({
    meta: [
      { title: "Sign in — Medinexa AI" },
      { name: "description", content: "Sign in or create your Medinexa AI account to chat with the AI assistant, save assessments and book appointments." },
      { property: "og:title", content: "Sign in — Medinexa AI" },
      { property: "og:description", content: "Sign in or create your Medinexa AI account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const credentials = z.object({
  email: z.string().trim().email("Enter a valid email address").max(255),
  password: z.string().min(8, "Use at least 8 characters").max(72),
});

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { user, loading, isAdmin, rolesReady } = useAuth();
  const mode: Mode = search.mode ?? "signin";
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<null | "confirm" | "reset">(null);
  const [form, setForm] = useState({ name: "", phone: "", email: "", password: "" });

  useEffect(() => {
    if (loading || !user || !rolesReady) return;
    void navigate({ to: search.redirect ?? homeFor({ email: user.email, isAdmin }), replace: true });
  }, [user, loading, rolesReady, isAdmin, navigate, search.redirect]);

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "forgot") {
        const email = z.string().trim().email("Enter a valid email address").safeParse(form.email);
        if (!email.success) return void toast.error(email.error.issues[0]?.message ?? "Check your email");
        const { error } = await supabase.auth.resetPasswordForEmail(email.data, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) return void toast.error(error.message);
        setSent("reset");
        return;
      }
      const parsed = credentials.safeParse(form);
      if (!parsed.success) return void toast.error(parsed.error.issues[0]?.message ?? "Check the form");
      if (mode === "signup") {
        const name = form.name.trim();
        if (name.length < 2 || name.length > 100) return void toast.error("Enter your full name");
        const { data, error } = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { full_name: name, phone: form.phone.trim().slice(0, 20) },
          },
        });
        if (error) return void toast.error(error.message);
        if (!data.session) setSent("confirm");
      } else {
        const { error } = await supabase.auth.signInWithPassword(parsed.data);
        if (error) return void toast.error(error.message === "Invalid login credentials" ? "Wrong email or password" : error.message);
      }
    } finally {
      setBusy(false);
    }
  }

  const title = mode === "signup" ? "Create your account" : mode === "forgot" ? "Reset your password" : "Welcome back";

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-hero px-4 pb-16 pt-28">
      <div className="glass w-full max-w-md rounded-[2rem] p-6 sm:p-8">
        <Logo />
        {sent ? (
          <div className="mt-8 text-center" role="status">
            <MailCheck className="mx-auto size-12 text-secondary" aria-hidden="true" />
            <h1 className="mt-4 text-2xl font-semibold">Check your email</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {sent === "confirm"
                ? `We sent a confirmation link to ${form.email}. Open it to finish creating your account, then sign in.`
                : `If an account exists for ${form.email}, a link to set a new password is on its way.`}
            </p>
            <Button asChild variant="outline" className="mt-6 h-11">
              <Link to="/auth" onClick={() => setSent(null)}>Back to sign in</Link>
            </Button>
          </div>
        ) : (
          <>
            <h1 className="mt-6 text-2xl font-semibold">{title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {mode === "signup" ? "Chat with the assistant, save assessments and book appointments." : mode === "forgot" ? "We'll email you a link to choose a new password." : "Sign in to continue to Medinexa AI."}
            </p>
            <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
              {mode === "signup" && (
                <>
                  <div>
                    <Label htmlFor="name">Full name</Label>
                    <Input id="name" className="mt-1.5 h-11 rounded-xl" autoComplete="name" required value={form.name} onChange={set("name")} />
                  </div>
                  <div>
                    <Label htmlFor="phone">Phone (optional)</Label>
                    <Input id="phone" type="tel" className="mt-1.5 h-11 rounded-xl" autoComplete="tel" value={form.phone} onChange={set("phone")} />
                  </div>
                </>
              )}
              <div>
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" className="mt-1.5 h-11 rounded-xl" autoComplete="email" required aria-describedby={mode === "signup" ? "email-hint" : undefined} value={form.email} onChange={set("email")} />
                {mode === "signup" && (
                  <p id="email-hint" className="mt-1.5 text-xs text-muted-foreground">
                    Patients: use your personal email. Doctors: use your <span className="font-medium text-foreground">username@{STAFF_EMAIL_DOMAIN}</span> address.
                  </p>
                )}
              </div>
              {mode !== "forgot" && (
                <div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Password</Label>
                    {mode === "signin" && (
                      <Link to="/auth" search={{ mode: "forgot" }} className="text-xs font-medium text-primary hover:underline">Forgot password?</Link>
                    )}
                  </div>
                  <Input
                    id="password"
                    type="password"
                    className="mt-1.5 h-11 rounded-xl"
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    required
                    value={form.password}
                    onChange={set("password")}
                  />
                </div>
              )}
              <Button type="submit" variant="hero" className="h-12 w-full text-base" disabled={busy}>
                {busy ? "Please wait…" : mode === "signup" ? "Create account" : mode === "forgot" ? "Send reset link" : "Sign in"}
              </Button>
            </form>
            <p className="mt-5 text-center text-sm text-muted-foreground">
              {mode === "signup" ? (
                <>Already have an account? <Link to="/auth" search={search.redirect ? { redirect: search.redirect } : {}} className="font-semibold text-primary hover:underline">Sign in</Link></>
              ) : (
                <>New to Medinexa AI? <Link to="/auth" search={{ mode: "signup", ...(search.redirect ? { redirect: search.redirect } : {}) }} className="font-semibold text-primary hover:underline">Create an account</Link></>
              )}
            </p>
            {mode === "signup" && (
              <p className="mt-4 text-center text-xs text-muted-foreground">
                Doctors apply from the Doctor workspace after signing in with their @{STAFF_EMAIL_DOMAIN} address. By continuing you agree to the{" "}
                <Link to="/safety" className="underline">privacy notice and medical disclaimer</Link>.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
