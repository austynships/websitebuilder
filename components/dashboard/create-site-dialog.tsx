"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { checkSubdomain, createSite, type Availability, type CreateSiteState } from "@/lib/dashboard/actions";
import { isValidSubdomain, RESERVED_SUBDOMAINS } from "@/lib/reserved";
import { Icon, ICON } from "./site-ui";

type Status = Availability | "idle" | "checking" | "error";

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

/** Instant answer for anything we can decide without the server. */
function localCheck(sub: string): Availability | null {
  if (RESERVED_SUBDOMAINS.includes(sub)) return "reserved";
  if (!isValidSubdomain(sub)) return "invalid";
  return null;
}

type Props = {
  sitesRoot: string;
  canCreate: boolean;
  limitMessage: string;
  variant?: "primary" | "card";
};

const initialState: CreateSiteState = { status: "idle", message: "" };

export function CreateSiteDialog({ sitesRoot, canCreate, limitMessage, variant = "primary" }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [state, formAction, pending] = useActionState(createSite, initialState);
  const [name, setName] = useState("");
  const [subdomain, setSubdomain] = useState("");
  const [touchedSub, setTouchedSub] = useState(false);
  const [checked, setChecked] = useState<{ subdomain: string; result: Status } | null>(null);

  const local = subdomain ? localCheck(subdomain) : null;
  const availability: Status = !subdomain ? "idle" : local ?? (checked?.subdomain === subdomain ? checked.result : "checking");

  // Debounced server check; ignores answers for values the user has moved past.
  useEffect(() => {
    if (!subdomain || localCheck(subdomain)) return;
    let current = true;
    const t = setTimeout(async () => {
      try {
        const result = await checkSubdomain(subdomain);
        if (current) setChecked({ subdomain, result });
      } catch {
        if (current) setChecked({ subdomain, result: "error" });
      }
    }, 400);
    return () => {
      current = false;
      clearTimeout(t);
    };
  }, [subdomain]);

  function open() {
    setName("");
    setSubdomain("");
    setTouchedSub(false);
    dialogRef.current?.showModal();
  }

  const message: Record<Status, { text: string; cls: string }> = {
    idle: { text: "3 to 40 characters: letters, numbers and hyphens.", cls: "text-[#011B52]/55" },
    checking: { text: "Checking availability…", cls: "text-[#011B52]/55" },
    available: { text: `${subdomain}.${sitesRoot} is available!`, cls: "text-emerald-700" },
    taken: { text: "That address is taken. Try another.", cls: "text-red-700" },
    reserved: { text: "That address is reserved. Try another.", cls: "text-red-700" },
    invalid: { text: "Use 3 to 40 letters, numbers or hyphens, not starting or ending with a hyphen.", cls: "text-red-700" },
    error: { text: "We couldn't check that address. Try again in a moment.", cls: "text-red-700" },
  };

  const trigger =
    variant === "card" ? (
      <button
        type="button"
        onClick={open}
        disabled={!canCreate}
        className="group flex min-h-72 w-full flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-[#011B52]/15 bg-white/50 p-6 text-[#011B52]/60 transition hover:border-[#FF6301] hover:bg-white hover:text-[#011B52] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6301] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:border-[#011B52]/15"
      >
        <span className="flex size-12 items-center justify-center rounded-2xl bg-[#011B52]/5 transition group-hover:bg-[#FF6301] group-hover:text-[#011B52]">
          <Icon d={ICON.plus} className="size-6" />
        </span>
        <span className="crd-display text-lg font-bold">Create a new site</span>
        <span className="max-w-56 text-center text-sm">{canCreate ? "Launch another business online" : limitMessage}</span>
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

  const canSubmit = availability === "available" && name.trim().length > 0 && !pending;

  return (
    <>
      {trigger}

      <dialog
        ref={dialogRef}
        aria-labelledby={`${id}-title`}
        className="crd-dialog m-auto w-[min(36rem,calc(100vw-2rem))] rounded-3xl bg-white p-0 text-[#011B52] shadow-2xl"
        onClick={(e) => {
          if (e.target === dialogRef.current && !pending) dialogRef.current?.close();
        }}
      >
        <form action={formAction} className="p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id={`${id}-title`} className="crd-display text-2xl font-extrabold">
                Create a new site
              </h2>
              <p className="mt-1 text-sm text-[#011B52]/65">You can change the name and design later.</p>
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
                name="name"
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
                  name="subdomain"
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
              <p className="mt-1 text-xs text-[#011B52]/50">Your free address can&apos;t be changed later. You can add your own domain any time.</p>
            </div>

            <fieldset>
              <legend className="text-sm font-semibold">Template</legend>
              <label className="mt-1.5 flex cursor-pointer items-center gap-4 rounded-2xl border-2 border-[#FF6301] bg-[#FF6301]/5 p-3">
                <input type="radio" name="template" value="local-service" defaultChecked className="sr-only" />
                <span aria-hidden="true" className="grid h-16 w-24 shrink-0 grid-rows-[10px_1fr] overflow-hidden rounded-lg bg-[#f8fafc] ring-1 ring-[#011B52]/10">
                  <span className="bg-[#1d4ed8]" />
                  <span className="space-y-1 p-1.5">
                    <span className="block h-1.5 w-3/4 rounded bg-[#011B52]/25" />
                    <span className="block h-1.5 w-1/2 rounded bg-[#011B52]/15" />
                    <span className="block h-2.5 w-8 rounded bg-[#1d4ed8]" />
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
            </fieldset>

            {state.status === "error" && (
              <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-800 ring-1 ring-red-200">
                {state.message}
              </p>
            )}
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
              disabled={!canSubmit}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF6301] px-6 py-3 text-sm font-bold text-[#011B52] shadow-lg shadow-[#FF6301]/30 transition hover:bg-[#ff7a26] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#011B52] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
            >
              <Icon d={ICON.rocket} />
              {pending ? "Creating…" : "Create site"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
