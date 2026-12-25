import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { fmtDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Empty, ErrorNote, Loading, Panel } from "./Shell";

export function useNotifications() {
  return useQuery({
    queryKey: ["notifications"],
    queryFn: async () => {
      const { data, error } = await supabase.from("notifications").select("id,title,message,type,is_read,created_at").order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      return data;
    },
  });
}

export function NotificationsPanel() {
  const queryClient = useQueryClient();
  const { data = [], isLoading, error } = useNotifications();
  const unread = data.filter((n) => !n.is_read);

  async function mark(ids: string[]) {
    if (ids.length === 0) return;
    const { error: err } = await supabase.from("notifications").update({ is_read: true }).in("id", ids);
    if (err) return void toast.error("Notifications could not be updated.");
    void queryClient.invalidateQueries({ queryKey: ["notifications"] });
  }

  return (
    <Panel
      title="Notifications"
      action={unread.length > 0 ? <Button variant="outline" size="sm" className="h-9" onClick={() => void mark(unread.map((n) => n.id))}><CheckCheck aria-hidden="true" /> Mark all read</Button> : undefined}
    >
      {isLoading ? <Loading /> : error ? <ErrorNote error={error} /> : data.length === 0 ? (
        <Empty title="No notifications yet" hint="Updates about your appointments appear here." />
      ) : (
        <ul className="space-y-2">
          {data.map((n) => (
            <li key={n.id} className={cn("grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 rounded-2xl border p-3.5", !n.is_read && "border-primary/30 bg-accent/50")}>
              <Bell className={cn("mt-0.5 size-4", n.is_read ? "text-muted-foreground" : "text-primary")} aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-medium capitalize">{n.title}</p>
                <p className="text-sm text-muted-foreground">{n.message}</p>
                <p className="mt-1 text-xs text-muted-foreground">{fmtDateTime(n.created_at)}</p>
              </div>
              {!n.is_read && <Button variant="ghost" size="sm" className="h-8" onClick={() => void mark([n.id])}>Mark read</Button>}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
