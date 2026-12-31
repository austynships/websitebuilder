"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { checkSubdomain, createSite, type Availability, type CreateSiteState } from "@/lib/dashboard/actions";
import { isValidSubdomain, RESERVED_SUBDOMAINS } from "@/lib/reserved";
import type { TemplateSummary } from "@/templates";
import { Icon, ICON, SiteThumbnail } from "./site-ui";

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
  templates: TemplateSummary[];
  /** Open straight away with this template chosen (from "Use this template"). */
  initialTemplate?: string;
};

const initialState: CreateSiteState = { status: "idle", message: "" };

export function CreateSiteDialog({ sitesRoot, canCreate, limitMessage, variant = "primary", templates, initialTemplate }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [state, formAction, pending] = useActionState(createSite, initialState);
  const [name, setName] = useState("");
  const [subdomain, setSubdomain] = useState("");
  const [touchedSub, setTouchedSub] = useState(false);
  const [checked, setChecked] = useState<{ subdomain: string; result: Status } | null>(null);
  const [step, setStep] = useState<"template" | "details">("template");
  const [templateId, setTemplateId] = useState(templates[0]?.id ?? "");
  const [filter, setFilter] = useState("All");
  const categories = ["All", ...new Set(templates.map((t) => t.category))];
  const shown = filter === "All" ? templates : templates.filter((t) => t.category === filter);
  const chosen = templates.find((t) => t.id === templateId) ?? templates[0];

  /** Filtering away the chosen template picks the first one still shown. */
  function pickFilter(category: string) {
    setFilter(category);
    const visible = category === "All" ? templates : templates.filter((t) => t.category === category);
    if (!visible.some((t) => t.id === templateId) && visible[0]) setTemplateId(visible[0].id);
  }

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

  function open(withTemplate?: string) {
    setName("");
    setSubdomain("");
    setTouchedSub(false);
    setFilter("All");
    setTemplateId(withTemplate ?? templates[0]?.id ?? "");
    setStep(withTemplate ? "details" : "template");
    dialogRef.current?.showModal();
  }

  // "Use this template" from a template preview lands here with ?template=id.
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || !initialTemplate || !canCreate || !templates.some((t) => t.id === initialTemplate)) return;
    opened.current = true;
    window.history.replaceState(null, "", window.location.pathname);
    open(initialTemplate);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on arrival
  }, [initialTemplate]);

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
        onClick={() => open()}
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
        onClick={() => open()}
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
        className={`crd-dialog m-auto rounded-3xl ${step === "template" ? "w-[min(60rem,calc(100vw-2rem))]" : "w-[min(36rem,calc(100vw-2rem))]"} bg-white p-0 text-[#011B52] shadow-2xl`}
        onClick={(e) => {
          if (e.target === dialogRef.current && !pending) dialogRef.current?.close();
        }}
      >
        <form action={formAction} className="p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#FF6301]">Step {step === "template" ? 1 : 2} of 2</p>
              <h2 id={`${id}-title`} className="crd-display mt-1 text-2xl font-extrabold">
                {step === "template" ? "Choose a template" : "Name your site"}
              </h2>
              <p className="mt-1 text-sm text-[#011B52]/65">
                {step === "template"
                  ? "Pick a starting point. You can change every word, colour, photo and page later."
                  : "You can change the name and design later."}
              </p>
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

          <input type="hidden" name="template" value={chosen?.id ?? ""} />

          {step === "template" ? (
            <TemplateStep
              templates={shown}
              categories={categories}
              filter={filter}
              setFilter={pickFilter}
              chosenId={chosen?.id}
              choose={setTemplateId}
            />
          ) : (
          <div className="mt-6 space-y-5">
            {chosen && (
              <div className="flex items-center gap-3 rounded-2xl bg-[#011B52]/4 p-2.5 pr-3">
                <SiteThumbnail name={chosen.name} theme={chosen.theme} className="h-12 w-20 shrink-0 rounded-lg ring-1 ring-[#011B52]/10" />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs text-[#011B52]/55">Template</span>
                  <span className="block truncate text-sm font-bold">{chosen.name}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setStep("template")}
                  className="rounded-lg px-2.5 py-1.5 text-sm font-semibold text-[#011B52]/70 hover:bg-[#011B52]/5 focus-visible:outline-2 focus-visible:outline-[#FF6301]"
                >
                  Change
                </button>
              </div>
            )}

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


            {state.status === "error" && (
              <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-800 ring-1 ring-red-200">
                {state.message}
              </p>
            )}
          </div>
          )}

          <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="rounded-xl px-5 py-3 text-sm font-semibold text-[#011B52]/70 hover:bg-[#011B52]/5 focus-visible:outline-2 focus-visible:outline-[#FF6301]"
            >
              Cancel
            </button>
            {step === "template" ? (
              <button
                type="button"
                disabled={!chosen}
                onClick={() => setStep("details")}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF6301] px-6 py-3 text-sm font-bold text-[#011B52] shadow-lg shadow-[#FF6301]/30 transition hover:bg-[#ff7a26] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#011B52] disabled:opacity-50"
              >
                Use {chosen?.name ?? "template"} →
              </button>
            ) : (
            <button
              type="submit"
              disabled={!canSubmit}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF6301] px-6 py-3 text-sm font-bold text-[#011B52] shadow-lg shadow-[#FF6301]/30 transition hover:bg-[#ff7a26] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#011B52] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
            >
              <Icon d={ICON.rocket} />
              {pending ? "Creating…" : "Create site"}
            </button>
            )}
          </div>
        </form>
      </dialog>
    </>
  );
}

