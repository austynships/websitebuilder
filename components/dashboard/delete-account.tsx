"use client";

import { useId, useState, useTransition } from "react";
import { deleteAccount } from "@/lib/dashboard/actions";

export function DeleteAccount({ email }: { email: string }) {
  const id = useId();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const matches = text.trim().toLowerCase() === email.toLowerCase();

  return (
    <section className="rounded-3xl border border-red-200 bg-red-50/60 p-6 sm:p-8" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="crd-display text-xl font-bold text-red-800">
        Delete your account
      </h2>
      <p className="mt-2 max-w-2xl text-sm text-red-900/80">
        This permanently deletes your account and every site in it, with all pages and enquiries, and disconnects your custom domains. It can&apos;t be undone.
      </p>
      <form
        className="mt-5"
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          startTransition(async () => {
            const result = await deleteAccount(text);
            if (result && !result.ok) setError(result.message);
          });
        }}
      >
        <label htmlFor={`${id}-confirm`} className="block text-sm font-semibold text-red-900">
          Type your email, <span className="rounded bg-white px-1.5 py-0.5 font-mono">{email}</span>, to confirm
        </label>
        <div className="mt-1.5 flex flex-col gap-3 sm:flex-row">
          <input
            id={`${id}-confirm`}
            type="email"
            value={text}
            onChange={(e) => setText(e.target.value)}
            autoComplete="off"
            aria-describedby={`${id}-error`}
            className="w-full rounded-xl border border-red-300 bg-white px-4 py-2.5 outline-none focus:ring-4 focus:ring-red-200 sm:max-w-sm"
          />
          <button
            type="submit"
            disabled={!matches || pending}
            className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {pending ? "Deleting…" : "Delete account"}
          </button>
        </div>
        <p id={`${id}-error`} role="alert" className="mt-2 min-h-5 text-sm font-medium text-red-800">
          {error}
        </p>
      </form>
    </section>
  );
}
