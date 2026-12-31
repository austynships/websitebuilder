"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { openPortal, startCheckout, type BillingState } from "@/lib/billing/actions";
import type { BillingInfo } from "@/lib/dashboard/data";

// The Billing section of the Account page (PRD 8.11). Buttons go to Stripe;
// the plan shown here only changes when a verified webhook updates it.

type Props = {
  billing: BillingInfo;
  price: string | null;
  checkout: "success" | "canceled" | null;
  siteCount: number;
};

const btn =
  "inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const date = (iso: string) => new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });

function StripeButton({ action, label, primary }: { action: () => Promise<BillingState>; label: string; primary?: boolean }) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="space-y-2">
      <button
        type="submit"
        disabled={pending}
        className={`${btn} ${primary ? "bg-[#FF6301] text-[#011B52] shadow-md shadow-[#FF6301]/25 hover:bg-[#ff7a26] focus-visible:outline-[#011B52]" : "border border-[#011B52]/15 hover:border-[#FF6301] hover:text-[#d14f00] focus-visible:outline-[#FF6301]"}`}
      >
        {pending ? "Opening Stripe…" : label}
      </button>
      {state && (
        <p role="alert" className="text-sm text-red-700">
          {state.message}
        </p>
      )}
    </form>
  );
}

/** After Checkout: waits for the webhook, refreshing a few times. Never changes the plan itself. */
function CheckoutReturn({ isPro }: { isPro: boolean }) {
  const router = useRouter();
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (isPro || tries >= 20) return;
    const t = setTimeout(() => {
      router.refresh();
      setTries((n) => n + 1);
    }, 3000);
    return () => clearTimeout(t);
  }, [isPro, tries, router]);

  if (isPro) {
    return (
      <p role="status" className="rounded-2xl bg-emerald-50 px-5 py-4 text-sm font-semibold text-emerald-900 ring-1 ring-emerald-200">
        Welcome to Pro! Custom domains and up to 5 sites are now switched on.
      </p>
    );
  }
  return (
    <p role="status" className="rounded-2xl bg-[#f4f6fb] px-5 py-4 text-sm text-[#011B52]/80">
      {tries < 20
        ? "Thanks! We're confirming your payment with Stripe. This usually takes a few seconds…"
        : "Your payment is still being confirmed. Refresh this page in a minute, or check your email for a receipt from Stripe."}
    </p>
  );
}

export function BillingCard({ billing, price, checkout, siteCount }: Props) {
  const isPro = billing.plan === "pro";
  const pastDue = billing.status === "past_due";

  return (
    <section id="billing" aria-labelledby="billing-title" className="scroll-mt-8 rounded-3xl border border-[#011B52]/8 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="billing-title" className="crd-display text-xl font-bold">
            Billing
          </h2>
          <p className="mt-1 text-[#011B52]/70">
            You&apos;re on the <strong>{isPro ? "Pro" : "Free"}</strong> plan.
            {isPro && billing.cancelsOn && <> Pro ends on {date(billing.cancelsOn)}.</>}
            {isPro && !billing.cancelsOn && billing.renewsOn && !pastDue && <> Renews on {date(billing.renewsOn)}.</>}
          </p>
        </div>
        {isPro ? (
          // Pro given by hand (no Stripe customer) has nothing to manage in Stripe.
          billing.hasCustomer && <StripeButton action={openPortal} label="Manage billing" />
        ) : (
          <StripeButton action={startCheckout} label={price ? `Upgrade to Pro · ${price}` : "Upgrade to Pro"} primary />
        )}
      </div>

      <div className="mt-5 space-y-3">
        {checkout === "success" && <CheckoutReturn isPro={isPro} />}
        {checkout === "canceled" && !isPro && (
          <p role="status" className="rounded-2xl bg-[#f4f6fb] px-5 py-4 text-sm text-[#011B52]/80">
            No changes made. You can upgrade whenever you&apos;re ready.
          </p>
        )}
        {pastDue && (
          <p role="alert" className="rounded-2xl bg-red-50 px-5 py-4 text-sm text-red-900 ring-1 ring-red-200">
            <strong>Your last payment didn&apos;t go through.</strong> Pro stays on while we retry. Choose Manage billing to update your card.
          </p>
        )}
        {!isPro && billing.domainsEnd && (
          <p role="alert" className="rounded-2xl bg-amber-50 px-5 py-4 text-sm text-amber-950 ring-1 ring-amber-200">
            Your Pro plan has ended. Your custom domain keeps working until <strong>{date(billing.domainsEnd)}</strong>. Upgrade again to keep it.
          </p>
        )}
        {!isPro && siteCount > 1 && (
          <p className="rounded-2xl bg-[#f4f6fb] px-5 py-4 text-sm text-[#011B52]/80">
            All {siteCount} of your sites stay online. The Free plan includes 1 site, so you can&apos;t create new ones until you upgrade.
          </p>
        )}
        {!isPro && (
          <ul className="grid gap-2 text-sm text-[#011B52]/75 sm:grid-cols-3">
            <li className="rounded-2xl bg-[#FF6301]/8 px-4 py-3">Connect your own domain</li>
            <li className="rounded-2xl bg-[#FF6301]/8 px-4 py-3">Up to 5 sites</li>
            <li className="rounded-2xl bg-[#FF6301]/8 px-4 py-3">No &ldquo;Made with&rdquo; link</li>
          </ul>
        )}
        {!isPro && billing.hasCustomer && (
          <div className="text-sm">
            <StripeButton action={openPortal} label="See past invoices" />
          </div>
        )}
      </div>
    </section>
  );
}
