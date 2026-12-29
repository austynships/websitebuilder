import type { DashboardSite, DomainStatus } from "@/lib/dashboard/data";
import type { Theme } from "@/lib/sites/theme";

/** A miniature, decorative render of the site using its theme colours. */
export function SiteThumbnail({ name, theme, className = "" }: { name: string; theme: Theme; className?: string }) {
  const { primaryColor: p, backgroundColor: bg, radius } = theme;
  const r = radius === "none" ? "0px" : radius === "small" ? "3px" : "8px";
  return (
    <div aria-hidden="true" className={`overflow-hidden ${className}`} style={{ background: bg }}>
      <div className="flex items-center justify-between px-3 py-2" style={{ background: p }}>
        <span className="h-1.5 w-14 rounded-full bg-white/80" />
        <span className="flex gap-1.5">
          <span className="h-1 w-5 rounded-full bg-white/60" />
          <span className="h-1 w-5 rounded-full bg-white/60" />
          <span className="h-1 w-5 rounded-full bg-white/60" />
        </span>
      </div>
      <div className="px-3 pb-3 pt-4" style={{ background: `linear-gradient(180deg, ${p}22, transparent)` }}>
        <div className="crd-display truncate text-[13px] font-bold leading-tight" style={{ color: p }}>
          {name}
        </div>
        <div className="mt-1.5 h-1 w-3/4 rounded-full" style={{ background: `${p}33` }} />
        <div className="mt-1 h-1 w-1/2 rounded-full" style={{ background: `${p}33` }} />
        <div className="mt-2.5 h-3.5 w-14" style={{ background: p, borderRadius: r }} />
        <div className="mt-3 grid grid-cols-3 gap-1.5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-7 bg-white shadow-sm" style={{ borderRadius: r }} />
          ))}
        </div>
      </div>
    </div>
  );
}

const SITE_STATUS = {
  published: { label: "Live", cls: "bg-emerald-50 text-emerald-700 ring-emerald-600/20", dot: "bg-emerald-500" },
  draft: { label: "Draft", cls: "bg-slate-100 text-slate-700 ring-slate-500/20", dot: "bg-slate-400" },
  suspended: { label: "Suspended", cls: "bg-red-50 text-red-700 ring-red-600/20", dot: "bg-red-500" },
} as const;

export function StatusBadge({ status }: { status: DashboardSite["status"] }) {
  const s = SITE_STATUS[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${s.cls}`}>
      <span className={`size-1.5 rounded-full ${s.dot}`} aria-hidden="true" />
      {s.label}
    </span>
  );
}

const DOMAIN_STATUS: Record<DomainStatus, { label: string; cls: string }> = {
  active: { label: "Connected", cls: "text-emerald-700" },
  pending_verification: { label: "Verifying", cls: "text-amber-700" },
  pending_dns: { label: "Waiting for DNS", cls: "text-amber-700" },
  error: { label: "Needs attention", cls: "text-red-700" },
  disabled: { label: "Disabled", cls: "text-slate-500" },
};

export function DomainStatusText({ status }: { status: DomainStatus }) {
  const s = DOMAIN_STATUS[status];
  return <span className={`text-xs font-semibold ${s.cls}`}>{s.label}</span>;
}

export function Icon({ d, className = "size-5" }: { d: string; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d={d} />
    </svg>
  );
}

export const ICON = {
  plus: "M12 4.5v15m7.5-7.5h-15",
  globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 0c2.5 2.4 3.75 5.4 3.75 9s-1.25 6.6-3.75 9m0-18C9.5 5.4 8.25 8.4 8.25 12s1.25 6.6 3.75 9M3.5 9h17M3.5 15h17",
  inbox: "M3.75 13.5h4.5l1.5 2.25h4.5l1.5-2.25h4.5M3.75 13.5V18a1.5 1.5 0 0 0 1.5 1.5h13.5a1.5 1.5 0 0 0 1.5-1.5v-4.5M3.75 13.5 6 5.25h12l2.25 8.25",
  rocket: "M15.6 14.4a6 6 0 0 1-5.8 6.3v-4.8m5.8-1.5a14.9 14.9 0 0 0 6.2-12.2A14.9 14.9 0 0 0 9.6 8.4m6 6a14.9 14.9 0 0 1-5.9 1.5M9.6 8.4a6 6 0 0 0-6.3 5.8h4.8m1.5-5.8a14.9 14.9 0 0 0-1.5 5.8m1.6 1.6a15 15 0 0 1-1.6-1.6",
  cog: "M10.3 4.3c.4-1.7 2.9-1.7 3.4 0a1.7 1.7 0 0 0 2.6 1.1c1.5-.9 3.3.8 2.4 2.4a1.7 1.7 0 0 0 1 2.5c1.8.5 1.8 2.9 0 3.4a1.7 1.7 0 0 0-1 2.6c.9 1.5-.9 3.3-2.4 2.4a1.7 1.7 0 0 0-2.6 1c-.5 1.8-2.9 1.8-3.4 0a1.7 1.7 0 0 0-2.5-1c-1.6.9-3.3-.9-2.4-2.4a1.7 1.7 0 0 0-1.1-2.6c-1.7-.5-1.7-2.9 0-3.4a1.7 1.7 0 0 0 1.1-2.5c-.9-1.6.8-3.3 2.4-2.4a1.7 1.7 0 0 0 2.5-1.1ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  pencil: "m16.9 4.5 2.6 2.6M18.2 3.2l-9.8 9.8-.9 3.5 3.5-.9 9.8-9.8a1.8 1.8 0 0 0-2.6-2.6ZM19.5 14v4.5a1.5 1.5 0 0 1-1.5 1.5H5.5A1.5 1.5 0 0 1 4 18.5V6a1.5 1.5 0 0 1 1.5-1.5H10",
  arrowLeft: "M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18",
  check: "m4.5 12.75 6 6 9-13.5",
  x: "M6 18 18 6M6 6l12 12",
  user: "M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.5 20.1a7.5 7.5 0 0 1 15 0A17.9 17.9 0 0 1 12 21.75c-2.7 0-5.2-.6-7.5-1.65Z",
  logout: "M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9",
};
