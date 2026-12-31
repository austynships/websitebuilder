import type { Metadata } from "next";
import { Suspense } from "react";
import { BillingCard } from "@/components/dashboard/billing-card";
import { ChangePassword } from "@/components/dashboard/change-password";
import { DeleteAccount } from "@/components/dashboard/delete-account";
import { proPriceLabel } from "@/lib/billing/price";
import { getBilling, getOverview } from "@/lib/dashboard/data";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage({ searchParams }: PageProps<"/dashboard/account">) {
  return (
    <div className="space-y-8">
      <h1 className="crd-display text-3xl font-extrabold">Account</h1>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-3xl bg-white" aria-busy="true" aria-label="Loading account" />}>
        <AccountContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function AccountContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ user, limits, sites }, billing, price, params] = await Promise.all([getOverview(), getBilling(), proPriceLabel(), searchParams]);
  const checkout = params.checkout === "success" || params.checkout === "canceled" ? params.checkout : null;
  return (
    <>
      <section className="rounded-3xl border border-[#011B52]/8 bg-white p-6 shadow-sm sm:p-8">
        <dl className="grid gap-6 sm:grid-cols-2">
          <div>
            <dt className="text-sm font-semibold text-[#011B52]/60">Email</dt>
            <dd className="mt-1 break-all font-semibold">{user.email}</dd>
          </div>
          <div>
            <dt className="text-sm font-semibold text-[#011B52]/60">Plan</dt>
            <dd className="mt-1 font-semibold">
              {limits.name} · {sites.length} of {limits.maxSites} site{limits.maxSites === 1 ? "" : "s"}
            </dd>
          </div>
        </dl>
      </section>
      <ChangePassword />
      <BillingCard billing={billing} price={price} checkout={checkout} siteCount={sites.length} />
      <DeleteAccount email={user.email} />
    </>
  );
}
