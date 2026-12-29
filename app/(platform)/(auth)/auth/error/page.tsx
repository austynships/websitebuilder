import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Link expired" };

export default function AuthErrorPage() {
  return (
    <div className="text-center">
      <div aria-hidden="true" className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-amber-100 text-2xl">⏳</div>
      <h1 className="crd-display mt-5 text-3xl font-extrabold">That link didn&apos;t work</h1>
      <p className="mt-3 text-[#011B52]/70">
        It may have expired or already been used. Links in our emails work once and expire after an hour.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link href="/login" className="rounded-xl bg-[#FF6301] px-6 py-3 font-bold text-[#011B52]">Log in</Link>
        <Link href="/forgot-password" className="rounded-xl border border-[#011B52]/15 px-6 py-3 font-semibold">Reset password</Link>
      </div>
    </div>
  );
}
