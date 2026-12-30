"use client";

import { Puck, type Data } from "@puckeditor/core";
import "@puckeditor/core/puck.css";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { BlockProps, SiteMetadata } from "@/components/blocks/render-config";
import type { EditorPage } from "@/lib/editor/actions";
import type { Theme } from "@/lib/sites/theme";
import { EditorContext } from "./editor-context";
import { editorConfig } from "./editor-config";
import { PageManager } from "./page-manager";
import { PublishButton } from "./publish-button";
import { useAutosave, type SaveStatus } from "./use-autosave";
import "./editor.css";

type Props = {
  site: { id: string; name: string; theme: Theme };
  pages: EditorPage[];
  page: { id: string; version: number; data: Data<BlockProps> };
};

const VIEWPORTS = [
  { width: 390, label: "Mobile", icon: "Smartphone" as const },
  { width: 820, label: "Tablet", icon: "Tablet" as const },
  { width: 1280, label: "Desktop", icon: "Monitor" as const },
];

const STATUS_TEXT: Record<SaveStatus, string> = {
  saved: "Saved",
  unsaved: "Unsaved changes",
  saving: "Saving…",
  error: "Couldn't save",
  conflict: "Not saving",
};

export function SiteEditor({ site, pages: initialPages, page }: Props) {
  const router = useRouter();
  const [pages, setPages] = useState(initialPages);
  const [managing, setManaging] = useState(false);
  const autosave = useAutosave(page.id, page.version, page.data);
  const current = pages.find((p) => p.id === page.id);
  const metadata: SiteMetadata = { theme: site.theme };

  /** Saves anything pending, then shows this page as visitors will see it. */
  async function preview() {
    const url = `/preview/${site.id}${current && current.path !== "/" ? current.path : ""}`;
    // Open the tab now, while the click still counts, so popup blockers allow it.
    const tab = window.open("about:blank", "_blank");
    await autosave.saveNow();
    if (tab) tab.location.href = url;
    else router.push(url);
  }

  async function openPage(pageId: string) {
    if (pageId === page.id) return;
    await autosave.saveNow();
    router.push(`/editor/${site.id}?page=${pageId}`);
  }

  return (
    <EditorContext.Provider value={{ siteId: site.id }}>
      <div className="cr-editor">
        <div className="cr-topbar">
          <Link href={`/dashboard/sites/${site.id}`} className="cr-back" aria-label="Back to site settings">
            ← <span className="cr-hide-sm">Dashboard</span>
          </Link>
          <span className="cr-site-name" title={site.name}>
            {site.name}
          </span>
          <label className="cr-visually-hidden" htmlFor="cr-page-select">
            Page
          </label>
          <select id="cr-page-select" className="cr-select" value={page.id} onChange={(e) => void openPage(e.target.value)}>
            {pages.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} ({p.path})
              </option>
            ))}
          </select>
          <button type="button" className="cr-btn" onClick={() => setManaging(true)}>
            Pages
          </button>
          <button type="button" className="cr-btn" onClick={() => void preview()}>
            Preview
          </button>
          <PublishButton siteId={site.id} className="cr-btn cr-btn-primary" beforePublish={autosave.saveNow} />
          <span className={`cr-status cr-status-${autosave.status}`} role="status" aria-live="polite">
            <span className="cr-dot" aria-hidden="true" />
            {STATUS_TEXT[autosave.status]}
          </span>
          {autosave.status === "error" && (
            <button type="button" className="cr-btn cr-btn-ghost" onClick={() => void autosave.retry()}>
              Retry
            </button>
          )}
        </div>

        {autosave.status === "conflict" ? (
          <div role="alert" className="cr-banner cr-banner-danger">
            <strong>{autosave.message}</strong> To avoid overwriting newer work, this tab has stopped saving. Reload to continue with the latest version.
            <button type="button" className="cr-btn cr-btn-primary" onClick={() => window.location.reload()}>
              Reload
            </button>
          </div>
        ) : autosave.status === "error" && autosave.message ? (
          <div role="alert" className="cr-banner cr-banner-danger">
            <strong>Couldn&apos;t save.</strong> {autosave.message}
          </div>
        ) : autosave.otherTab ? (
          <div role="alert" className="cr-banner">
            <strong>This page is also open in another tab.</strong> Edit it in one tab only; if both save, the second one will stop and ask you to reload.
          </div>
        ) : null}

        <div className="cr-puck">
          <Puck
            key={page.id}
            config={editorConfig}
            data={page.data}
            metadata={metadata}
            onChange={autosave.onChange}
            viewports={VIEWPORTS}
            headerTitle={current ? `${current.title} · ${current.path}` : "Page"}
            overrides={{ headerActions: () => <></> }}
          />
        </div>

        {managing && (
          <PageManager
            siteId={site.id}
            pages={pages}
            currentPageId={page.id}
            onPagesChange={setPages}
            onOpenPage={(id) => {
              setManaging(false);
              void openPage(id);
            }}
            onClose={() => setManaging(false)}
          />
        )}
      </div>
    </EditorContext.Provider>
  );
}
