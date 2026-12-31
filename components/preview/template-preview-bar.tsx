"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { usePreviewLinks } from "./preview-bar";

type Props = {
  templateId: string;
  templateName: string;
  path: string;
  pages: { path: string; title: string }[];
  children: ReactNode;
};

/** A template's sample site, browsable before the owner picks it. */
export function TemplatePreviewFrame({ templateId, templateName, path, pages, children }: Props) {
  const { go, onClickCapture } = usePreviewLinks(`/preview/template/${templateId}`, path);

  return (
    <div className="flex min-h-dvh flex-col">
      <div className="sticky top-0 z-50 flex flex-wrap items-center gap-2 bg-[#011B52] px-3 py-2 text-sm text-white shadow-lg">
        <Link
          href="/dashboard"
          className="rounded-lg px-2.5 py-1.5 font-semibold hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6301]"
        >
          ← Dashboard
        </Link>
        <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-bold">Template</span>
        <span className="hidden truncate font-semibold sm:inline">{templateName}</span>
        <label htmlFor="template-page" className="sr-only">
          Page
        </label>
        <select
          id="template-page"
          value={path}
          onChange={(e) => go(e.target.value)}
          className="ml-auto max-w-[12rem] rounded-lg border border-white/25 bg-white/10 px-2 py-1.5 text-white focus-visible:outline-2 focus-visible:outline-[#FF6301] [&>option]:text-[#011B52]"
        >
          {pages.map((p) => (
            <option key={p.path} value={p.path}>
              {p.title}
            </option>
          ))}
        </select>
        <Link
          href={`/dashboard?template=${templateId}`}
          className="rounded-lg bg-[#FF6301] px-3 py-1.5 font-bold text-[#011B52] hover:bg-[#ff7a26] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          Use this template
        </Link>
        <p className="w-full text-xs text-white/70 sm:order-last">
          Sample content. Every word, colour, photo and page can be changed in the editor.
        </p>
      </div>
      <div className="flex flex-1 flex-col" onClickCapture={onClickCapture}>
        {children}
      </div>
    </div>
  );
}
