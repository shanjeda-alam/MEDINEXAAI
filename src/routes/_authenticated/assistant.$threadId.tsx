import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { MessageSquarePlus, PanelLeft, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { AssistantChat } from "@/components/chat/AssistantChat";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/assistant/$threadId")({
  validateSearch: z.object({ voice: z.boolean().optional() }),
  head: () => ({ meta: [{ title: "Conversation — Medinexa AI" }, { name: "robots", content: "noindex" }] }),
  component: ThreadPage,
});

function ThreadPage() {
  const { threadId } = Route.useParams();
  const { voice } = Route.useSearch();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const { data: threads = [], isLoading } = useQuery({
    queryKey: ["threads"],
    queryFn: async () => {
      const { data, error } = await supabase.from("chat_threads").select("id,title,updated_at").order("updated_at", { ascending: false }).limit(50);
      if (error) throw error;
      return data;
    },
  });
  const current = threads.find((t) => t.id === threadId);

  async function newThread() {
    if (!user) return;
    const { data, error } = await supabase.from("chat_threads").insert({ user_id: user.id }).select("id").single();
    if (error) return void toast.error("A new conversation could not be started.");
    await queryClient.invalidateQueries({ queryKey: ["threads"] });
    setOpen(false);
    void navigate({ to: "/assistant/$threadId", params: { threadId: data.id }, search: voice ? { voice: true } : {} });
  }

  async function remove(id: string) {
    const { error } = await supabase.from("chat_threads").delete().eq("id", id);
    if (error) return void toast.error("That conversation could not be deleted.");
    await queryClient.invalidateQueries({ queryKey: ["threads"] });
    toast.success("Conversation deleted");
    if (id === threadId) void navigate({ to: "/assistant" });
  }

  const list = (
    <div className="flex h-full flex-col">
      <div className="p-3">
        <Button variant="hero" className="h-11 w-full" onClick={() => void newThread()}>
          <MessageSquarePlus aria-hidden="true" /> New conversation
        </Button>
      </div>
      <nav aria-label="Conversation history" className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        <ul className="space-y-1">
          {threads.map((t) => (
            <li key={t.id} className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center rounded-2xl", t.id === threadId ? "bg-accent text-accent-foreground" : "hover:bg-muted")}>
              <Link
                to="/assistant/$threadId"
                params={{ threadId: t.id }}
                search={voice ? { voice: true } : {}}
                onClick={() => setOpen(false)}
                className="truncate px-3 py-2.5 text-sm font-medium"
                aria-current={t.id === threadId ? "page" : undefined}
              >
                {t.title}
              </Link>
              <button type="button" onClick={() => void remove(t.id)} aria-label={`Delete conversation ${t.title}`} className="mr-1 rounded-full p-2 text-muted-foreground hover:bg-background hover:text-destructive">
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );

  return (
    <div className="flex h-dvh pt-[60px]">
      <aside className="hidden w-72 shrink-0 border-r bg-sidebar lg:block">{list}</aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 border-b px-3 py-2 lg:grid-cols-1 lg:px-6">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="lg:hidden" aria-label="Conversation history">
                <PanelLeft />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[86vw] max-w-sm p-0">
              <SheetHeader><SheetTitle>Your conversations</SheetTitle></SheetHeader>
              {list}
            </SheetContent>
          </Sheet>
          <h1 className="truncate font-display text-base font-semibold">{current?.title ?? (isLoading ? "Loading…" : "Conversation")}</h1>
        </div>
        {!isLoading && !current ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
            <p className="font-medium">This conversation doesn't exist or was deleted.</p>
            <Button onClick={() => void newThread()}>Start a new conversation</Button>
          </div>
        ) : (
          <div className="min-h-0 flex-1">
            <AssistantChat key={threadId} threadId={threadId} autoSpeak={voice === true} />
          </div>
        )}
      </div>
    </div>
  );
}
