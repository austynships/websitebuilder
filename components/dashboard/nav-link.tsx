"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Props = { href: string; icon: string; children: React.ReactNode; exact?: boolean };

export function NavLink({ href, icon, children, exact }: Props) {
  const pathname = usePathname();
  const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6301] ${
        active ? "bg-white/12 text-white shadow-inner shadow-white/5" : "text-white/65 hover:bg-white/6 hover:text-white"
      }`}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`size-5 ${active ? "text-[#FF6301]" : ""}`}>
        <path d={icon} />
      </svg>
      {children}
    </Link>
  );
}
