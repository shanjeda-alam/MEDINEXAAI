import { Link } from "@tanstack/react-router";
import { Logo } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="mt-20 bg-gradient-deep text-primary-foreground">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo className="[&_.text-gradient]:text-cyan [&_.text-gradient]:bg-none" />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-primary-foreground/75">
            Your AI healthcare companion for preliminary guidance, hospital discovery and doctor
            appointments in Bangladesh.
          </p>
        </div>
        <FooterCol
          title="Care"
          links={[
            { to: "/assistant", label: "AI Assistant" },
            { to: "/injury-check", label: "Injury photo check" },
            { to: "/emergency", label: "Emergency help" },
            { to: "/telehealth", label: "Telehealth" },
          ]}
        />
        <FooterCol
          title="Find"
          links={[
            { to: "/hospitals", label: "Hospitals" },
            { to: "/doctors", label: "Doctors" },
            { to: "/book", label: "Book an appointment" },
          ]}
        />
        <FooterCol
          title="Medinexa"
          links={[
            { to: "/about", label: "About" },
            { to: "/safety", label: "Privacy & medical disclaimer" },
            { to: "/auth", label: "Login" },
          ]}
        />
      </div>
      <div className="border-t border-primary-foreground/15">
        <p className="mx-auto max-w-7xl px-4 py-5 text-xs leading-relaxed text-primary-foreground/65 sm:px-6">
          Medinexa AI provides preliminary, educational information and is not a medical device. It
          does not diagnose or treat. In an emergency call 999 (Bangladesh) or your local emergency
          number. © {new Date().getFullYear()} Medinexa AI.
        </p>
      </div>
    </footer>
  );
}

type FooterLink = {
  to: "/assistant" | "/injury-check" | "/emergency" | "/telehealth" | "/hospitals" | "/doctors" | "/book" | "/about" | "/safety" | "/auth";
  label: string;
};

function FooterCol({ title, links }: { title: string; links: FooterLink[] }) {
  return (
    <nav aria-label={title}>
      <h2 className="text-sm font-semibold uppercase tracking-wider text-cyan">{title}</h2>
      <ul className="mt-4 space-y-2.5 text-sm">
        {links.map((l) => (
          <li key={l.to}>
            <Link to={l.to} className="text-primary-foreground/80 hover:text-primary-foreground hover:underline">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
