import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/lib/auth/actions";
import { getOverview } from "@/lib/dashboard/data";
import { displayFont } from "@/lib/fonts";
import logoLight from "@/components/marketing/assets/logo-light.png";
import { NavLink } from "./nav-link";
import { Icon, ICON } from "./site-ui";
import "./dashboard.css";

const SITES_ICON =
  "M3.75 5.25A1.5 1.5 0 0 1 5.25 3.75h13.5a1.5 1.5 0 0 1 1.5 1.5v13.5a1.5 1.5 0 0 1-1.5 1.5H5.25a1.5 1.5 0 0 1-1.5-1.5V5.25ZM3.75 8.25h16.5M6.75 6h.01M9 6h.01";

function initials(email: string) {
  return (email[0] ?? "?").toUpperCase();
}

function LogoutButton({ compact = false }: { compact?: boolean }) {
  return (
    <form action={signOut}>
      <button
        type="submit"
        aria-label="Log out"
        title="Log out"
        className={`flex items-center gap-2 rounded-lg text-sm font-semibold text-white/65 transition hover:bg-white/8 hover:text-white focus-visible:outline-2 focus-visible:outline-[#FF6301] ${compact ? "p-1.5" : "p-2"}`}
      >
        <Icon d={ICON.logout} className="size-5" />
      </button>
    </form>
  );
}

/** Plan usage and the signed-in user. Reads the session, so it streams in. */
async function SidebarAccount() {
  const { user, limits, sites } = await getOverview();
  const used = sites.length;
  const pct = Math.min(100, Math.round((used / limits.maxSites) * 100));
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold">{limits.name} plan</span>
          <span className="rounded-full bg-[#FF6301] px-2 py-0.5 text-[11px] font-bold text-[#011B52]">{limits.name.toUpperCase()}</span>
        </div>
        <p className="mt-2 text-xs text-white/65">
          {used} of {limits.maxSites} site{limits.maxSites === 1 ? "" : "s"} used
        </p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label="Sites used" aria-valuenow={used} aria-valuemin={0} aria-valuemax={limits.maxSites}>
          <div className="h-full rounded-full bg-gradient-to-r from-[#FF6301] to-[#ffb27f]" style={{ width: `${pct}%` }} />
        </div>
      </div>
      <div className="flex items-center gap-3 px-1">
        <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#FF6301] to-[#ff9a3c] text-sm font-bold text-[#011B52]">
          {initials(user.email)}
        </span>
        <div className="min-w-0 flex-1 truncate text-sm text-white/80" title={user.email}>
          {user.email}
        </div>
        <LogoutButton />
      </div>
    </div>
  );
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <div className={`crd-root ${displayFont.variable} flex min-h-full flex-1 bg-[#f4f6fb] text-[#011B52]`}>
      <a href="#main" className="sr-only z-50 rounded-lg bg-white px-4 py-2 font-semibold focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to content
      </a>

      <aside className="crd-sidebar sticky top-0 hidden h-dvh w-64 shrink-0 flex-col p-4 text-white lg:flex">
        <Link href="/dashboard" className="mb-8 px-2 pt-2">
          <Image src={logoLight} alt="ClickRockets" className="h-7 w-auto" priority />
        </Link>
        <nav aria-label="Main" className="flex flex-col gap-1">
          <NavLink href="/dashboard" icon={SITES_ICON} exactOrSites>
            Sites
          </NavLink>
          <NavLink href="/dashboard/account" icon={ICON.user}>
            Account
          </NavLink>
        </nav>
        <div className="mt-auto">
          <Suspense fallback={<div className="h-32 animate-pulse rounded-2xl bg-white/5" />}>
            <SidebarAccount />
          </Suspense>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="crd-sidebar flex items-center justify-between gap-3 px-4 py-3 text-white lg:hidden">
          <Link href="/dashboard">
            <Image src={logoLight} alt="ClickRockets" className="h-6 w-auto" priority />
          </Link>
          <nav aria-label="Main" className="flex items-center gap-1 text-sm font-semibold">
            <Link href="/dashboard" className="rounded-lg px-2.5 py-1.5 hover:bg-white/10">Sites</Link>
            <Link href="/dashboard/account" className="rounded-lg px-2.5 py-1.5 hover:bg-white/10">Account</Link>
            <LogoutButton compact />
          </nav>
        </header>

        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8 lg:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
