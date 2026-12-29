"use client";

import { useActionState, useId } from "react";
import { joinWaitlist } from "@/lib/waitlist/actions";
import { HONEYPOT_FIELD, initialWaitlistState } from "@/lib/waitlist/schema";

type Props = {
  /** Where on the page this form sits, stored with the signup. */
  source: string;
  /** "light" for light backgrounds, "dark" for the navy sections. */
  tone?: "light" | "dark";
};

export function WaitlistForm({ source, tone = "light" }: Props) {
  const [state, formAction, pending] = useActionState(joinWaitlist, initialWaitlistState);
  const id = useId();
  const emailId = `${id}-email`;
  const statusId = `${id}-status`;
  const dark = tone === "dark";

  if (state.status === "success") {
    return (
      <div
        role="status"
        className={`cr-pop flex items-center gap-3 rounded-2xl border px-5 py-4 text-base font-medium ${
          dark ? "border-white/15 bg-white/10 text-white" : "border-[#011B52]/10 bg-white text-[#011B52] shadow-lg shadow-[#011B52]/5"
        }`}
      >
        <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#FF6301] text-[#011B52]">
          <svg viewBox="0 0 20 20" fill="currentColor" className="size-5">
            <path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0l-3.5-3.5a1 1 0 1 1 1.4-1.4l2.8 2.8 6.8-6.8a1 1 0 0 1 1.4 0Z" clipRule="evenodd" />
          </svg>
        </span>
        {state.message}
      </div>
    );
  }

  return (
    <form action={formAction} className="w-full" noValidate={false}>
      <input type="hidden" name="source" value={source} />
      {/* Honeypot: hidden from people and screen readers; bots tend to fill it in. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={`${id}-hp`}>Leave this empty</label>
        <input id={`${id}-hp`} type="text" name={HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" />
      </div>

      <label htmlFor={emailId} className={`mb-2 block text-sm font-semibold ${dark ? "text-white/80" : "text-[#011B52]/80"}`}>
        Get early access
      </label>
      <div
        className={`flex flex-col gap-2 rounded-2xl p-2 sm:flex-row sm:items-center ${
          dark
            ? "bg-white/10 ring-1 ring-white/15 focus-within:ring-2 focus-within:ring-[#FF6301]"
            : "bg-white shadow-xl shadow-[#011B52]/10 ring-1 ring-[#011B52]/10 focus-within:ring-2 focus-within:ring-[#FF6301]"
        }`}
      >
        <input
          id={emailId}
          name="email"
          type="email"
          defaultValue={state.email}
          required
          maxLength={254}
          autoComplete="email"
          inputMode="email"
          placeholder="you@yourbusiness.com"
          aria-invalid={state.status === "error" || undefined}
          aria-describedby={statusId}
          className={`min-w-0 flex-1 rounded-xl bg-transparent px-4 py-3 text-base outline-none ${
            dark ? "text-white placeholder:text-white/50" : "text-[#011B52] placeholder:text-[#011B52]/40"
          }`}
        />
        <button
          type="submit"
          disabled={pending}
          className="cr-cta group inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF6301] px-6 py-3 text-base font-bold text-[#011B52] transition hover:bg-[#ff7a26] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#011B52] disabled:cursor-wait disabled:opacity-70"
        >
          {pending ? "Joining…" : "Join the waitlist"}
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="size-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
            <path d="M5.2 14.8a.75.75 0 0 1 0-1.06L12.44 6.5H7.75a.75.75 0 0 1 0-1.5h6.5a.75.75 0 0 1 .75.75v6.5a.75.75 0 0 1-1.5 0V7.56l-7.24 7.24a.75.75 0 0 1-1.06 0Z" />
          </svg>
        </button>
      </div>
      <p
        id={statusId}
        aria-live="polite"
        className={`mt-2 min-h-5 text-sm ${
          state.status === "error" ? (dark ? "font-medium text-[#ffb27f]" : "font-medium text-[#b3360b]") : dark ? "text-white/60" : "text-[#011B52]/60"
        }`}
      >
        {state.status === "error" ? state.message : "We'll only email you about the ClickRockets launch."}
      </p>
    </form>
  );
}
