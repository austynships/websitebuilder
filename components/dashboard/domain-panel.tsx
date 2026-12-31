"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { checkDomainsAction, connectDomainAction, removeDomainAction, type DomainActionResult } from "@/lib/domains/actions";
import { nextCheckDelay, pendingRecords, type DomainView } from "@/lib/domains/view";
import { DomainStatusText } from "./site-ui";

// The Domain tab (PRD 8.9): connect a domain, show the DNS records to add,
// check status automatically while the page is open, and disconnect.

type Props = {
  siteId: string;
  subdomainHost: string;
  initialDomains: DomainView[];
  canUseCustomDomain: boolean;
};

const PROVIDERS: { name: string; steps: string[] }[] = [
  {
    name: "GoDaddy",
    steps: [
      "Sign in to GoDaddy and open your Domain Portfolio.",
      "Select your domain, then open the DNS tab.",
      "Click Add New Record, choose the Type, and paste the Name and Value from the table above. Leave TTL as it is.",
      "Save. If GoDaddy shows an existing A record named @ (often “Parked”), edit or delete it so only our record is left.",
    ],
  },
  {
    name: "Namecheap",
    steps: [
      "Sign in to Namecheap and open Domain List, then click Manage next to your domain.",
      "Open the Advanced DNS tab. Your nameservers must be Namecheap BasicDNS for these records to work.",
      "Under Host Records, click Add New Record, choose the Type, and paste the Name into Host and the Value into Value / Target.",
      "Click the green check to save. Remove any URL Redirect or parking record for the same host.",
    ],
  },
  {
    name: "Cloudflare",
    steps: [
      "Sign in to Cloudflare, select your domain, and open DNS → Records.",
      "Click Add record, choose the Type, and paste the Name and the Value (Content or Target).",
      "Turn the orange cloud off so Proxy status reads DNS only. This matters: we can't set up the secure (https) certificate through Cloudflare's proxy.",
      "Save, and delete any other A, AAAA or CNAME record with the same name.",
    ],
  },
  {
    name: "Squarespace",
    steps: [
      "Sign in to Squarespace and open Domains, then click your domain.",
      "Open DNS (DNS Settings) and scroll to Custom records.",
      "Click Add record, choose the Type, and paste the Name into Host and the Value into Data.",
      "Save. If Squarespace Defaults records point the same name at Squarespace, delete those website records (not the email ones).",
    ],
  },
];

const btn =
  "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50";
const primaryBtn = `${btn} bg-[#FF6301] font-bold text-[#011B52] shadow-md shadow-[#FF6301]/25 hover:bg-[#ff7a26] focus-visible:outline-[#011B52]`;
const ghostBtn = `${btn} border border-[#011B52]/12 hover:border-[#FF6301] hover:text-[#d14f00] focus-visible:outline-[#FF6301]`;

function timeAgo(iso: string | null, now: number): string {
  if (!iso) return "not yet";
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 10) return "just now";
  if (s < 60) return `${s} seconds ago`;
  const m = Math.round(s / 60);
  return m < 60 ? `${m} minute${m === 1 ? "" : "s"} ago` : `${Math.round(m / 60)} hour(s) ago`;
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={`Copy ${label}`}
      onClick={() => {
        void navigator.clipboard?.writeText(value).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      }}
      className="ml-2 shrink-0 rounded-lg px-2 py-1 font-sans text-xs font-semibold text-[#d14f00] hover:bg-[#FF6301]/10 focus-visible:outline-2 focus-visible:outline-[#FF6301]"
    >
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

