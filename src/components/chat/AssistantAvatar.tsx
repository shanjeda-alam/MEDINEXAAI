import { cn } from "@/lib/utils";

/** The assistant's identity mark: the Medinexa medical cross inside an orbiting ring. */
export function AssistantAvatar({ size = "md", pulse = false }: { size?: "sm" | "md" | "lg"; pulse?: boolean }) {
  const box = size === "lg" ? "size-20" : size === "sm" ? "size-8" : "size-10";
  const icon = size === "lg" ? "size-9" : size === "sm" ? "size-4" : "size-5";
  return (
    <span className={cn("relative inline-flex shrink-0 items-center justify-center", box, size === "lg" && "animate-float")} aria-hidden="true">
      {pulse && <span className="absolute inset-0 rounded-full bg-cyan/50 animate-pulse-ring" />}
      <span className="absolute inset-0 rounded-full bg-gradient-primary shadow-glow" />
      <span className="absolute inset-[3px] rounded-full border border-dashed border-primary-foreground/50" />
      <svg viewBox="0 0 24 24" className={cn("relative fill-primary-foreground", icon)}>
        <path d="M9.5 3h5v6.5H21v5h-6.5V21h-5v-6.5H3v-5h6.5z" />
      </svg>
    </span>
  );
}