type TemplateStepProps = {
  templates: TemplateSummary[];
  categories: string[];
  filter: string;
  setFilter: (c: string) => void;
  chosenId?: string;
  choose: (id: string) => void;
};

function TemplateStep({ templates, categories, filter, setFilter, chosenId, choose }: TemplateStepProps) {
  return (
    <div className="mt-6">
      <div role="group" aria-label="Filter templates by industry" className="flex flex-wrap gap-2">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={filter === c}
            onClick={() => setFilter(c)}
            className="rounded-full border border-[#011B52]/15 px-3.5 py-1.5 text-sm font-semibold text-[#011B52]/75 transition hover:border-[#011B52]/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6301] aria-pressed:border-[#011B52] aria-pressed:bg-[#011B52] aria-pressed:text-white"
          >
            {c}
          </button>
        ))}
      </div>

      <fieldset className="mt-4">
        <legend className="sr-only">Templates</legend>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {templates.map((t) => {
            const selected = t.id === chosenId;
            return (
              <div
                key={t.id}
                className={`relative overflow-hidden rounded-2xl border-2 transition has-[input:focus-visible]:ring-4 has-[input:focus-visible]:ring-[#FF6301]/30 ${
                  selected ? "border-[#FF6301] bg-[#FF6301]/5" : "border-[#011B52]/10 hover:border-[#011B52]/30"
                }`}
              >
                <label className="block cursor-pointer">
                  <input type="radio" name="template-choice" value={t.id} checked={selected} onChange={() => choose(t.id)} className="sr-only" />
                  <SiteThumbnail name={t.name} theme={t.theme} className="h-32" />
                  <span className="block p-3.5 pb-12">
                    <span className="block text-xs font-semibold text-[#011B52]/55">{t.category}</span>
                    <span className="mt-0.5 block font-bold">{t.name}</span>
                    <span className="mt-1 block text-sm text-[#011B52]/65">{t.description}</span>
                    <span className="mt-2 block text-xs text-[#011B52]/50">{t.pages.join(" · ")}</span>
                  </span>
                </label>
                {selected && (
                  <span aria-hidden="true" className="absolute right-2.5 top-2.5 flex size-7 items-center justify-center rounded-full bg-[#FF6301] text-[#011B52] shadow">
                    <Icon d={ICON.check} className="size-4" />
                  </span>
                )}
                <a
                  href={`/preview/template/${t.id}`}
                  target="_blank"
                  rel="noopener"
                  className="absolute bottom-3 left-3.5 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold text-[#011B52] underline decoration-[#011B52]/30 underline-offset-2 hover:bg-[#011B52]/5 hover:decoration-[#011B52] focus-visible:outline-2 focus-visible:outline-[#FF6301]"
                >
                  Preview<span className="sr-only"> {t.name} (opens in a new tab)</span> ↗
                </a>
              </div>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}
