import "server-only";
import { VercelCore } from "@vercel/sdk/core.js";
import { domainsGetDomainConfig } from "@vercel/sdk/funcs/domainsGetDomainConfig.js";
import { projectsAddProjectDomain } from "@vercel/sdk/funcs/projectsAddProjectDomain.js";
import { projectsGetProjectDomain } from "@vercel/sdk/funcs/projectsGetProjectDomain.js";
import { projectsRemoveProjectDomain } from "@vercel/sdk/funcs/projectsRemoveProjectDomain.js";
import { projectsVerifyProjectDomain } from "@vercel/sdk/funcs/projectsVerifyProjectDomain.js";
import { requireEnv } from "@/lib/env/server";

// The only module allowed to call Vercel. Everything else goes through
// add, getStatus, verify and remove.

export type DnsRecord = {
  type: string; // "TXT" | "A" | "CNAME", as Vercel returns them
  /** Record name relative to the root domain, as most DNS providers expect ("@" for the root). */
  name: string;
  /** Fully qualified record name. */
  fqdn: string;
  value: string;
  purpose: "verification" | "routing";
};

export type ProviderDomain = {
  hostname: string;
  apexName: string;
  verified: boolean;
  redirect: string | null;
};

export type ProviderStatus = ProviderDomain & {
  /** True while DNS doesn't point at Vercel or a certificate can't be issued yet. */
  misconfigured: boolean;
  records: DnsRecord[];
};

export class DomainProviderError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
    readonly code: string | null,
  ) {
    super(message);
    this.name = "DomainProviderError";
  }
}

let core: VercelCore | undefined;

function client() {
  const env = requireEnv("VERCEL_TOKEN", "VERCEL_PROJECT_ID");
  core ??= new VercelCore({ bearerToken: env.VERCEL_TOKEN });
  return { core, idOrName: env.VERCEL_PROJECT_ID, teamId: process.env.VERCEL_TEAM_ID || undefined };
}

type SdkResult<T> = { ok: true; value: T } | { ok: false; error: unknown };

function toError(error: unknown, action: string): DomainProviderError {
  const status = typeof error === "object" && error && "statusCode" in error ? Number(error.statusCode) : null;
  let code: string | null = null;
  let message = error instanceof Error ? error.message : String(error);
  const body = typeof error === "object" && error && "body" in error ? String(error.body) : "";
  try {
    const parsed = JSON.parse(body) as { error?: { code?: string; message?: string } };
    code = parsed.error?.code ?? null;
    message = parsed.error?.message ?? message;
  } catch {
    // Not JSON: keep the SDK's message.
  }
  return new DomainProviderError(`Vercel ${action} failed: ${message}`, status, code);
}

function unwrap<T>(result: SdkResult<T>, action: string): T {
  if (!result.ok) throw toError(result.error, action);
  return result.value;
}

function relativeName(fqdn: string, apexName: string): string {
  if (fqdn === apexName) return "@";
  return fqdn.endsWith(`.${apexName}`) ? fqdn.slice(0, -(apexName.length + 1)) : fqdn;
}

function toDomain(d: { name: string; apexName: string; verified: boolean; redirect?: string | null }): ProviderDomain {
  return { hostname: d.name, apexName: d.apexName, verified: d.verified, redirect: d.redirect ?? null };
}

/**
 * Adds a domain to the Vercel project. Pass `redirectTo` to make Vercel
 * redirect it (e.g. www to the root). Adding a domain that is already on the
 * project returns its current state.
 */
export async function add(hostname: string, options: { redirectTo?: string } = {}): Promise<ProviderDomain> {
  const { core, idOrName, teamId } = client();
  const result = await projectsAddProjectDomain(core, {
    idOrName,
    teamId,
    requestBody: {
      name: hostname,
      ...(options.redirectTo ? { redirect: options.redirectTo, redirectStatusCode: 308 as const } : {}),
    },
  });
  if (!result.ok) {
    const error = toError(result.error, "add domain");
    if (error.status === 409) {
      const existing = await getProjectDomain(hostname);
      if (existing) return existing;
    }
    throw error;
  }
  return toDomain(result.value);
}

async function getProjectDomain(hostname: string): Promise<ProviderDomain | null> {
  const { core, idOrName, teamId } = client();
  const result = await projectsGetProjectDomain(core, { idOrName, teamId, domain: hostname });
  if (!result.ok) {
    const error = toError(result.error, "get domain");
    if (error.status === 404) return null;
    throw error;
  }
  return toDomain(result.value);
}

/**
 * Current state of a domain on the project, with the DNS records the customer
 * needs: the TXT verification record while unverified, and the rank-1
 * recommended A (root) or CNAME (subdomain) record. Returns null if the domain
 * is not on the project.
 */
export async function getStatus(hostname: string): Promise<ProviderStatus | null> {
  const { core, idOrName, teamId } = client();
  const domainResult = await projectsGetProjectDomain(core, { idOrName, teamId, domain: hostname });
  if (!domainResult.ok) {
    const error = toError(domainResult.error, "get domain");
    if (error.status === 404) return null;
    throw error;
  }
  const domain = domainResult.value;
  const config = unwrap(
    await domainsGetDomainConfig(core, { domain: hostname, projectIdOrName: idOrName, teamId }),
    "get domain config",
  );

  const records: DnsRecord[] = [];
  if (!domain.verified) {
    for (const v of domain.verification ?? []) {
      records.push({
        type: v.type,
        name: relativeName(v.domain, domain.apexName),
        fqdn: v.domain,
        value: v.value,
        purpose: "verification",
      });
    }
  }

  const byRank = <T extends { rank: number }>(items: T[]) => [...items].sort((a, b) => a.rank - b.rank)[0];
  if (hostname === domain.apexName) {
    const best = byRank(config.recommendedIPv4 ?? []);
    const ip = best?.value[0];
    if (ip) records.push({ type: "A", name: "@", fqdn: hostname, value: ip, purpose: "routing" });
  } else {
    const best = byRank(config.recommendedCNAME ?? []);
    if (best?.value) {
      records.push({
        type: "CNAME",
        name: relativeName(hostname, domain.apexName),
        fqdn: hostname,
        value: best.value,
        purpose: "routing",
      });
    }
  }

  return { ...toDomain(domain), misconfigured: config.misconfigured, records };
}

/** Asks Vercel to check the TXT verification record. */
export async function verify(hostname: string): Promise<{ verified: boolean; error: string | null }> {
  const { core, idOrName, teamId } = client();
  const result = await projectsVerifyProjectDomain(core, { idOrName, teamId, domain: hostname });
  if (result.ok) return { verified: result.value.verified, error: null };
  const error = toError(result.error, "verify domain");
  // 400 means the verification record isn't there yet: not a failure of ours.
  if (error.status === 400) return { verified: false, error: error.code ?? error.message };
  throw error;
}

/** Detaches a domain from the project. Succeeds if it was already gone. */
export async function remove(hostname: string): Promise<void> {
  const { core, idOrName, teamId } = client();
  const result = await projectsRemoveProjectDomain(core, { idOrName, teamId, domain: hostname });
  if (result.ok) return;
  const error = toError(result.error, "remove domain");
  if (error.status === 404) return;
  throw error;
}
