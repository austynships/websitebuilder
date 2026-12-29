"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useState, useTransition } from "react";
import { deleteSite, deleteSubmission, renameSite, saveTheme, setSubmissionRead, type ActionResult } from "@/lib/dashboard/actions";
import { AA_NORMAL, contrastRatio } from "@/lib/dashboard/contrast";
import type { DashboardSite, SitePage, Submission } from "@/lib/dashboard/data";
import { formatDateTime } from "@/lib/dashboard/format";
import { FONT_PAIRS, RADII, type Theme } from "@/lib/sites/theme";
import { DomainStatusText, Icon, ICON } from "./site-ui";

const TABS = [
  { id: "general", label: "General" },
  { id: "theme", label: "Theme" },
  { id: "pages", label: "Pages" },
  { id: "domain", label: "Domain" },
  { id: "submissions", label: "Enquiries" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const RADIUS_LABEL: Record<Theme["radius"], string> = { none: "Square", small: "Soft", large: "Round" };
const radiusPx = (r: Theme["radius"], large = 12) => (r === "none" ? 0 : r === "small" ? 4 : large);

type Props = {
  site: DashboardSite;
  pages: SitePage[];
  submissions: Submission[];
  sitesRoot: string;
  canUseCustomDomain: boolean;
};

export function SiteSettings({ site, pages, submissions: initialSubmissions, sitesRoot, canUseCustomDomain }: Props) {
  const id = useId();
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("general");
  const [toast, setToast] = useState<{ text: string; error?: boolean } | null>(null);
  const [theme, setTheme] = useState<Theme>(site.theme);
  const [savedTheme, setSavedTheme] = useState<Theme>(site.theme);
  const [submissions, setSubmissions] = useState(initialSubmissions);
  const [name, setName] = useState(site.name);
  const [deleteText, setDeleteText] = useState("");
  const [pending, startTransition] = useTransition();

  // Deep links like #submissions open that tab.
  useEffect(() => {
    const fromHash = () => {
      const h = window.location.hash.slice(1);
      if (TABS.some((t) => t.id === h)) setTab(h as TabId);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);

  // Keep the selected tab visible in the scrollable strip on small screens.
  useEffect(() => {
    document.getElementById(`${id}-tab-${tab}`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [id, tab]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  /** Runs a server action and shows its message. */
  function run(action: () => Promise<ActionResult>, onOk?: () => void) {
    startTransition(async () => {
      try {
        const result = await action();
        if (result.ok) {
          onOk?.();
          if (result.message) setToast({ text: result.message });
          router.refresh();
        } else {
          setToast({ text: result.message, error: true });
        }
      } catch (err) {
        // redirect() from an action surfaces here as a navigation; let Next handle it.
        if (err && typeof err === "object" && "digest" in err && String((err as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")) throw err;
        setToast({ text: "Something went wrong. Please try again.", error: true });
      }
    });
  }

  function selectTab(next: TabId) {
    setTab(next);
    history.replaceState(null, "", `#${next}`);
  }

  function onTabKey(e: React.KeyboardEvent, index: number) {
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = TABS[(index + dir + TABS.length) % TABS.length];
    selectTab(next.id);
    document.getElementById(`${id}-tab-${next.id}`)?.focus();
  }

  const btnTextContrast = contrastRatio("#ffffff", theme.primaryColor);
  const headingContrast = contrastRatio(theme.primaryColor, theme.backgroundColor);
  const unread = submissions.filter((s) => !s.read).length;
  const themeChanged = JSON.stringify(theme) !== JSON.stringify(savedTheme);
  const domain = site.primaryDomain;

  const card = "rounded-3xl border border-[#011B52]/8 bg-white p-6 shadow-sm sm:p-8";
  const input =
    "mt-1.5 w-full rounded-xl border border-[#011B52]/15 px-4 py-3 outline-none transition focus:border-[#FF6301] focus:ring-4 focus:ring-[#FF6301]/15";
  const primaryBtn =
    "inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF6301] px-5 py-2.5 text-sm font-bold text-[#011B52] shadow-md shadow-[#FF6301]/25 transition hover:bg-[#ff7a26] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#011B52] disabled:cursor-not-allowed disabled:opacity-50";
  const ghostBtn =
    "inline-flex items-center justify-center gap-2 rounded-xl border border-[#011B52]/12 px-4 py-2.5 text-sm font-semibold transition hover:border-[#FF6301] hover:text-[#d14f00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6301] disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <div>
      <div role="tablist" aria-label="Site settings" className="flex gap-1 overflow-x-auto rounded-2xl bg-white p-1.5 shadow-sm ring-1 ring-[#011B52]/8">
        {TABS.map((t, i) => (
          <button
            key={t.id}
            id={`${id}-tab-${t.id}`}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            aria-controls={`${id}-panel`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => selectTab(t.id)}
            onKeyDown={(e) => onTabKey(e, i)}
            className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6301] ${
              tab === t.id ? "bg-[#011B52] text-white shadow" : "text-[#011B52]/65 hover:bg-[#011B52]/5 hover:text-[#011B52]"
            }`}
          >
            {t.label}
            {t.id === "submissions" && unread > 0 && <span className="rounded-full bg-[#FF6301] px-1.5 text-[11px] font-bold text-[#011B52]">{unread}</span>}
          </button>
        ))}
      </div>

      <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${tab}`} className="mt-6 space-y-6">
        {tab === "general" && (
          <>
            <form
              className={card}
              onSubmit={(e) => {
                e.preventDefault();
                run(() => renameSite(site.id, name));
              }}
            >
              <h2 className="crd-display text-xl font-bold">Site details</h2>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor={`${id}-name`} className="text-sm font-semibold">
                    Business name
                  </label>
                  <input id={`${id}-name`} value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required className={input} />
                </div>
                <div>
                  <span className="text-sm font-semibold">Free address</span>
                  <div className="mt-1.5 flex items-center rounded-xl border border-[#011B52]/10 bg-[#f4f6fb] px-4 py-3 text-[#011B52]/70">
                    {site.subdomain}.{sitesRoot}
                  </div>
                  <p className="mt-1.5 text-xs text-[#011B52]/55">Your free address can&apos;t be changed.</p>
                </div>
              </div>
              <div className="mt-6 flex justify-end">
                <button type="submit" disabled={pending || name.trim() === site.name || !name.trim()} className={primaryBtn}>
                  {pending ? "Saving…" : "Save changes"}
                </button>
              </div>
            </form>

            <section className="rounded-3xl border border-red-200 bg-red-50/60 p-6 sm:p-8" aria-labelledby={`${id}-danger`}>
              <h2 id={`${id}-danger`} className="crd-display text-xl font-bold text-red-800">
                Delete this site
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-red-900/80">
                This permanently deletes {site.name}, its pages and enquiries, and disconnects any custom domain. It can&apos;t be undone.
              </p>
              <label htmlFor={`${id}-confirm`} className="mt-5 block text-sm font-semibold text-red-900">
                Type <span className="rounded bg-white px-1.5 py-0.5 font-mono">{site.subdomain}</span> to confirm
              </label>
              <div className="mt-1.5 flex flex-col gap-3 sm:flex-row">
                <input
                  id={`${id}-confirm`}
                  value={deleteText}
                  onChange={(e) => setDeleteText(e.target.value)}
                  autoComplete="off"
                  className="w-full rounded-xl border border-red-300 bg-white px-4 py-2.5 outline-none focus:ring-4 focus:ring-red-200 sm:max-w-xs"
                />
                <button
                  type="button"
                  disabled={deleteText !== site.subdomain || pending}
                  onClick={() => run(() => deleteSite(site.id, deleteText))}
                  className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {pending ? "Deleting…" : "Delete site"}
                </button>
              </div>
            </section>
          </>
        )}

        {tab === "theme" && (
          <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
            <form
              className={card}
              onSubmit={(e) => {
                e.preventDefault();
                run(() => saveTheme(site.id, theme), () => setSavedTheme(theme));
              }}
            >
              <h2 className="crd-display text-xl font-bold">Theme</h2>
              <p className="mt-1 text-sm text-[#011B52]/60">Applies to every page of your site. Changes go live when you publish.</p>

              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                {(
                  [
                    ["primaryColor", "Primary colour"],
                    ["backgroundColor", "Background colour"],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <label htmlFor={`${id}-${key}`} className="text-sm font-semibold">
                      {label}
                    </label>
                    <div className="mt-1.5 flex items-center gap-3 rounded-xl border border-[#011B52]/15 p-2 focus-within:border-[#FF6301] focus-within:ring-4 focus-within:ring-[#FF6301]/15">
                      <input
                        id={`${id}-${key}`}
                        type="color"
                        value={theme[key]}
                        onChange={(e) => setTheme((t) => ({ ...t, [key]: e.target.value }))}
                        className="size-10 cursor-pointer rounded-lg border-0 bg-transparent p-0"
                      />
                      <span className="font-mono text-sm uppercase">{theme[key]}</span>
                    </div>
                  </div>
                ))}
              </div>

              {[
                { ratio: btnTextContrast, text: "White button text on your primary colour" },
                { ratio: headingContrast, text: "Primary-coloured headings on your background" },
              ]
                .filter((c) => c.ratio !== null && c.ratio < AA_NORMAL)
                .map((c) => (
                  <p key={c.text} role="alert" className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
                    <span aria-hidden="true">⚠️</span>
                    <span>
                      <strong>Hard to read:</strong> {c.text} has a contrast of {c.ratio!.toFixed(1)}:1. Aim for at least {AA_NORMAL}:1.
                    </span>
                  </p>
                ))}

              <fieldset className="mt-6">
                <legend className="text-sm font-semibold">Font pair</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {FONT_PAIRS.map((f) => (
                    <label key={f} className="cursor-pointer">
                      <input type="radio" name="font" value={f} checked={theme.fontPair === f} onChange={() => setTheme((t) => ({ ...t, fontPair: f }))} className="peer sr-only" />
                      <span className="block rounded-xl border border-[#011B52]/12 px-4 py-2 text-sm font-semibold transition peer-checked:border-[#FF6301] peer-checked:bg-[#FF6301]/10 peer-focus-visible:ring-4 peer-focus-visible:ring-[#FF6301]/30">
                        {f}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset className="mt-6">
                <legend className="text-sm font-semibold">Corners</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {RADII.map((r) => (
                    <label key={r} className="cursor-pointer">
                      <input type="radio" name="radius" value={r} checked={theme.radius === r} onChange={() => setTheme((t) => ({ ...t, radius: r }))} className="peer sr-only" />
                      <span className="flex items-center gap-2 rounded-xl border border-[#011B52]/12 px-4 py-2 text-sm font-semibold transition peer-checked:border-[#FF6301] peer-checked:bg-[#FF6301]/10 peer-focus-visible:ring-4 peer-focus-visible:ring-[#FF6301]/30">
                        <span aria-hidden="true" className="size-4 border-2 border-current" style={{ borderRadius: radiusPx(r, 8) }} />
                        {RADIUS_LABEL[r]}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="mt-8 flex justify-end gap-3">
                <button type="button" disabled={!themeChanged || pending} onClick={() => setTheme(savedTheme)} className={ghostBtn}>
                  Reset
                </button>
                <button type="submit" disabled={!themeChanged || pending} className={primaryBtn}>
                  {pending ? "Saving…" : "Save theme"}
                </button>
              </div>
            </form>

            <div className="lg:sticky lg:top-6 lg:self-start">
              <p className="mb-2 text-sm font-semibold text-[#011B52]/60">Live preview</p>
              <div aria-hidden="true" className="overflow-hidden rounded-3xl shadow-xl ring-1 ring-[#011B52]/10" style={{ background: theme.backgroundColor }}>
                <div className="flex items-center justify-between px-5 py-3 text-xs font-semibold text-white" style={{ background: theme.primaryColor }}>
                  <span>{name || site.name}</span>
                  <span className="opacity-80">Menu</span>
                </div>
                <div className="p-5">
                  <div className="crd-display text-2xl font-extrabold leading-tight" style={{ color: theme.primaryColor }}>
                    Friendly, reliable service you can count on.
                  </div>
                  <p className="mt-2 text-sm text-slate-600">Sample text to preview your theme.</p>
                  <span className="mt-4 inline-block px-4 py-2 text-sm font-bold text-white" style={{ background: theme.primaryColor, borderRadius: radiusPx(theme.radius) }}>
                    Get a free quote
                  </span>
                  <div className="mt-5 grid grid-cols-2 gap-2">
                    {["Repairs", "Installs"].map((s) => (
                      <div key={s} className="bg-white p-3 text-xs font-semibold text-slate-700 shadow-sm" style={{ borderRadius: radiusPx(theme.radius) }}>
                        {s}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === "pages" && (
          <section className={card} aria-labelledby={`${id}-pages`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 id={`${id}-pages`} className="crd-display text-xl font-bold">
                  Pages
                </h2>
                <p className="mt-1 text-sm text-[#011B52]/60">Add, rename and reorder pages in the editor.</p>
              </div>
              <span aria-disabled="true" title="The editor arrives in the next milestone" className={`${ghostBtn} cursor-not-allowed opacity-60`}>
                <Icon d={ICON.pencil} className="size-4" />
                Open editor
              </span>
            </div>
            {pages.length === 0 ? (
              <p className="mt-6 rounded-2xl bg-[#f4f6fb] p-6 text-center text-[#011B52]/60">No pages yet.</p>
            ) : (
              <ul className="mt-6 divide-y divide-[#011B52]/8 rounded-2xl ring-1 ring-[#011B52]/8">
                {pages.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-4 px-4 py-3.5">
                    <span className="flex items-center gap-3">
                      <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-xl bg-[#011B52]/5 text-[#011B52]/70">
                        <Icon d="M7.5 3.75h6l4.5 4.5v12H7.5a1.5 1.5 0 0 1-1.5-1.5V5.25a1.5 1.5 0 0 1 1.5-1.5Zm6 0v4.5H18" className="size-4" />
                      </span>
                      <span>
                        <span className="block font-semibold">{p.title || "Untitled"}</span>
                        <span className="block font-mono text-xs text-[#011B52]/55">{p.path}</span>
                      </span>
                    </span>
                    {p.path === "/" && <span className="rounded-full bg-[#011B52]/6 px-2.5 py-1 text-xs font-semibold text-[#011B52]/70">Home page</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {tab === "domain" && (
          <section className={card} aria-labelledby={`${id}-domain`}>
            <h2 id={`${id}-domain`} className="crd-display text-xl font-bold">
              Custom domain
            </h2>
            <p className="mt-1 text-sm text-[#011B52]/60">
              Your site is always available at{" "}
              <strong>
                {site.subdomain}.{sitesRoot}
              </strong>
              .
            </p>

            {domain ? (
              <div className="mt-6 space-y-5">
                <div className="rounded-2xl bg-[#f4f6fb] px-5 py-4">
                  <div className="font-semibold">{domain.hostname}</div>
                  <DomainStatusText status={domain.status} />
                  {domain.lastError && <p className="mt-1 text-sm text-red-700">{domain.lastError}</p>}
                </div>
                {domain.status !== "active" && domain.records.length > 0 && (
                  <div>
                    <p className="text-sm text-[#011B52]/75">
                      Add these records where you bought your domain. Remove any other A, AAAA or CNAME records for the same names, but{" "}
                      <strong>leave MX and email TXT records alone</strong>. DNS changes can take up to 48 hours.
                    </p>
                    <div className="mt-4 overflow-x-auto rounded-2xl ring-1 ring-[#011B52]/10">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-[#f4f6fb] text-xs uppercase tracking-wide text-[#011B52]/60">
                          <tr>
                            <th scope="col" className="px-4 py-3">Type</th>
                            <th scope="col" className="px-4 py-3">Name</th>
                            <th scope="col" className="px-4 py-3">Value</th>
                            <th scope="col" className="px-4 py-3"><span className="sr-only">Copy</span></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#011B52]/8 font-mono">
                          {domain.records.map((r) => (
                            <tr key={`${r.type}-${r.name}-${r.value}`}>
                              <td className="px-4 py-3 font-semibold">{r.type}</td>
                              <td className="px-4 py-3">{r.name}</td>
                              <td className="break-all px-4 py-3">{r.value}</td>
                              <td className="px-4 py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => {
                                    void navigator.clipboard?.writeText(r.value);
                                    setToast({ text: "Copied." });
                                  }}
                                  className="rounded-lg px-2.5 py-1 font-sans text-xs font-semibold text-[#d14f00] hover:bg-[#FF6301]/10 focus-visible:outline-2 focus-visible:outline-[#FF6301]"
                                >
                                  Copy
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-6 rounded-2xl bg-[#FF6301]/8 p-5 ring-1 ring-[#FF6301]/25">
                <p className="font-semibold">{canUseCustomDomain ? "Connect your own domain" : "Custom domains are included with Pro"}</p>
                <p className="mt-1 text-sm text-[#011B52]/70">
                  {canUseCustomDomain
                    ? "Connecting a domain from here is coming soon, with step-by-step DNS instructions."
                    : "Upgrade to Pro to use a domain like yourbusiness.com. Your free address keeps working either way."}
                </p>
              </div>
            )}
          </section>
        )}

        {tab === "submissions" && (
          <section className={card} aria-labelledby={`${id}-subs`}>
            <h2 id={`${id}-subs`} className="crd-display text-xl font-bold">
              Enquiries
            </h2>
            <p className="mt-1 text-sm text-[#011B52]/60">Messages sent through your contact forms.</p>
            {submissions.length === 0 ? (
              <div className="mt-6 rounded-2xl bg-[#f4f6fb] p-8 text-center text-[#011B52]/60">
                No enquiries yet. Once your site is live, messages from your contact form appear here.
              </div>
            ) : (
              <ul className="mt-6 space-y-3">
                {submissions.map((m) => (
                  <li key={m.id} className={`rounded-2xl p-5 ring-1 ${m.read ? "bg-white ring-[#011B52]/8" : "bg-[#FF6301]/5 ring-[#FF6301]/25"}`}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 font-semibold">
                          {m.name}
                          {!m.read && <span className="rounded-full bg-[#FF6301] px-2 py-0.5 text-[10px] font-bold uppercase text-[#011B52]">New</span>}
                        </div>
                        {m.email && <div className="text-sm text-[#011B52]/60">{m.email}</div>}
                      </div>
                      <div className="text-xs text-[#011B52]/50">
                        {formatDateTime(m.createdAt)} · {m.pagePath}
                      </div>
                    </div>
                    {m.message && <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{m.message}</p>}
                    {m.extra.length > 0 && (
                      <dl className="mt-3 grid gap-1 text-sm sm:grid-cols-[auto_1fr] sm:gap-x-4">
                        {m.extra.map(([k, v]) => (
                          <div key={k} className="contents">
                            <dt className="font-semibold text-[#011B52]/60">{k}</dt>
                            <dd className="break-words">{v}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => run(() => setSubmissionRead(m.id, !m.read), () => setSubmissions((all) => all.map((x) => (x.id === m.id ? { ...x, read: !x.read } : x))))}
                        className={ghostBtn}
                      >
                        Mark as {m.read ? "unread" : "read"}
                      </button>
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => run(() => deleteSubmission(m.id), () => setSubmissions((all) => all.filter((x) => x.id !== m.id)))}
                        className={`${ghostBtn} text-red-700 hover:border-red-400 hover:text-red-700`}
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>

      {toast && (
        <div
          role={toast.error ? "alert" : "status"}
          className={`crd-toast fixed bottom-6 left-1/2 z-50 w-[min(28rem,calc(100vw-2rem))] -translate-x-1/2 rounded-2xl px-5 py-4 text-sm font-medium text-white shadow-2xl ${toast.error ? "bg-red-700" : "bg-[#011B52]"}`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
