"use client";

import { useEffect, useId, useState } from "react";
import { AA_NORMAL, contrastRatio } from "@/lib/dashboard/contrast";
import { formatDateTime, type SampleSite } from "@/lib/dashboard/sample-data";
import { DomainStatusText, Icon, ICON } from "./site-ui";

const TABS = [
  { id: "general", label: "General" },
  { id: "theme", label: "Theme" },
  { id: "pages", label: "Pages" },
  { id: "domain", label: "Domain" },
  { id: "submissions", label: "Enquiries" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const FONT_PAIRS = ["Modern", "Classic", "Friendly", "Bold", "Elegant"] as const;
const RADII = [
  { id: "none", label: "Square" },
  { id: "small", label: "Soft" },
  { id: "large", label: "Round" },
] as const;

type Props = { site: SampleSite; sitesRoot: string; canUseCustomDomain: boolean };

export function SiteSettings({ site, sitesRoot, canUseCustomDomain }: Props) {
  const id = useId();
  const [tab, setTab] = useState<TabId>("general");
  const [toast, setToast] = useState<string | null>(null);
  const [theme, setTheme] = useState(site.theme);
  const [submissions, setSubmissions] = useState(site.submissions);
  const [deleteText, setDeleteText] = useState("");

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
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const preview = () => setToast("Preview only: changes aren't saved yet.");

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

  const card = "rounded-3xl border border-[#011B52]/8 bg-white p-6 shadow-sm sm:p-8";
  const input =
    "mt-1.5 w-full rounded-xl border border-[#011B52]/15 px-4 py-3 outline-none transition focus:border-[#FF6301] focus:ring-4 focus:ring-[#FF6301]/15";
  const primaryBtn =
    "inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF6301] px-5 py-2.5 text-sm font-bold text-[#011B52] shadow-md shadow-[#FF6301]/25 transition hover:bg-[#ff7a26] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#011B52] disabled:cursor-not-allowed disabled:opacity-50";
  const ghostBtn =
    "inline-flex items-center justify-center gap-2 rounded-xl border border-[#011B52]/12 px-4 py-2.5 text-sm font-semibold transition hover:border-[#FF6301] hover:text-[#d14f00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6301]";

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
            {t.id === "submissions" && unread > 0 && (
              <span className="rounded-full bg-[#FF6301] px-1.5 text-[11px] font-bold text-[#011B52]">{unread}</span>
            )}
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
                preview();
              }}
            >
              <h2 className="crd-display text-xl font-bold">Site details</h2>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor={`${id}-name`} className="text-sm font-semibold">
                    Business name
                  </label>
                  <input id={`${id}-name`} defaultValue={site.name} maxLength={100} required className={input} />
                </div>
                <div>
                  <label htmlFor={`${id}-sub`} className="text-sm font-semibold">
                    Free address
                  </label>
                  <div className="mt-1.5 flex items-center rounded-xl border border-[#011B52]/10 bg-[#f4f6fb] px-4 py-3 text-[#011B52]/70">
                    <span id={`${id}-sub`}>
                      {site.subdomain}.{sitesRoot}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#011B52]/55">Your free address can&apos;t be changed after the site is created.</p>
                </div>
              </div>
              <div className="mt-6 flex justify-end">
                <button type="submit" className={primaryBtn}>
                  Save changes
                </button>
              </div>
            </form>

            <section className="rounded-3xl border border-red-200 bg-red-50/60 p-6 sm:p-8" aria-labelledby={`${id}-danger`}>
              <h2 id={`${id}-danger`} className="crd-display text-xl font-bold text-red-800">
                Delete this site
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-red-900/80">
                This permanently deletes {site.name}, its pages, images and enquiries, and disconnects any custom domain. It can&apos;t be undone.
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
                  disabled={deleteText !== site.subdomain}
                  onClick={preview}
                  className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Delete site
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
                preview();
              }}
            >
              <h2 className="crd-display text-xl font-bold">Theme</h2>
              <p className="mt-1 text-sm text-[#011B52]/60">Applies to every page of your site.</p>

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
                    <label key={r.id} className="cursor-pointer">
                      <input type="radio" name="radius" value={r.id} checked={theme.radius === r.id} onChange={() => setTheme((t) => ({ ...t, radius: r.id }))} className="peer sr-only" />
                      <span className="flex items-center gap-2 rounded-xl border border-[#011B52]/12 px-4 py-2 text-sm font-semibold transition peer-checked:border-[#FF6301] peer-checked:bg-[#FF6301]/10 peer-focus-visible:ring-4 peer-focus-visible:ring-[#FF6301]/30">
                        <span aria-hidden="true" className="size-4 border-2 border-current" style={{ borderRadius: r.id === "none" ? 0 : r.id === "small" ? 3 : 8 }} />
                        {r.label}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="mt-8 flex justify-end gap-3">
                <button type="button" onClick={() => setTheme(site.theme)} className={ghostBtn}>
                  Reset
                </button>
                <button type="submit" className={primaryBtn}>
                  Save theme
                </button>
              </div>
            </form>

            <div className="lg:sticky lg:top-6 lg:self-start">
              <p className="mb-2 text-sm font-semibold text-[#011B52]/60">Live preview</p>
              <div aria-hidden="true" className="overflow-hidden rounded-3xl shadow-xl ring-1 ring-[#011B52]/10" style={{ background: theme.backgroundColor }}>
                <div className="flex items-center justify-between px-5 py-3 text-xs font-semibold text-white" style={{ background: theme.primaryColor }}>
                  <span>{site.name}</span>
                  <span className="opacity-80">Menu</span>
                </div>
                <div className="p-5">
                  <div className="crd-display text-2xl font-extrabold leading-tight" style={{ color: theme.primaryColor }}>
                    Friendly, reliable service you can count on.
                  </div>
                  <p className="mt-2 text-sm text-slate-600">Serving the local area for over 10 years.</p>
                  <span
                    className="mt-4 inline-block px-4 py-2 text-sm font-bold text-white"
                    style={{ background: theme.primaryColor, borderRadius: theme.radius === "none" ? 0 : theme.radius === "small" ? 4 : 12 }}
                  >
                    Get a free quote
                  </span>
                  <div className="mt-5 grid grid-cols-2 gap-2">
                    {["Repairs", "Installs"].map((s) => (
                      <div key={s} className="bg-white p-3 text-xs font-semibold text-slate-700 shadow-sm" style={{ borderRadius: theme.radius === "none" ? 0 : theme.radius === "small" ? 4 : 12 }}>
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
            <ul className="mt-6 divide-y divide-[#011B52]/8 rounded-2xl ring-1 ring-[#011B52]/8">
              {site.pages.map((p) => (
                <li key={p.path} className="flex items-center justify-between gap-4 px-4 py-3.5">
                  <span className="flex items-center gap-3">
                    <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-xl bg-[#011B52]/5 text-[#011B52]/70">
                      <Icon d="M7.5 3.75h6l4.5 4.5v12H7.5a1.5 1.5 0 0 1-1.5-1.5V5.25a1.5 1.5 0 0 1 1.5-1.5Zm6 0v4.5H18" className="size-4" />
                    </span>
                    <span>
                      <span className="block font-semibold">{p.title}</span>
                      <span className="block font-mono text-xs text-[#011B52]/55">{p.path}</span>
                    </span>
                  </span>
                  {p.path === "/" && <span className="rounded-full bg-[#011B52]/6 px-2.5 py-1 text-xs font-semibold text-[#011B52]/70">Home page</span>}
                </li>
              ))}
            </ul>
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
              . Connect a domain you own to use it instead.
            </p>

            {!canUseCustomDomain ? (
              <div className="mt-6 rounded-2xl bg-[#FF6301]/8 p-5 ring-1 ring-[#FF6301]/25">
                <p className="font-semibold">Custom domains are included with Pro.</p>
              </div>
            ) : site.customDomain ? (
              <div className="mt-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#f4f6fb] px-5 py-4">
                  <div>
                    <div className="font-semibold">{site.customDomain.hostname}</div>
                    <DomainStatusText status={site.customDomain.status} />
                  </div>
                  <div className="flex gap-2">
                    {site.customDomain.status !== "active" && (
                      <button type="button" onClick={preview} className={ghostBtn}>
                        Check now
                      </button>
                    )}
                    <button type="button" onClick={preview} className={`${ghostBtn} text-red-700 hover:border-red-400 hover:text-red-700`}>
                      Remove
                    </button>
                  </div>
                </div>
                {site.customDomain.status !== "active" && (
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
                          {[
                            { type: "A", name: "@", value: "192.0.2.10" },
                            { type: "CNAME", name: "www", value: "sample-target.example.net" },
                          ].map((r) => (
                            <tr key={r.type}>
                              <td className="px-4 py-3 font-semibold">{r.type}</td>
                              <td className="px-4 py-3">{r.name}</td>
                              <td className="px-4 py-3">{r.value}</td>
                              <td className="px-4 py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => {
                                    void navigator.clipboard?.writeText(r.value);
                                    setToast(`Copied ${r.value}`);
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
                    <p className="mt-2 text-xs text-[#011B52]/50">Sample values. Real records come from our hosting provider when you connect a domain.</p>
                  </div>
                )}
              </div>
            ) : (
              <form
                className="mt-6 flex flex-col gap-3 sm:flex-row"
                onSubmit={(e) => {
                  e.preventDefault();
                  preview();
                }}
              >
                <label htmlFor={`${id}-newdomain`} className="sr-only">
                  Domain
                </label>
                <input id={`${id}-newdomain`} placeholder="yourbusiness.com" required className={`${input} mt-0 sm:max-w-sm`} />
                <button type="submit" className={primaryBtn}>
                  Connect domain
                </button>
              </form>
            )}
          </section>
        )}

        {tab === "submissions" && (
          <section className={card} aria-labelledby={`${id}-subs`}>
            <h2 id={`${id}-subs`} className="crd-display text-xl font-bold">
              Enquiries
            </h2>
            <p className="mt-1 text-sm text-[#011B52]/60">Messages sent through your contact forms. We also email each one to you.</p>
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
                        <div className="text-sm text-[#011B52]/60">{m.email}</div>
                      </div>
                      <div className="text-xs text-[#011B52]/50">{formatDateTime(m.receivedAt)}</div>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed">{m.message}</p>
                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        onClick={() => setSubmissions((all) => all.map((x) => (x.id === m.id ? { ...x, read: !x.read } : x)))}
                        className={ghostBtn}
                      >
                        Mark as {m.read ? "unread" : "read"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSubmissions((all) => all.filter((x) => x.id !== m.id));
                          setToast("Enquiry removed from this preview.");
                        }}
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
        <div role="status" className="crd-toast fixed bottom-6 left-1/2 z-50 w-[min(28rem,calc(100vw-2rem))] -translate-x-1/2 rounded-2xl bg-[#011B52] px-5 py-4 text-sm font-medium text-white shadow-2xl">
          {toast}
        </div>
      )}
    </div>
  );
}
