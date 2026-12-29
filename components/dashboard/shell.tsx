import Image from "next/image";
import Link from "next/link";
import { displayFont } from "@/lib/fonts";
import { PLANS } from "@/lib/plans";
import { SAMPLE_SITES, SAMPLE_USER } from "@/lib/dashboard/sample-data";
import logoLight from "@/components/marketing/assets/logo-light.png";
import { NavLink } from "./nav-link";
import "./dashboard.css";

export const ICONS = {
  sites: "M3.75 5.25A1.5 1.5 0 0 1 5.25 3.75h13.5a1.5 1.5 0 0 1 1.5 1.5v13.5a1.5 1.5 0 0 1-1.5 1.5H5.25a1.5 1.5 0 0 1-1.5-1.5V5.25ZM3.75 8.25h16.5M6.75 6h.01M9 6h.01",
};

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const plan = PLANS[SAMPLE_USER.plan];
  const used = SAMPLE_SITES.length;
  const pct = Math.min(100, Math.round((used / plan.maxSites) * 100));

  return (
    <div className={`crd-root ${displayFont.variable} flex min-h-full flex-1 bg-[#f4f6fb] text-[#011B52]`}>
      <a href="#main" className="sr-only z-50 rounded-lg bg-white px-4 py-2 font-semibold focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to content
      </a>

      {/* Sidebar (desktop) */}
      <aside className="crd-sidebar sticky top-0 hidden h-dvh w-64 shrink-0 flex-col p-4 text-white lg:flex">
        <Link href="/dashboard" className="mb-8 px-2 pt-2">
          <Image src={logoLight} alt="ClickRockets" className="h-7 w-auto" priority />
        </Link>
        <nav aria-label="Main" className="flex flex-col gap-1">
          <NavLink href="/dashboard" icon={ICONS.sites}>
            Sites
          </NavLink>
        </nav>

        <div className="mt-auto space-y-4">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold">{plan.name} plan</span>
              <span className="rounded-full bg-[#FF6301] px-2 py-0.5 text-[11px] font-bold text-[#011B52]">{plan.name.toUpperCase()}</span>
            </div>
            <p className="mt-2 text-xs text-white/65">
              {used} of {plan.maxSites} sites used
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label="Sites used" aria-valuenow={used} aria-valuemin={0} aria-valuemax={plan.maxSites}>
              <div className="h-full rounded-full bg-gradient-to-r from-[#FF6301] to-[#ffb27f]" style={{ width: `${pct}%` }} />
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl px-2 py-1">
            <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#FF6301] to-[#ff9a3c] text-sm font-bold text-[#011B52]">
              {initials(SAMPLE_USER.name)}
            </span>
            <div className="min-w-0 text-sm">
              <div className="truncate font-semibold">{SAMPLE_USER.name}</div>
              <div className="truncate text-xs text-white/55">{SAMPLE_USER.email}</div>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar (mobile) */}
        <header className="crd-sidebar flex items-center justify-between px-4 py-3 text-white lg:hidden">
          <Link href="/dashboard">
            <Image src={logoLight} alt="ClickRockets" className="h-6 w-auto" priority />
          </Link>
          <span aria-label={SAMPLE_USER.name} className="flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-[#FF6301] to-[#ff9a3c] text-xs font-bold text-[#011B52]">
            {initials(SAMPLE_USER.name)}
          </span>
        </header>

        <div role="note" className="flex items-center justify-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-900">
          <span aria-hidden="true">🧪</span>
          Preview with sample data. Nothing here is saved yet; sign-in and real data come next.
        </div>

        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8 lg:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
