import Image from "next/image";
import Link from "next/link";
import { displayFont } from "@/lib/fonts";
import logo from "@/components/marketing/assets/logo.png";
import rocketLight from "@/components/marketing/assets/rocket-light.png";
import "@/components/dashboard/dashboard.css";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className={`crd-root ${displayFont.variable} grid min-h-dvh flex-1 bg-white text-[#011B52] lg:grid-cols-[1fr_1.1fr]`}>
      <aside className="crd-hero relative hidden flex-col justify-between overflow-hidden p-12 text-white lg:flex">
        <div className="relative">
          <p className="text-sm font-semibold text-[#ffb27f]">ClickRockets</p>
          <h2 className="crd-display mt-3 max-w-md text-4xl font-extrabold leading-tight">
            Your business website, ready for liftoff.
          </h2>
          <ul className="mt-8 space-y-3 text-white/75">
            {["Build from ready-made blocks", "Go live on your own domain", "Get enquiries straight to your inbox"].map((t) => (
              <li key={t} className="flex items-center gap-3">
                <span aria-hidden="true" className="text-[#FF6301]">✦</span>
                {t}
              </li>
            ))}
          </ul>
        </div>
        <Image src={rocketLight} alt="" aria-hidden="true" className="relative ml-auto h-auto w-64 drop-shadow-[0_10px_30px_rgba(255,99,1,0.35)]" priority />
      </aside>

      <main className="flex flex-col px-6 py-10 sm:px-12">
        <Link href="/login" className="self-start">
          <Image src={logo} alt="ClickRockets" className="h-8 w-auto" priority />
        </Link>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">{children}</div>
      </main>
    </div>
  );
}
