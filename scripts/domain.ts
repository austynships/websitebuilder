// Domain command-line tool for Milestone 1.
//   pnpm domain add <hostname> <site-subdomain>
//   pnpm domain check <hostname>
//   pnpm domain remove <hostname>
// The live site picks up changes within 60 seconds (cache revalidation).
import { connectDomain, disconnectDomain, refreshDomain, type DomainRow } from "@/lib/domains/service";
import { supabaseAdmin } from "@/lib/supabase/admin";

function print(row: DomainRow) {
  console.log(`\n${row.hostname}  [${row.role}]  status: ${row.status}`);
  if (row.last_error) console.log(`  note: ${row.last_error}`);
  if (row.status !== "active" && row.dns_records.length) {
    console.log("  Add these DNS records at your DNS provider:");
    for (const r of row.dns_records) {
      console.log(`    ${r.type.padEnd(5)} name: ${r.name.padEnd(12)} value: ${r.value}   (${r.purpose})`);
    }
  }
}

async function siteIdFor(subdomain: string): Promise<string> {
  const { data, error } = await supabaseAdmin().from("sites").select("id").eq("subdomain", subdomain).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error(`No site with subdomain "${subdomain}".`);
  return data.id as string;
}

async function main() {
  const [command, hostname, subdomain] = process.argv.slice(2);
  switch (command) {
    case "add": {
      if (!hostname || !subdomain) throw new Error("Usage: pnpm domain add <hostname> <site-subdomain>");
      const rows = await connectDomain(await siteIdFor(subdomain), hostname);
      rows.forEach(print);
      break;
    }
    case "check": {
      if (!hostname) throw new Error("Usage: pnpm domain check <hostname>");
      print(await refreshDomain(hostname));
      break;
    }
    case "remove": {
      if (!hostname) throw new Error("Usage: pnpm domain remove <hostname>");
      const removed = await disconnectDomain(hostname);
      console.log(`Detached from Vercel and deleted: ${removed.join(", ")}`);
      break;
    }
    default:
      throw new Error("Usage: pnpm domain <add|check|remove> <hostname> [site-subdomain]");
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
