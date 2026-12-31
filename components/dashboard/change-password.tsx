"use client";

import Link from "next/link";
import { useActionState, useId } from "react";
import { inputClass } from "@/components/auth/ui";
import { changePassword, type ChangePasswordState } from "@/lib/auth/actions";

const initial: ChangePasswordState = { status: "idle", message: "" };

export function ChangePassword() {
  const id = useId();
  const [state, action, pending] = useActionState(changePassword, initial);

  const field = (name: string, label: string, autoComplete: string, extra?: { minLength: number; hint?: string }) => (
    <div>
      <label htmlFor={`${id}-${name}`} className="block text-sm font-semibold">
        {label}
      </label>
      <input
        id={`${id}-${name}`}
        name={name}
        type="password"
        autoComplete={autoComplete}
        required
        minLength={extra?.minLength}
        maxLength={72}
        aria-describedby={`${extra?.hint ? `${id}-hint ` : ""}${id}-msg`}
        aria-invalid={state.status === "error" || undefined}
        className={inputClass}
      />
      {extra?.hint && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-[#011B52]/55">
          {extra.hint}
        </p>
      )}
    </div>
  );

  return (
    <section className="rounded-3xl border border-[#011B52]/8 bg-white p-6 shadow-sm sm:p-8" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="crd-display text-xl font-bold">
        Change password
      </h2>
      <p className="mt-1 text-sm text-[#011B52]/65">Enter your current password, then choose a new one.</p>
      <form action={action} className="mt-5 grid max-w-xl gap-4">
        {field("current", "Current password", "current-password")}
        {field("password", "New password", "new-password", { minLength: 8, hint: "At least 8 characters." })}
        {field("confirm", "Confirm new password", "new-password", { minLength: 8 })}
        <p
          id={`${id}-msg`}
          role={state.status === "error" ? "alert" : "status"}
          className={`min-h-5 text-sm font-medium ${state.status === "error" ? "text-red-700" : "text-emerald-700"}`}
        >
          {state.status === "idle" ? "" : state.message}
        </p>
        <div>
          <button
            type="submit"
            disabled={pending}
            className="rounded-xl bg-[#011B52] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#0a2a70] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6301] disabled:cursor-wait disabled:opacity-70"
          >
            {pending ? "Changing…" : "Change password"}
          </button>
          <Link href="/forgot-password" className="ml-4 text-sm font-semibold text-[#d14f00] hover:underline">
            Forgot your current password?
          </Link>
        </div>
      </form>
    </section>
  );
}
