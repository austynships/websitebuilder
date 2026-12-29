"use client";

import { createClient } from "@supabase/supabase-js";
import { useId, useRef, useState } from "react";
import { createImageUpload } from "@/lib/editor/actions";
import { getImageUrl, IMAGE_BUCKET } from "@/lib/images/url";
import { publicEnv } from "@/lib/env/public";
import { useEditorSite } from "./editor-context";
import { ImageError, prepareImage } from "./prepare-image";

/** Uploads go straight to Supabase with a one-time signed token, so no session is needed here. */
function storageClient() {
  const env = publicEnv();
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  }).storage.from(IMAGE_BUCKET);
}

export function ImageField({ value, onChange, label, readOnly }: { value: string; onChange: (v: string) => void; label?: string; readOnly?: boolean }) {
  const { siteId } = useEditorSite();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const src = getImageUrl(value);

  async function upload(file: File) {
    setError(null);
    setBusy(true);
    try {
      const { blob, format } = await prepareImage(file);
      const ticket = await createImageUpload(siteId, format);
      if (!ticket.ok) throw new ImageError(ticket.message);
      const { error: uploadError } = await storageClient().uploadToSignedUrl(ticket.path, ticket.token, blob, {
        contentType: format === "jpg" ? "image/jpeg" : "image/webp",
      });
      if (uploadError) throw new ImageError("The upload didn't finish. Check your connection and try again.");
      onChange(ticket.path);
    } catch (err) {
      setError(err instanceof ImageError ? err.message : "Something went wrong uploading that image. Please try again.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="cr-image-field">
      {label && <div className="cr-field-label">{label}</div>}
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="cr-image-preview" />
      ) : (
        <div className="cr-image-empty">No image yet</div>
      )}
      <div className="cr-image-actions">
        <label htmlFor={id} className="cr-btn" aria-disabled={busy || readOnly}>
          {busy ? "Uploading…" : src ? "Replace" : "Upload image"}
        </label>
        <input
          ref={input}
          id={id}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
          disabled={busy || readOnly}
          className="cr-visually-hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void upload(file);
          }}
        />
        {src && !busy && (
          <button type="button" className="cr-btn cr-btn-ghost" onClick={() => onChange("")} disabled={readOnly}>
            Remove
          </button>
        )}
      </div>
      <p className="cr-hint">JPG, PNG or WebP. Large photos are resized automatically.</p>
      {error && (
        <p role="alert" className="cr-error">
          {error}
        </p>
      )}
    </div>
  );
}
