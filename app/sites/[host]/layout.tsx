import { notFound } from "next/navigation";
import { resolveHost } from "@/lib/sites/public";

// A suspended site throws notFound() here, in the layout, so it is caught by
// app/sites/not-found.tsx ("This site is unavailable"). Unknown hosts and
// pages throw from the page and get the neutral app/sites/[host]/not-found.tsx.
export default async function HostLayout({ children, params }: LayoutProps<"/sites/[host]">) {
  const { host } = await params;
  const result = await resolveHost(decodeURIComponent(host));
  if (result.type === "suspended") notFound();
  return children;
}
