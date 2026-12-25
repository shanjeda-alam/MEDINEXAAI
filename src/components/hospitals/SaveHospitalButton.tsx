import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

export function SaveHospitalButton({ hospitalId, name }: { hospitalId: string; name: string }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: saved = [] } = useQuery({
    queryKey: ["saved-ids"],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase.from("saved_hospitals").select("hospital_id");
      if (error) throw error;
      return data.map((s) => s.hospital_id);
    },
  });
  if (!user) return null;
  const isSaved = saved.includes(hospitalId);

  async function toggle() {
    if (!user) return;
    const { error } = isSaved
      ? await supabase.from("saved_hospitals").delete().eq("hospital_id", hospitalId).eq("user_id", user.id)
      : await supabase.from("saved_hospitals").insert({ hospital_id: hospitalId, user_id: user.id });
    if (error) return void toast.error("That could not be saved. Please try again.");
    toast.success(isSaved ? "Removed from saved hospitals" : "Saved to your dashboard");
    void queryClient.invalidateQueries({ queryKey: ["saved-ids"] });
    void queryClient.invalidateQueries({ queryKey: ["saved-hospitals"] });
  }

  return (
    <Button variant="ghost" size="sm" className="h-9" onClick={() => void toggle()} aria-pressed={isSaved} aria-label={`${isSaved ? "Remove" : "Save"} ${name}`}>
      {isSaved ? <BookmarkCheck className="text-secondary" aria-hidden="true" /> : <Bookmark aria-hidden="true" />} {isSaved ? "Saved" : "Save"}
    </Button>
  );
}
