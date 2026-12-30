"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import { publishSite, unpublishSite, type PublishResult } from "@/lib/editor/publish";

type Props = {
  siteId: string;
  className: string;
  /** Runs first, e.g. to save pending edits. Return false to stop. */
  beforePublish?: () => Promise<boolean>;
  label?: string;
};

/** Publishes the whole site and reports the outcome in a dialog. */
export function PublishButton({ siteId, className, beforePublish, label = "Publish" }: Props) {
  const router = useRouter();
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, start] = useTransition();
  const [result, setResult] = useState<PublishResult | null>(null);

  function publish() {
    start(async () => {
      if (beforePublish && !(await beforePublish())) {
        setResult({ ok: false, message: "Your latest changes couldn't be saved, so nothing was published. Check your connection and try again." });
      } else {
        try {
          setResult(await publishSite(siteId));
        } catch {
          setResult({ ok: false, message: "Couldn't reach the server. Check your connection and try again." });
        }
      }
      dialog.current?.showModal();
      router.refresh();
    });
  }

  return (
    <>
      <button type="button" className={className} onClick={publish} disabled={pending} aria-busy={pending}>
        {pending ? "Publishing…" : label}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={`${id}-title`}
        className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-2xl p-6 text-[#011B52] shadow-2xl backdrop:bg-[#011B52]/55"
      >
        {result?.ok ? (
          <>
            <h2 id={`${id}-title`} className="text-xl font-extrabold">
              Your site is live 🎉
            </h2>
            <p className="mt-2 text-[#011B52]/75">Visitors now see your latest changes.</p>
            <a href={result.url} target="_blank" rel="noopener" className="mt-3 inline-block break-all font-semibold text-[#d14f00] underline">
              {result.url.replace(/^https?:\/\//, "")}
            </a>
            {result.warnings.map((w) => (
              <p key={w} className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
                {w}
              </p>
            ))}
          </>
        ) : result ? (
          <>
            <h2 id={`${id}-title`} className="text-xl font-extrabold">
              Not published
            </h2>
            <p className="mt-2 text-[#011B52]/75">{result.message}</p>
            {result.errors && (
              <ul className="mt-3 max-h-72 list-disc space-y-1.5 overflow-auto pl-5 text-sm text-red-800">
                {result.errors.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            )}
          </>
        ) : null}
        <form method="dialog" className="mt-6 flex justify-end">
          <button className="rounded-xl bg-[#011B52] px-5 py-2.5 text-sm font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6301]">
            Close
          </button>
        </form>
      </dialog>
    </>
  );
}

/** Takes the site off the web after a confirmation; the draft stays. */
export function UnpublishButton({ siteId, className }: { siteId: string; className: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (!confirming) {
    return (
      <button type="button" className={className} onClick={() => setConfirming(true)}>
        Unpublish
      </button>
    );
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2 text-sm">
      <span className="font-semibold">Take the site offline? Your draft stays.</span>
      <button
        type="button"
        disabled={pending}
        className="rounded-lg bg-red-600 px-3 py-1.5 font-semibold text-white disabled:opacity-60"
        onClick={() =>
          start(async () => {
            const r = await unpublishSite(siteId);
            if (!r.ok) setMessage(r.message ?? "Couldn't unpublish.");
            else {
              setConfirming(false);
              router.refresh();
            }
          })
        }
      >
        {pending ? "Unpublishing…" : "Yes, unpublish"}
      </button>
      <button type="button" className="rounded-lg px-3 py-1.5 font-semibold" onClick={() => setConfirming(false)}>
        Cancel
      </button>
      {message && (
        <span role="alert" className="w-full text-red-700">
          {message}
        </span>
      )}
    </span>
  );
}
