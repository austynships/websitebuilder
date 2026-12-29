"use client";

import { createContext, useContext } from "react";

/** The site being edited, for custom fields (image uploads). */
export const EditorContext = createContext<{ siteId: string } | null>(null);

export function useEditorSite() {
  const ctx = useContext(EditorContext);
  if (!ctx) throw new Error("useEditorSite must be used inside the editor.");
  return ctx;
}
