import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Camera, ImagePlus, RefreshCw, Trash2 } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ASSESSMENT_COLUMNS, AssessmentView, type Assessment } from "@/components/dashboard/AssessmentView";
import { EmergencyAlert } from "@/components/chat/EmergencyAlert";
import { Disclaimer } from "@/components/site/Disclaimer";
import { PageBody, PageHeader } from "@/components/site/PageHeader";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { useEmergencyNumber } from "@/hooks/use-emergency-number";
import { supabase } from "@/integrations/supabase/client";
import { prepareImage, uploadInjuryPhoto, type PreparedImage } from "@/lib/image";
import { runInjuryAssessment } from "@/lib/injury.functions";
import { screenText } from "@/lib/triage";

const TITLE = "AI Injury Photo Check — Medinexa AI";
const DESC = "Upload a photo of a wound, burn, swelling or skin change and get preliminary observations, urgency guidance and first-aid education.";

export const Route = createFileRoute("/injury-check")({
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
  component: InjuryCheckPage,
});

function InjuryCheckPage() {
  const { user, loading } = useAuth();
  const number = useEmergencyNumber();
  const queryClient = useQueryClient();
  const analyse = useServerFn(runInjuryAssessment);
  const fileRef = useRef<HTMLInputElement>(null);
  const [description, setDescription] = useState("");
  const [image, setImage] = useState<PreparedImage | null>(null);
  const [busy, setBusy] = useState(false);
  const [resultId, setResultId] = useState<string | null>(null);

  const emergency = screenText(description).level === "emergency";

  const { data: result } = useQuery({
    queryKey: ["assessment", resultId],
    enabled: Boolean(resultId),
    queryFn: async (): Promise<Assessment> => {
      const { data, error } = await supabase.from("assessments").select(ASSESSMENT_COLUMNS).eq("id", resultId ?? "").single();
      if (error) throw error;
      return data;
    },
  });

  async function pick(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    try {
      setImage(await prepareImage(file));
      setResultId(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "That photo could not be used.");
    }
    if (fileRef.current) fileRef.current.value = "";
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    if (!description.trim() && !image) return void toast.error("Describe the injury or add a photo.");
    setBusy(true);
    try {
      const imagePath = image ? await uploadInjuryPhoto(user.id, image.blob) : undefined;
      const res = await analyse({ data: { description: description.trim(), ...(image ? { imageDataUrl: image.dataUrl, imagePath } : {}) } });
      if (!res.ok) return void toast.error(res.error);
      setResultId(res.id);
      void queryClient.invalidateQueries({ queryKey: ["assessments"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "The check could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader eyebrow="Injury image analysis" title="Check an injury with a photo" description={DESC} />
      <PageBody>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <form onSubmit={submit} className="h-fit space-y-5 rounded-3xl border bg-card p-5 shadow-soft sm:p-6">
            <div>
              <p className="text-sm font-medium">Photo</p>
              <input ref={fileRef} id="injury-photo" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => void pick(e.target.files)} />
              {image ? (
                <div className="mt-2">
                  <img src={image.dataUrl} alt="Preview of the injury photo you chose" className="max-h-72 w-full rounded-2xl object-contain bg-muted" />
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Button type="button" variant="outline" className="h-11" onClick={() => fileRef.current?.click()}><RefreshCw aria-hidden="true" /> Replace</Button>
                    <Button type="button" variant="outline" className="h-11" onClick={() => setImage(null)}><Trash2 aria-hidden="true" /> Remove</Button>
                  </div>
                </div>
              ) : (
                <label htmlFor="injury-photo" className="mt-2 flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed p-8 text-center transition-colors hover:border-primary hover:bg-accent focus-within:border-primary">
                  <ImagePlus className="size-8 text-secondary" aria-hidden="true" />
                  <span className="font-medium">Upload or take a photo</span>
                  <span className="text-xs text-muted-foreground">JPG, PNG or WebP. Good light, close up, in focus.</span>
                </label>
              )}
            </div>
            <div>
              <Label htmlFor="injury-desc">What happened?</Label>
              <Textarea id="injury-desc" className="mt-1.5 min-h-28 rounded-2xl text-base" maxLength={2000} placeholder="e.g. Burned my hand on a hot pan an hour ago, it is red and painful" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            {emergency && <EmergencyAlert number={number} />}
            {loading ? null : user ? (
              <Button type="submit" variant="hero" className="h-12 w-full text-base" disabled={busy}>
                <Camera aria-hidden="true" /> {busy ? "Analysing… this can take a moment" : "Submit for analysis"}
              </Button>
            ) : (
              <Button asChild variant="hero" className="h-12 w-full text-base">
                <Link to="/auth" search={{ redirect: "/injury-check" }}>Sign in to analyse</Link>
              </Button>
            )}
            <p className="text-xs text-muted-foreground">Your photo is resized on your device, stored privately in your account and sent to an AI model for analysis.</p>
          </form>

          <section aria-live="polite" className="rounded-3xl border bg-card p-5 shadow-soft sm:p-6">
            <h2 className="text-xl font-semibold">Preliminary result</h2>
            {busy ? (
              <div className="mt-6 space-y-3" role="status">
                <p className="text-muted-foreground">Looking at what you sent…</p>
                {[0, 1, 2].map((i) => <div key={i} className="h-20 animate-pulse rounded-2xl bg-muted" />)}
              </div>
            ) : result ? (
              <div className="mt-4"><AssessmentView assessment={result} /></div>
            ) : (
              <div className="mt-4 space-y-4">
                <p className="text-muted-foreground">Your result appears here: possible observations, what cannot be determined from a photo, urgency, next steps and first-aid education.</p>
                <Disclaimer />
              </div>
            )}
          </section>
        </div>
      </PageBody>
    </>
  );
}