export function DomainPanel({ siteId, subdomainHost, initialDomains, canUseCustomDomain }: Props) {
  const [domains, setDomains] = useState(initialDomains);
  const [input, setInput] = useState("");
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [checking, setChecking] = useState(false);
  const [pending, startTransition] = useTransition();
  const [now, setNow] = useState(() => Date.now());
  const checks = useRef(0);

  const primary = domains.find((d) => d.role === "primary") ?? null;
  const redirects = domains.filter((d) => d.role === "redirect");
  const records = pendingRecords(domains);
  const waiting = domains.some((d) => d.status !== "active" && d.status !== "disabled");
  const lastChecked = domains.map((d) => d.lastCheckedAt).filter(Boolean).sort().at(-1) ?? null;

  const apply = useCallback((result: DomainActionResult, quiet = false) => {
    if (result.domains) setDomains(result.domains);
    if (!result.ok) setMessage({ text: result.message, error: true });
    else if (!quiet) setMessage(result.message ? { text: result.message } : null);
  }, []);

  const check = useCallback(
    async (quiet: boolean) => {
      setChecking(true);
      try {
        apply(await checkDomainsAction(siteId), quiet);
      } catch {
        if (!quiet) setMessage({ text: "Couldn't check right now. Please try again.", error: true });
      } finally {
        setChecking(false);
        setNow(Date.now());
      }
    },
    [apply, siteId],
  );

  // Automatic checks while the page is open and visible: every 10 seconds, slowing down over time.
  useEffect(() => {
    if (!waiting) return;
    let timer: ReturnType<typeof setTimeout>;
    let cancelled = false;
    const schedule = () => {
      timer = setTimeout(async () => {
        if (cancelled) return;
        if (document.visibilityState === "visible") {
          await check(true);
          checks.current += 1;
        }
        if (!cancelled) schedule();
      }, nextCheckDelay(checks.current) * 1000);
    };
    schedule();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [waiting, check]);

  // Keeps "last checked" fresh.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(t);
  }, []);

  function connect(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    startTransition(async () => {
      try {
        const result = await connectDomainAction(siteId, input);
        apply(result);
        if (result.ok) {
          setInput("");
          checks.current = 0;
        }
      } catch {
        setMessage({ text: "Something went wrong. Please try again.", error: true });
      }
    });
  }

  function remove() {
    if (!primary) return;
    setMessage(null);
    startTransition(async () => {
      try {
        apply(await removeDomainAction(siteId, primary.hostname));
        setConfirmRemove(false);
      } catch {
        setMessage({ text: "Something went wrong. Please try again.", error: true });
      }
    });
  }

  const status = message && (
    <p role={message.error ? "alert" : "status"} className={`rounded-2xl px-4 py-3 text-sm ${message.error ? "bg-red-50 text-red-900 ring-1 ring-red-200" : "bg-emerald-50 text-emerald-900 ring-1 ring-emerald-200"}`}>
      {message.text}
    </p>
  );

  if (!primary) {
    if (!canUseCustomDomain) {
      return (
        <div className="mt-6 rounded-2xl bg-[#FF6301]/8 p-5 ring-1 ring-[#FF6301]/25">
          <p className="font-semibold">Custom domains are included with Pro</p>
          <p className="mt-1 text-sm text-[#011B52]/70">Upgrade to Pro to use a domain like yourbusiness.com. Your free address keeps working either way.</p>
          <Link href="/dashboard/account#billing" className={`${primaryBtn} mt-4`}>
            See Pro
          </Link>
        </div>
      );
    }
    return (
      <form onSubmit={connect} className="mt-6 space-y-4">
        <div>
          <label htmlFor={`domain-${siteId}`} className="text-sm font-semibold">
            Your domain
          </label>
          <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
            <input
              id={`domain-${siteId}`}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="yourbusiness.com"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              required
              maxLength={253}
              aria-describedby={`domain-${siteId}-hint`}
              className="w-full rounded-xl border border-[#011B52]/15 px-4 py-3 outline-none transition focus:border-[#FF6301] focus:ring-4 focus:ring-[#FF6301]/15"
            />
            <button type="submit" disabled={pending || !input.trim()} className={`${primaryBtn} whitespace-nowrap`}>
              {pending ? "Connecting…" : "Connect domain"}
            </button>
          </div>
          <p id={`domain-${siteId}-hint`} className="mt-2 text-sm text-[#011B52]/60">
            Use a domain you already own. Type it without https:// — for example <strong>yourbusiness.com</strong>. We&apos;ll set up{" "}
            <strong>www</strong> too and show you exactly what to change.
          </p>
        </div>
        {status}
      </form>
    );
  }

  const allActive = !waiting && primary.status === "active";
  const disabled = primary.status === "disabled";
  const graceEnds = primary.disableAfter ? new Date(primary.disableAfter) : null;

  return (
    <div className="mt-6 space-y-6">
      <ul className="space-y-2">
        {[primary, ...redirects].map((d) => (
          <li key={d.hostname} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#f4f6fb] px-5 py-4">
            <div>
              <div className="font-semibold">{d.hostname}</div>
              <div className="text-xs text-[#011B52]/55">{d.role === "primary" ? "Main address" : `Sends visitors to ${primary.hostname}`}</div>
            </div>
            <DomainStatusText status={d.status} />
          </li>
        ))}
      </ul>

      {graceEnds && !disabled && (
        <p role="status" className="rounded-2xl bg-amber-50 px-5 py-4 text-sm text-amber-950 ring-1 ring-amber-200">
          Your Pro plan has ended. This domain keeps working until{" "}
          <strong>{graceEnds.toLocaleDateString(undefined, { month: "long", day: "numeric" })}</strong>, then visitors go to {subdomainHost}.{" "}
          <Link href="/dashboard/account#billing" className="font-semibold underline">
            Upgrade to keep it
          </Link>
          .
        </p>
      )}

      {disabled ? (
        <p className="rounded-2xl bg-[#f4f6fb] px-5 py-4 text-sm text-[#011B52]/80">
          {primary.lastError ?? "This domain is disconnected."} Your site is still live at <strong>{subdomainHost}</strong>.
        </p>
      ) : allActive ? (
        <p className="rounded-2xl bg-emerald-50 px-5 py-4 text-sm text-emerald-900 ring-1 ring-emerald-200">
          All set. Your site is live at{" "}
          <a href={`https://${primary.hostname}`} target="_blank" rel="noopener" className="font-semibold underline">
            {primary.hostname}
          </a>
          , and {subdomainHost} now sends visitors there.
        </p>
      ) : (
        <>
          {records.length > 0 && (
            <div>
              <h3 className="font-bold">Step 1: Add these records</h3>
              <p className="mt-1 text-sm text-[#011B52]/75">
                Sign in where you bought <strong>{primary.hostname}</strong> (your domain company) and open its DNS settings. Add each record below.
              </p>
              <div className="mt-4 overflow-x-auto rounded-2xl ring-1 ring-[#011B52]/10">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#f4f6fb] text-xs uppercase tracking-wide text-[#011B52]/60">
                    <tr>
                      <th scope="col" className="px-4 py-3">Type</th>
                      <th scope="col" className="px-4 py-3">Name / Host</th>
                      <th scope="col" className="px-4 py-3">Value / Points to</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#011B52]/8 font-mono">
                    {records.map((r) => (
                      <tr key={`${r.type}-${r.name}-${r.value}`}>
                        <td className="px-4 py-3 font-semibold">{r.type}</td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center">
                            {r.name}
                            <CopyButton value={r.name} label={`${r.type} name`} />
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center break-all">
                            {r.value}
                            <CopyButton value={r.value} label={`${r.type} value`} />
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-xs text-[#011B52]/55">
                “@” means the domain itself. Some companies want it left blank or want the full name ({primary.hostname}) instead.
              </p>
            </div>
          )}

          <div className="rounded-2xl bg-amber-50 px-5 py-4 text-sm text-amber-950 ring-1 ring-amber-200">
            <p className="font-semibold">Step 2: Remove old website records</p>
            <p className="mt-1">
              Delete any other <strong>A</strong>, <strong>AAAA</strong> or <strong>CNAME</strong> records with the same names as above — they point at
              your old website or a parking page. <strong>Leave MX records and email TXT records alone</strong>, or your email will stop working.
            </p>
          </div>

          <div>
            <h3 className="font-bold">Step-by-step for your domain company</h3>
            <div className="mt-2 divide-y divide-[#011B52]/8 rounded-2xl ring-1 ring-[#011B52]/10">
              {PROVIDERS.map((p) => (
                <details key={p.name} className="group px-5 py-3">
                  <summary className="cursor-pointer font-semibold marker:text-[#d14f00]">{p.name}</summary>
                  <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-[#011B52]/80">
                    {p.steps.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ol>
                </details>
              ))}
            </div>
            <p className="mt-2 text-xs text-[#011B52]/55">Using another company? The steps are similar: look for “DNS”, “DNS records” or “Advanced DNS”.</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-[#f4f6fb] px-5 py-4">
            <div className="min-w-0 flex-1 text-sm" aria-live="polite">
              <p className="font-semibold">Step 3: Wait for it to connect</p>
              <p className="text-[#011B52]/70">
                {checking ? "Checking now…" : `We check automatically while this page is open. Last checked ${timeAgo(lastChecked, now)}.`} Changes
                usually show within an hour but can take up to 48 hours.
              </p>
              {primary.lastError && primary.status !== "active" && <p className="mt-1 text-[#011B52]/60">Latest result: {primary.lastError}</p>}
            </div>
            <button type="button" onClick={() => void check(false)} disabled={checking || pending} className={ghostBtn}>
              Check now
            </button>
          </div>
        </>
      )}

      {status}

      <div className="border-t border-[#011B52]/8 pt-5">
        {confirmRemove ? (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span>
              Disconnect {primary.hostname}? Visitors will use {subdomainHost} again.
            </span>
            <button type="button" onClick={remove} disabled={pending} className={`${btn} bg-red-700 text-white hover:bg-red-800 focus-visible:outline-red-700`}>
              {pending ? "Removing…" : "Yes, disconnect"}
            </button>
            <button type="button" onClick={() => setConfirmRemove(false)} disabled={pending} className={ghostBtn}>
              Cancel
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirmRemove(true)} className="text-sm font-semibold text-[#011B52]/60 underline hover:text-red-700">
            Disconnect this domain
          </button>
        )}
      </div>
    </div>
  );
}
