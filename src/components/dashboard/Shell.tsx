import type { LucideIcon } from "lucide-react";
import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type TabDef = { id: string; label: string; icon: LucideIcon; badge?: number };

/** Dashboard frame: a side menu on large screens that becomes a swipeable tab strip on phones. */
export function DashboardShell({
  eyebrow,
  title,
  subtitle,
  tabs,
  active,
  onChange,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  tabs: TabDef[];
  active: string;
  onChange: (id: string) => void;
  children: ReactNode;
}) {
  return (
    <div className="bg-gradient-hero pb-10 pt-24 sm:pt-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-secondary">{eyebrow}</p>
        <h1 className="mt-1 text-balance text-3xl font-semibold sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1 text-muted-foreground">{subtitle}</p>}
        <div className="mt-6 grid gap-5 lg:grid-cols-[230px_minmax(0,1fr)]">
          <nav aria-label="Dashboard sections" className="glass -mx-4 flex gap-1 overflow-x-auto rounded-none p-2 sm:mx-0 sm:rounded-3xl lg:sticky lg:top-24 lg:h-fit lg:flex-col">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onChange(t.id)}
                aria-current={active === t.id ? "page" : undefined}
                className={cn(
                  "relative flex shrink-0 items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                  active === t.id ? "text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                )}
              >
                {active === t.id && <motion.span layoutId={`tab-${eyebrow}`} className="absolute inset-0 rounded-2xl bg-gradient-primary shadow-glow" transition={{ type: "spring", duration: 0.4 }} />}
                <t.icon className="relative size-4" aria-hidden="true" />
                <span className="relative whitespace-nowrap">{t.label}</span>
                {t.badge ? <span className={cn("relative ml-auto rounded-full px-1.5 text-xs font-semibold", active === t.id ? "bg-primary-foreground/25" : "bg-destructive text-destructive-foreground")}>{t.badge}</span> : null}
              </button>
            ))}
          </nav>
          <motion.div key={active} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="min-w-0 space-y-5">
            {children}
          </motion.div>
        </div>
      </div>
    </div>
  );
}

export function Panel({ title, action, children, className }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-3xl border bg-card p-5 shadow-soft sm:p-6", className)}>
      {(title || action) && (
        <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          {title && <h2 className="truncate text-lg font-semibold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, icon: Icon, tone }: { label: string; value: ReactNode; icon: LucideIcon; tone?: "danger" | "warn" | undefined }) {
  return (
    <div className="tilt-card rounded-3xl border bg-card p-5 shadow-soft">
      <span className={cn("flex size-10 items-center justify-center rounded-2xl", tone === "danger" ? "bg-emergency-soft text-destructive" : tone === "warn" ? "bg-warning-soft text-warning-foreground" : "bg-accent text-primary")}>
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <p className="mt-3 font-display text-3xl font-semibold">{value}</p>
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

export function Empty({ title, hint, children }: { title: string; hint?: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed p-8 text-center">
      <p className="font-medium">{title}</p>
      {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
      {children && <div className="mt-4 flex justify-center">{children}</div>}
    </div>
  );
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">{label}</span>
      {[0, 1, 2].map((i) => <div key={i} className="h-16 animate-pulse rounded-2xl bg-muted" />)}
    </div>
  );
}

export function ErrorNote({ error }: { error: unknown }) {
  return (
    <p role="alert" className="rounded-2xl border border-destructive/40 bg-emergency-soft p-4 text-sm text-destructive">
      {error instanceof Error ? error.message : "This could not be loaded. Please refresh."}
    </p>
  );
}
