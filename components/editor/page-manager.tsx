"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { addPage, deletePage, reorderPages, updatePageDetails, type EditorPage, type PagesResult } from "@/lib/editor/actions";
import { slugify } from "@/lib/editor/schema";

type Props = {
  siteId: string;
  pages: EditorPage[];
  currentPageId: string;
  onPagesChange: (pages: EditorPage[]) => void;
  onOpenPage: (pageId: string) => void;
  onClose: () => void;
};

/** Add, rename, reorder and delete pages (PRD 8.5). The home page can't be deleted. */
export function PageManager({ siteId, pages, currentPageId, onPagesChange, onOpenPage, onClose }: Props) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newPath, setNewPath] = useState("");
  const [pathTouched, setPathTouched] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  function run(action: () => Promise<PagesResult>, after?: (r: Extract<PagesResult, { ok: true }>) => void) {
    setError(null);
    start(async () => {
      const result = await action();
      if (!result.ok) return setError(result.message);
      onPagesChange(result.pages);
      after?.(result);
    });
  }

  function move(index: number, dir: -1 | 1) {
    const next = [...pages];
    const [item] = next.splice(index, 1);
    next.splice(index + dir, 0, item);
    run(() => reorderPages(siteId, next.map((p) => p.id)));
  }

  return (
    <dialog ref={dialog} className="cr-dialog" aria-labelledby={`${id}-title`} onClose={onClose}>
      <div className="cr-dialog-head">
        <h2 id={`${id}-title`}>Pages</h2>
        <button type="button" className="cr-icon-btn" aria-label="Close" onClick={() => dialog.current?.close()}>
          ✕
        </button>
      </div>

      {error && (
        <p role="alert" className="cr-error cr-mb">
          {error}
        </p>
      )}

      <ol className="cr-page-list">
        {pages.map((page, i) => (
          <li key={page.id} className="cr-page-row">
            {editing === page.id ? (
              <PageDetailsForm
                page={page}
                pending={pending}
                onCancel={() => setEditing(null)}
                onSave={(v) => run(() => updatePageDetails({ pageId: page.id, ...v }), () => setEditing(null))}
              />
            ) : (
              <>
                <div className="cr-page-info">
                  <span className="cr-page-title">
                    {page.title}
                    {page.id === currentPageId && <span className="cr-chip">Editing</span>}
                    {page.path === "/" && <span className="cr-chip">Home</span>}
                  </span>
                  <span className="cr-page-path">{page.path}</span>
                </div>
                <div className="cr-page-actions">
                  <button type="button" className="cr-icon-btn" aria-label={`Move ${page.title} up`} disabled={i === 0 || pending} onClick={() => move(i, -1)}>
                    ↑
                  </button>
                  <button type="button" className="cr-icon-btn" aria-label={`Move ${page.title} down`} disabled={i === pages.length - 1 || pending} onClick={() => move(i, 1)}>
                    ↓
                  </button>
                  <button type="button" className="cr-btn cr-btn-ghost" onClick={() => setEditing(page.id)} disabled={pending}>
                    Rename
                  </button>
                  {page.id !== currentPageId && (
                    <button type="button" className="cr-btn cr-btn-ghost" onClick={() => onOpenPage(page.id)} disabled={pending}>
                      Open
                    </button>
                  )}
                  {page.path !== "/" &&
                    (confirmDelete === page.id ? (
                      <span className="cr-confirm">
                        Delete?
                        <button
                          type="button"
                          className="cr-btn cr-btn-danger"
                          disabled={pending}
                          onClick={() =>
                            run(() => deletePage(siteId, page.id), (r) => {
                              setConfirmDelete(null);
                              if (page.id === currentPageId) onOpenPage(r.pages[0].id);
                            })
                          }
                        >
                          Yes, delete
                        </button>
                        <button type="button" className="cr-btn cr-btn-ghost" onClick={() => setConfirmDelete(null)}>
                          No
                        </button>
                      </span>
                    ) : (
                      <button type="button" className="cr-btn cr-btn-ghost cr-danger-text" onClick={() => setConfirmDelete(page.id)} disabled={pending}>
                        Delete
                      </button>
                    ))}
                </div>
              </>
            )}
          </li>
        ))}
      </ol>

      <form
        className="cr-add-page"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => addPage({ siteId, title: newTitle, path: newPath }), (r) => {
            setNewTitle("");
            setNewPath("");
            setPathTouched(false);
            if (r.pageId) onOpenPage(r.pageId);
          });
        }}
      >
        <h3>Add a page</h3>
        <div className="cr-row">
          <div className="cr-grow">
            <label htmlFor={`${id}-new-title`} className="cr-field-label">
              Page name
            </label>
            <input
              id={`${id}-new-title`}
              className="cr-input"
              value={newTitle}
              maxLength={70}
              required
              placeholder="e.g. Pricing"
              onChange={(e) => {
                setNewTitle(e.target.value);
                if (!pathTouched) setNewPath(e.target.value ? slugify(e.target.value) : "");
              }}
            />
          </div>
          <div className="cr-grow">
            <label htmlFor={`${id}-new-path`} className="cr-field-label">
              Address
            </label>
            <input
              id={`${id}-new-path`}
              className="cr-input"
              value={newPath}
              maxLength={100}
              required
              placeholder="/pricing"
              onChange={(e) => {
                setPathTouched(true);
                setNewPath(e.target.value.toLowerCase());
              }}
            />
          </div>
        </div>
        <button type="submit" className="cr-btn cr-btn-primary cr-mt" disabled={pending || !newTitle.trim() || !newPath}>
          {pending ? "Working…" : "Add page"}
        </button>
      </form>
    </dialog>
  );
}

function PageDetailsForm({
  page,
  pending,
  onSave,
  onCancel,
}: {
  page: EditorPage;
  pending: boolean;
  onSave: (v: { title: string; path: string; metaDescription: string }) => void;
  onCancel: () => void;
}) {
  const id = useId();
  const [title, setTitle] = useState(page.title);
  const [path, setPath] = useState(page.path);
  const [meta, setMeta] = useState(page.metaDescription);
  return (
    <form
      className="cr-page-form"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ title, path, metaDescription: meta });
      }}
    >
      <div className="cr-row">
        <div className="cr-grow">
          <label htmlFor={`${id}-title`} className="cr-field-label">
            Page name
          </label>
          <input id={`${id}-title`} className="cr-input" value={title} maxLength={70} required onChange={(e) => setTitle(e.target.value)} autoFocus />
        </div>
        <div className="cr-grow">
          <label htmlFor={`${id}-path`} className="cr-field-label">
            Address
          </label>
          <input
            id={`${id}-path`}
            className="cr-input"
            value={path}
            maxLength={100}
            required
            readOnly={page.path === "/"}
            aria-describedby={page.path === "/" ? `${id}-home` : undefined}
            onChange={(e) => setPath(e.target.value.toLowerCase())}
          />
          {page.path === "/" && (
            <p id={`${id}-home`} className="cr-hint">
              The home page is always /.
            </p>
          )}
        </div>
      </div>
      <label htmlFor={`${id}-meta`} className="cr-field-label cr-mt">
        Search engine description <span className="cr-hint-inline">({meta.length}/160)</span>
      </label>
      <textarea id={`${id}-meta`} className="cr-input" rows={2} maxLength={160} value={meta} onChange={(e) => setMeta(e.target.value)} />
      <div className="cr-row cr-mt">
        <button type="submit" className="cr-btn cr-btn-primary" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
        <button type="button" className="cr-btn cr-btn-ghost" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
