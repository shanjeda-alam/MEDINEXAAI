import { lazy, Suspense, useEffect, useRef, useState } from "react";
import poster from "@/assets/hero-holo-poster.jpg.asset.json";

const HeroScene = lazy(() => import("./HeroScene"));

/** Static, lightweight stand-in shown while the 3D scene loads, and whenever 3D is not suitable. */
function StaticVisual() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="relative aspect-square w-[72%] max-w-sm">
        <img
          src={poster.url}
          alt=""
          width={1376}
          height={768}
          fetchPriority="high"
          className="size-full rounded-full object-cover opacity-80 shadow-elevated"
        />
        <span className="absolute inset-0 rounded-full ring-1 ring-cyan/60" />
        <span className="absolute -inset-5 rounded-full border border-dashed border-secondary/40" />
        <span className="absolute left-1/2 top-1/2 flex size-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-3xl bg-card/90 shadow-glow animate-float">
          <svg viewBox="0 0 24 24" className="size-10 fill-primary" aria-hidden="true">
            <path d="M9.5 3h5v6.5H21v5h-6.5V21h-5v-6.5H3v-5h6.5z" />
          </svg>
        </span>
      </div>
    </div>
  );
}

type Mode = "pending" | "3d" | "static";

/**
 * 3D hero: loads Three.js only in the browser, only when WebGL works and the visitor has not asked
 * for reduced motion, and stops rendering while scrolled out of view.
 */
export function Hero3D() {
  const ref = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>("pending");
  const [compact, setCompact] = useState(false);
  const [active, setActive] = useState(true);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let webgl = false;
    try {
      const c = document.createElement("canvas");
      webgl = Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
    } catch {
      webgl = false;
    }
    setCompact(window.innerWidth < 768);
    setMode(!reduce && webgl ? "3d" : "static");
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setActive(Boolean(e?.isIntersecting)));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className="relative size-full" data-hero-visual={mode}>
      <div className="pointer-events-none absolute inset-[12%] rounded-full bg-cyan/25 blur-3xl" />
      {mode === "3d" ? (
        <Suspense fallback={<StaticVisual />}>
          <HeroScene compact={compact} active={active} />
        </Suspense>
      ) : (
        <StaticVisual />
      )}
    </div>
  );
}
