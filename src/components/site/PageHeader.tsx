import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Standard page top: clears the fixed header and gives each inner page a consistent title block. */
export function PageHeader({
  eyebrow,
  title,
  description,
  children,
  tone = "default",
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  children?: ReactNode;
  tone?: "default" | "emergency";
}) {
  return (
    <div className={cn("bg-gradient-hero pb-8 pt-24 sm:pt-28", tone === "emergency" && "bg-emergency-soft bg-none")}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {eyebrow && (
          <p
            className={cn(
              "text-xs font-semibold uppercase tracking-[0.18em]",
              tone === "emergency" ? "text-destructive" : "text-secondary",
            )}
          >
            {eyebrow}
          </p>
        )}
        <h1 className="mt-2 text-balance text-3xl font-semibold sm:text-4xl lg:text-5xl">{title}</h1>
        {description && (
          <p className="mt-3 max-w-2xl text-pretty text-base text-muted-foreground sm:text-lg">{description}</p>
        )}
        {children && <div className="mt-6">{children}</div>}
      </div>
    </div>
  );
}

export function PageBody({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto max-w-7xl px-4 py-8 sm:px-6", className)}>{children}</div>;
}
