// What the dashboard shows about a custom domain. Shared by server and client code.

export type DomainStatus = "pending_verification" | "pending_dns" | "active" | "error" | "disabled";
export type DnsRecordView = { type: string; name: string; value: string; purpose: "verification" | "routing" };

export type DomainView = {
  hostname: string;
  role: "primary" | "redirect";
  status: DomainStatus;
  records: DnsRecordView[];
  lastError: string | null;
  lastCheckedAt: string | null;
  /** Set while Pro has ended: the domain is disconnected after this time. */
  disableAfter: string | null;
};

export function toRecords(value: unknown): DnsRecordView[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((r): r is Record<string, unknown> => !!r && typeof r === "object")
    .map((r) => ({
      type: String(r.type ?? ""),
      name: String(r.name ?? ""),
      value: String(r.value ?? ""),
      purpose: r.purpose === "verification" ? ("verification" as const) : ("routing" as const),
    }))
    .filter((r) => r.type && r.value);
}

export function toDomainView(row: {
  hostname: string;
  role: string;
  status: DomainStatus;
  dns_records: unknown;
  last_error: string | null;
  last_checked_at?: string | null;
  disable_after?: string | null;
}): DomainView {
  return {
    hostname: row.hostname,
    role: row.role === "redirect" ? "redirect" : "primary",
    status: row.status,
    records: toRecords(row.dns_records),
    lastError: row.last_error,
    lastCheckedAt: row.last_checked_at ?? null,
    disableAfter: row.disable_after ?? null,
  };
}

/** Records the customer still has to add: those of every domain that isn't connected yet. */
export function pendingRecords(domains: DomainView[]): DnsRecordView[] {
  const seen = new Set<string>();
  const out: DnsRecordView[] = [];
  for (const d of domains) {
    if (d.status === "active" || d.status === "disabled") continue;
    for (const r of d.records) {
      const key = `${r.type}|${r.name}|${r.value}`;
      if (!seen.has(key)) {
        seen.add(key);
        out.push(r);
      }
    }
  }
  // Verification (TXT) first: Vercel needs it before routing works.
  return out.sort((a, b) => (a.purpose === b.purpose ? 0 : a.purpose === "verification" ? -1 : 1));
}

/** Seconds until the next automatic check: every 10 seconds at first, then slower. */
export function nextCheckDelay(checksSoFar: number): number {
  if (checksSoFar < 18) return 10; // first 3 minutes
  if (checksSoFar < 38) return 30; // next 10 minutes
  return 120;
}
