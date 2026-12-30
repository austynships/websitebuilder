import { publicEnv } from "@/lib/env/public";

/** The address a visitor types for a site host: https, or http on *.localhost in development. */
export function siteUrl(host: string, path = "/"): string {
  const isLocal = host === "localhost" || host.endsWith(".localhost");
  if (!isLocal) return `https://${host}${path === "/" ? "" : path}`;
  const port = publicEnv().NEXT_PUBLIC_APP_HOST.split(":")[1];
  return `http://${host}${port ? `:${port}` : ""}${path === "/" ? "" : path}`;
}
