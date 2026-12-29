import Link from "next/link";

export default function SiteNotFound() {
  return (
    <div className="rounded-3xl bg-white p-10 text-center shadow-sm">
      <h1 className="crd-display text-2xl font-extrabold">Site not found</h1>
      <p className="mt-2 text-[#011B52]/65">It may have been deleted, or it belongs to another account.</p>
      <Link href="/dashboard" className="mt-6 inline-block rounded-xl bg-[#FF6301] px-5 py-3 text-sm font-bold text-[#011B52]">
        Back to your sites
      </Link>
    </div>
  );
}
