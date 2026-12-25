import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Camera, Languages, MessageSquarePlus, ShieldCheck, Siren } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { AssistantAvatar } from "@/components/chat/AssistantAvatar";
import { Disclaimer } from "@/components/site/Disclaimer";
import { PageBody, PageHeader } from "@/components/site/PageHeader";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

const TITLE = "AI Medical Assistant — Medinexa AI";
const DESC = "Describe your symptoms in Bangla or English. The assistant asks follow-up questions and gives careful, preliminary health guidance.";

export const Route = createFileRoute("/assistant/")({
  validateSearch: z.object({ voice: z.boolean().optional() }),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AssistantHome,
});

function AssistantHome() {
  const { user, loading } = useAuth();
  const { voice } = Route.useSearch();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);

  const { data: threads = [] } = useQuery({
    queryKey: ["threads"],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase.from("chat_threads").select("id,title,updated_at").order("updated_at", { ascending: false }).limit(20);
      if (error) throw error;
      return data;
    },
  });

  async function start() {
    if (!user) return;
    setCreating(true);
    const { data, error } = await supabase.from("chat_threads").insert({ user_id: user.id }).select("id").single();
    setCreating(false);
    if (error) return void toast.error("A new conversation could not be started. Please try again.");
    void navigate({ to: "/assistant/$threadId", params: { threadId: data.id }, search: voice ? { voice: true } : {} });
  }

  return (
    <>
      <PageHeader eyebrow="AI medical assistant" title="Talk through your symptoms" description={DESC}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          {loading ? (
            <span className="h-12 w-56 animate-pulse rounded-full bg-muted" />
          ) : user ? (
            <Button variant="hero" size="xl" onClick={() => void start()} disabled={creating}>
              <MessageSquarePlus aria-hidden="true" /> {creating ? "Starting…" : voice ? "Start a voice conversation" : "Start a new conversation"}
            </Button>
          ) : (
            <>
              <Button asChild variant="hero" size="xl">
                <Link to="/auth" search={{ mode: "signup", redirect: "/assistant" }}>Create a free account to start</Link>
              </Button>
              <Button asChild variant="glass" size="xl">
                <Link to="/auth" search={{ redirect: "/assistant" }}>I already have an account</Link>
              </Button>
            </>
          )}
        </div>
        {!user && !loading && (
          <p className="mt-3 text-sm text-muted-foreground">
            An account keeps your health conversations private to you. In an emergency, don't sign up first —{" "}
            <Link to="/emergency" className="font-semibold text-destructive underline underline-offset-2">open Emergency help</Link>.
          </p>
        )}
      </PageHeader>
      <PageBody>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <section className="rounded-3xl border bg-card p-6 shadow-soft">
            <div className="flex items-center gap-4">
              <AssistantAvatar size="lg" pulse />
              <div>
                <h2 className="text-xl font-semibold">What the assistant can do</h2>
                <p className="text-sm text-muted-foreground">Preliminary guidance, never a diagnosis.</p>
              </div>
            </div>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {[
                { icon: Languages, t: "Bangla & English", d: "Type or speak in the language you prefer." },
                { icon: Camera, t: "Photo of an injury", d: "Attach a photo and get visible observations." },
                { icon: Siren, t: "Emergency first", d: "Red-flag symptoms trigger an instant warning." },
                { icon: ShieldCheck, t: "Doctor matching", d: "Get a suggested specialty and nearby doctors." },
              ].map((f) => (
                <li key={f.t} className="flex gap-3">
                  <f.icon className="mt-0.5 size-5 shrink-0 text-secondary" aria-hidden="true" />
                  <div>
                    <p className="font-medium">{f.t}</p>
                    <p className="text-sm text-muted-foreground">{f.d}</p>
                  </div>
                </li>
              ))}
            </ul>
            <Disclaimer className="mt-6" />
          </section>
          <section className="rounded-3xl border bg-card p-6 shadow-soft">
            <h2 className="text-xl font-semibold">Your conversations</h2>
            {!user ? (
              <p className="mt-3 text-sm text-muted-foreground">Sign in to see your saved conversations.</p>
            ) : threads.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No conversations yet. Start one above.</p>
            ) : (
              <ul className="mt-4 divide-y">
                {threads.map((t) => (
                  <li key={t.id}>
                    <Link to="/assistant/$threadId" params={{ threadId: t.id }} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 hover:text-primary">
                      <span className="truncate font-medium">{t.title}</span>
                      <span className="text-xs text-muted-foreground">{new Date(t.updated_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </PageBody>
    </>
  );
}
