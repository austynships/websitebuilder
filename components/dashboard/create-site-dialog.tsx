"use client";

import { useEffect, useId, useRef, useState } from "react";
import { isValidSubdomain, RESERVED_SUBDOMAINS } from "@/lib/reserved";
import { Icon, ICON } from "./site-ui";

type Availability = "idle" | "checking" | "available" | "taken" | "invalid" | "reserved";

function slugify(name: string) {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
}

type Props = {
  sitesRoot: string;
  takenSubdomains: string[];
  canCreate: boolean;
  limitMessage: string;
  variant?: "primary" | "card";
};

export function CreateSiteDialog({ sitesRoot, takenSubdomains, canCreate, limitMessage, variant = "primary" }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [name, setName] = useState("");
  const [subdomain, setSubdomain] = useState("");
  const [touchedSub, setTouchedSub] = useState(false);
  const [checked, setChecked] = useState<{ subdomain: string; result: Availability } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // "checking" until the debounced result for the current value arrives.
  const availability: Availability = !subdomain ? "idle" : checked?.subdomain === subdomain ? checked.result : "checking";

  // Live availability check (sample data for now; a server check replaces it later).
  useEffect(() => {
    if (!subdomain) return;
    const t = setTimeout(() => {
      const result: Availability = RESERVED_SUBDOMAINS.includes(subdomain)
        ? "reserved"
        : !isValidSubdomain(subdomain)
          ? "invalid"
          : takenSubdomains.includes(subdomain)
            ? "taken"
            : "available";
      setChecked({ subdomain, result });
    }, 350);
    return () => clearTimeout(t);
  }, [subdomain, takenSubdomains]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  function open() {
    setName("");
    setSubdomain("");
    setTouchedSub(false);
    dialogRef.current?.showModal();
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (availability !== "available" || !name.trim()) return;
    dialogRef.current?.close();
    setToast(`Preview only: "${name.trim()}" wasn't saved. Creating sites goes live with sign-in.`);
  }

  const message: Record<Availability, { text: string; cls: string }> = {
    idle: { text: "3 to 40 characters: letters, numbers and hyphens.", cls: "text-[#011B52]/55" },
    checking: { text: "Checking availability…", cls: "text-[#011B52]/55" },
    available: { text: `${subdomain}.${sitesRoot} is available!`, cls: "text-emerald-700" },
    taken: { text: "That address is taken. Try another.", cls: "text-red-700" },
    reserved: { text: "That address is reserved. Try another.", cls: "text-red-700" },
    invalid: { text: "Use 3 to 40 letters, numbers or hyphens, not starting or ending with a hyphen.", cls: "text-red-700" },
  };

  const trigger =
    variant === "card" ? (
      <button
        type="button"
        onClick={open}
        disabled={!canCreate}
        className="group flex min-h-72 w-full flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-[#011B52]/15 bg-white/50 p-6 text-[#011B52]/60 transition hover:border-[#FF6301] hover:bg-white hover:text-[#011B52] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6301] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className="flex size-12 items-center justify-center rounded-2xl bg-[#011B52]/5 transition group-hover:bg-[#FF6301] group-hover:text-[#011B52]">
          <Icon d={ICON.plus} className="size-6" />
        </span>
        <span className="crd-display text-lg font-bold">Create a new site</span>
        <span className="text-sm">{canCreate ? "Launch another business online" : limitMessage}</span>
      </button>
    ) : (
      <button
        type="button"
        onClick={open}
        disabled={!canCreate}
        title={canCreate ? undefined : limitMessage}
        className="inline-flex items-center gap-2 rounded-xl bg-[#FF6301] px-5 py-3 text-sm font-bold text-[#011B52] shadow-lg shadow-[#FF6301]/30 transition hover:bg-[#ff7a26] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Icon d={ICON.plus} />
        New site
      </button>
    );

  return (
    <>
      {trigger}

      <dialog
        ref={dialogRef}
        aria-labelledby={`${id}-title`}
        className="crd-dialog m-auto w-[min(36rem,calc(100vw-2rem))] rounded-3xl bg-white p-0 text-[#011B52] shadow-2xl"
        onClick={(e) => {
          if (e.target === dialogRef.current) dialogRef.current?.close();
        }}
      >
        <form onSubmit={onSubmit} className="p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id={`${id}-title`} className="crd-display text-2xl font-extrabold">
                Create a new site
              </h2>
              <p className="mt-1 text-sm text-[#011B52]/65">You can change all of this later.</p>
            </div>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close"
              className="rounded-lg p-1.5 text-[#011B52]/60 hover:bg-[#011B52]/5 hover:text-[#011B52] focus-visible:outline-2 focus-visible:outline-[#FF6301]"
            >
              <Icon d={ICON.x} />
            </button>
          </div>

          <div className="mt-6 space-y-5">
            <div>
              <label htmlFor={`${id}-name`} className="block text-sm font-semibold">
                Business name
              </label>
              <input
                id={`${id}-name`}
                required
                maxLength={100}
                value={name}
                autoFocus
                onChange={(e) => {
                  setName(e.target.value);
                  if (!touchedSub) setSubdomain(slugify(e.target.value));
                }}
                placeholder="e.g. Blue Wave Plumbing"
                className="mt-1.5 w-full rounded-xl border border-[#011B52]/15 px-4 py-3 outline-none transition focus:border-[#FF6301] focus:ring-4 focus:ring-[#FF6301]/15"
              />
            </div>

            <div>
              <label htmlFor={`${id}-sub`} className="block text-sm font-semibold">
                Free address
              </label>
              <div className="mt-1.5 flex items-center rounded-xl border border-[#011B52]/15 transition focus-within:border-[#FF6301] focus-within:ring-4 focus-within:ring-[#FF6301]/15">
                <input
                  id={`${id}-sub`}
                  required
                  maxLength={40}
                  value={subdomain}
                  onChange={(e) => {
                    setTouchedSub(true);
                    setSubdomain(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
                  }}
                  aria-describedby={`${id}-sub-status`}
                  aria-invalid={["taken", "reserved", "invalid"].includes(availability) || undefined}
                  placeholder="bluewave"
                  className="min-w-0 flex-1 rounded-l-xl bg-transparent py-3 pl-4 outline-none"
                />
                <span className="shrink-0 pr-4 text-sm text-[#011B52]/50">.{sitesRoot}</span>
              </div>
              <p id={`${id}-sub-status`} aria-live="polite" className={`mt-1.5 flex items-center gap-1.5 text-sm ${message[availability].cls}`}>
                {availability === "available" && <Icon d={ICON.check} className="size-4" />}
                {message[availability].text}
              </p>
            </div>

            <fieldset>
              <legend className="text-sm font-semibold">Template</legend>
              <label className="mt-1.5 flex cursor-pointer items-center gap-4 rounded-2xl border-2 border-[#FF6301] bg-[#FF6301]/5 p-3">
                <input type="radio" name="template" value="local-service" defaultChecked className="sr-only" />
                <span aria-hidden="true" className="grid h-16 w-24 shrink-0 grid-rows-[10px_1fr] overflow-hidden rounded-lg bg-[#f8fafc] ring-1 ring-[#011B52]/10">
                  <span className="bg-[#011B52]" />
                  <span className="space-y-1 p-1.5">
                    <span className="block h-1.5 w-3/4 rounded bg-[#011B52]/25" />
                    <span className="block h-1.5 w-1/2 rounded bg-[#011B52]/15" />
                    <span className="block h-2.5 w-8 rounded bg-[#FF6301]" />
                  </span>
                </span>
                <span>
                  <span className="block font-bold">Local Service Business</span>
                  <span className="block text-sm text-[#011B52]/65">Home, Services, About and Contact pages</span>
                </span>
                <span className="ml-auto flex size-6 shrink-0 items-center justify-center rounded-full bg-[#FF6301] text-[#011B52]">
                  <Icon d={ICON.check} className="size-4" />
                </span>
              </label>
              <p className="mt-2 text-xs text-[#011B52]/55">More templates are on the way.</p>
            </fieldset>
          </div>

          <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="rounded-xl px-5 py-3 text-sm font-semibold text-[#011B52]/70 hover:bg-[#011B52]/5 focus-visible:outline-2 focus-visible:outline-[#FF6301]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={availability !== "available" || !name.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF6301] px-6 py-3 text-sm font-bold text-[#011B52] shadow-lg shadow-[#FF6301]/30 transition hover:bg-[#ff7a26] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#011B52] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
            >
              <Icon d={ICON.rocket} />
              Create site
            </button>
          </div>
        </form>
      </dialog>

      {toast && (
        <div role="status" className="crd-toast fixed bottom-6 left-1/2 z-50 w-[min(32rem,calc(100vw-2rem))] -translate-x-1/2 rounded-2xl bg-[#011B52] px-5 py-4 text-sm font-medium text-white shadow-2xl">
          {toast}
        </div>
      )}
    </>
  );
}
