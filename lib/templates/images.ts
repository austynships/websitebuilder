import { templateImageFile } from "@/lib/images/url";

// Finding and swapping template photo references ("template:…") in page data.

/** Every distinct template photo a value refers to, anywhere inside it. */
export function templateImagesIn(value: unknown, found = new Set<string>()): Set<string> {
  if (templateImageFile(value)) found.add(value as string);
  else if (Array.isArray(value)) value.forEach((v) => templateImagesIn(v, found));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => templateImagesIn(v, found));
  return found;
}

/** A copy of value with each template photo swapped for its mapped path ("" if missing). */
export function replaceTemplateImages<T>(value: T, map: Map<string, string>): T {
  if (templateImageFile(value)) return (map.get(value as string) ?? "") as T;
  if (Array.isArray(value)) return value.map((v) => replaceTemplateImages(v, map)) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, replaceTemplateImages(v, map)])) as T;
  }
  return value;
}
