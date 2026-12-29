"use client";

import { useFormStatus } from "react-dom";

export const inputClass =
  "mt-1.5 w-full rounded-xl border border-[#011B52]/15 bg-white px-4 py-3 text-base outline-none transition focus:border-[#FF6301] focus:ring-4 focus:ring-[#FF6301]/15 aria-[invalid=true]:border-red-400";

export function SubmitButton({ children, pendingText }: { children: React.ReactNode; pendingText: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-xl bg-[#FF6301] px-6 py-3.5 text-base font-bold text-[#011B52] shadow-lg shadow-[#FF6301]/30 transition hover:bg-[#ff7a26] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#011B52] disabled:cursor-wait disabled:opacity-70"
    >
      {pending ? pendingText : children}
    </button>
  );
}

export function FormMessage({ id, status, message }: { id: string; status: string; message: string }) {
  return (
    <p id={id} role={status === "error" ? "alert" : undefined} aria-live="polite" className={`min-h-5 text-sm ${status === "error" ? "font-medium text-red-700" : "text-[#011B52]/70"}`}>
      {status === "error" ? message : ""}
    </p>
  );
}

export function SentPanel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div role="status" className="crd-dialog rounded-3xl bg-[#f4f6fb] p-8 text-center">
      <div aria-hidden="true" className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#FF6301] text-2xl">
        ✉️
      </div>
      <h1 className="crd-display mt-5 text-2xl font-extrabold">{title}</h1>
      <div className="mt-3 text-[#011B52]/70">{children}</div>
    </div>
  );
}
