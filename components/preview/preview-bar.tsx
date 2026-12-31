"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent, ReactNode } from "react";

type Props = {
  siteId: string;
  siteName: string;
  pageId: string | null;
  path: string;
  pages: { id: string; path: string; title: string }[];
  children: ReactNode;
};

/**
 * Keeps clicks on a site's own links ("/about", "/#contact") inside a preview
 * mounted at `base`, instead of leaving for app routes.
 */
export function usePreviewLinks(base: string, path: string) {
  const router = useRouter();
  const go = (to: string) => router.push(to === "/" ? base : `${base}${to}`);

  function onClickCapture(e: MouseEvent<HTMLDivElement>) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as HTMLElement).closest("a");
    const href = a?.getAttribute("href");
    if (!a || !href || !href.startsWith("/") || href.startsWith("//")) return;
    e.preventDefault();
    const [pathPart, hash] = href.split("#");
    if ((pathPart || "/") === path && hash) {
      document.getElementById(hash)?.scrollIntoView();
      return;
    }
    go(pathPart || "/");
  }

  return { go, onClickCapture };
}

/** The owner's view of the saved draft. */
export function PreviewFrame({ siteId, siteName, pageId, path, pages, children }: Props) {
  const { go, onClickCapture } = usePreviewLinks(`/preview/${siteId}`, path);

  return (
    <div className="flex min-h-dvh flex-col">
      <div className="sticky top-0 z-50 flex flex-wrap items-center gap-2 bg-[#011B52] px-3 py-2 text-sm text-white shadow-lg">
        <Link
          href={pageId ? `/editor/${siteId}?page=${pageId}` : `/editor/${siteId}`}
          className="rounded-lg px-2.5 py-1.5 font-semibold hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6301]"
        >
          ← Back to editor
        </Link>
        <span className="rounded-full bg-[#FF6301] px-2.5 py-0.5 text-xs font-bold text-[#011B52]">Preview</span>
        <span className="hidden truncate font-semibold sm:inline">{siteName}</span>
        <label htmlFor="preview-page" className="sr-only">
          Page
        </label>
        <select
          id="preview-page"
          value={path}
          onChange={(e) => go(e.target.value)}
          className="ml-auto max-w-[14rem] rounded-lg border border-white/25 bg-white/10 px-2 py-1.5 text-white focus-visible:outline-2 focus-visible:outline-[#FF6301] [&>option]:text-[#011B52]"
        >
          {!pageId && <option value={path}>Page not found ({path})</option>}
          {pages.map((p) => (
            <option key={p.id} value={p.path}>
              {p.title} ({p.path})
            </option>
          ))}
        </select>
        <p className="w-full text-xs text-white/70 sm:order-last">
          Your latest saved changes. Visitors won&apos;t see them until you publish, and the contact form doesn&apos;t send from here.
        </p>
      </div>
      <div className="flex flex-1 flex-col" onClickCapture={onClickCapture}>
        {children}
      </div>
    </div>
  );
}
