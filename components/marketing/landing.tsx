import Image from "next/image";
import { Bricolage_Grotesque } from "next/font/google";
import { WaitlistForm } from "./waitlist-form";
import logo from "./assets/logo.png";
import logoLight from "./assets/logo-light.png";
import rocketLight from "./assets/rocket-light.png";
import "./landing.css";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-cr-display",
});

// Deterministic star field, so server and client render the same markup.
const STARS = Array.from({ length: 70 }, (_, i) => {
  const r = (n: number) => {
    const x = Math.sin(i * 9301 + n * 49297) * 233280;
    return x - Math.floor(x);
  };
  return {
    top: `${(r(1) * 100).toFixed(2)}%`,
    left: `${(r(2) * 100).toFixed(2)}%`,
    size: r(3) < 0.85 ? 2 : 3,
    duration: `${(3 + r(4) * 4).toFixed(1)}s`,
    delay: `${(r(5) * 5).toFixed(1)}s`,
  };
});

const FEATURES = [
  {
    title: "Drag-and-drop editor",
    body: "Build pages from ready-made blocks: heroes, services, reviews, galleries, FAQs and more. No code, ever.",
    icon: "M4 5a1 1 0 0 1 1-1h6v7H4V5Zm9-1h6a1 1 0 0 1 1 1v3h-7V4Zm0 6h7v9a1 1 0 0 1-1 1h-6V10ZM4 13h7v7H5a1 1 0 0 1-1-1v-6Z",
  },
  {
    title: "Your own domain",
    body: "Start on a free address the moment you sign up, then connect your own domain with automatic HTTPS.",
    icon: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 0c2.5 2.4 3.75 5.4 3.75 9s-1.25 6.6-3.75 9m0-18C9.5 5.4 8.25 8.4 8.25 12s1.25 6.6 3.75 9M3.5 9h17M3.5 15h17",
  },
  {
    title: "One-click publish",
    body: "Hit publish and your changes are live instantly. No builds, no waiting, no breaking things.",
    icon: "M13 2 4.5 13.5H11L10 22l8.5-11.5H12L13 2Z",
  },
  {
    title: "Leads to your inbox",
    body: "Contact forms email you every enquiry the moment it arrives, with spam protection built in.",
    icon: "M3.5 6.5A1.5 1.5 0 0 1 5 5h14a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5v-11Zm0 .5 8.5 6 8.5-6",
  },
  {
    title: "Fast on every screen",
    body: "Every site is mobile-ready, quick to load and set up for search engines out of the box.",
    icon: "M8 3h8a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 16 21H8a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 8 3Zm3 15h2",
  },
  {
    title: "Simple, fair pricing",
    body: "Start free. Upgrade when you're ready for your own domain. No surprise fees or long contracts.",
    icon: "M12 3v18m4.5-14.5H10a2.75 2.75 0 0 0 0 5.5h4a2.75 2.75 0 0 1 0 5.5H7",
  },
];

const STEPS = [
  { n: "01", title: "Pick a design", body: "Start from a layout made for businesses like yours." },
  { n: "02", title: "Make it yours", body: "Add your services, photos, colours and contact details." },
  { n: "03", title: "Hit launch", body: "Go live on your own domain in minutes, not weeks." },
];

function Icon({ d }: { d: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-6">
      <path d={d} />
    </svg>
  );
}

function BrowserMockup() {
  return (
    <div className="relative">
      {/* Illustration of a site built with ClickRockets. */}
      <div className="overflow-hidden rounded-2xl border border-white/15 bg-white shadow-2xl shadow-black/40" aria-hidden="true">
        <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
          <span className="size-3 rounded-full bg-[#ff5f57]" />
          <span className="size-3 rounded-full bg-[#febc2e]" />
          <span className="size-3 rounded-full bg-[#28c840]" />
          <div className="ml-3 flex-1 truncate rounded-md bg-white px-3 py-1 text-xs text-slate-500 ring-1 ring-slate-200">
            🔒 bluewaveplumbing.com
          </div>
        </div>
        <div className="bg-[#1d4ed8] px-6 py-8 text-white">
          <div className="mb-6 flex items-center justify-between text-xs font-semibold opacity-90">
            <span>Blue Wave Plumbing</span>
            <span className="hidden gap-4 sm:flex"><span>Services</span><span>Reviews</span><span>Contact</span></span>
          </div>
          <div className="cr-display text-2xl font-bold leading-tight sm:text-3xl">Fast, friendly plumbing<br />across the city.</div>
          <div className="mt-4 inline-block rounded-lg bg-white px-4 py-2 text-xs font-bold text-[#1d4ed8]">Book a visit</div>
        </div>
        <div className="grid grid-cols-3 gap-3 p-5">
          {["Leaks & repairs", "Boilers", "Bathrooms"].map((s) => (
            <div key={s} className="rounded-xl bg-slate-100 p-3">
              <div className="mb-2 size-6 rounded-md bg-[#1d4ed8]/15" />
              <div className="text-[11px] font-semibold text-slate-700">{s}</div>
              <div className="mt-1.5 h-1.5 w-4/5 rounded bg-slate-200" />
              <div className="mt-1 h-1.5 w-3/5 rounded bg-slate-200" />
            </div>
          ))}
        </div>
      </div>

      <div className="cr-bob absolute -left-8 -top-7 hidden rounded-xl bg-white px-4 py-3 shadow-xl shadow-black/30 sm:block" style={{ ["--delay" as string]: "0.6s" }} aria-hidden="true">
        <div className="flex items-center gap-2 text-xs font-bold text-[#011B52]">
          <span className="flex size-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">✓</span>
          Published · live now
        </div>
      </div>
      <div className="cr-bob absolute -bottom-6 -right-4 rounded-xl bg-white px-4 py-3 shadow-xl shadow-black/30" aria-hidden="true">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-[#FF6301]">New enquiry</div>
        <div className="text-xs font-bold text-[#011B52]">“Can you fix a leak this week?”</div>
      </div>
    </div>
  );
}

export function Landing() {
  return (
    <div className={`cr-page ${display.variable} flex min-h-full flex-1 flex-col bg-[#f7f8fc] text-[#011B52]`}>
      {/* ---------- Hero ---------- */}
      <section className="cr-space relative overflow-hidden text-white">
        <div className="cr-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {STARS.map((s, i) => (
            <span
              key={i}
              className="cr-star"
              style={{ top: s.top, left: s.left, width: s.size, height: s.size, ["--d" as string]: s.duration, ["--delay" as string]: s.delay }}
            />
          ))}
          <span className="cr-shooting-star" style={{ top: "12%", left: "92%", ["--delay" as string]: "1.5s" }} />
          <span className="cr-shooting-star" style={{ top: "4%", left: "60%", ["--delay" as string]: "6s" }} />
        </div>

        <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-6">
          <a href="#top" className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF6301]">
            <Image src={logoLight} alt="ClickRockets" priority className="h-8 w-auto sm:h-9" />
          </a>
          <a
            href="#join"
            className="rounded-full border border-white/20 bg-white/5 px-5 py-2 text-sm font-semibold backdrop-blur transition hover:border-[#FF6301] hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6301]"
          >
            Join the waitlist
          </a>
        </header>

        <div id="top" className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-16 px-6 pb-28 pt-10 lg:grid-cols-[1.05fr_1fr] lg:pb-36 lg:pt-16">
          <div>
            <p className="cr-rise mb-6 inline-flex items-center gap-2 rounded-full border border-[#FF6301]/40 bg-[#FF6301]/10 px-4 py-1.5 text-sm font-semibold text-[#ffb27f]" style={{ ["--i" as string]: 0 }}>
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#FF6301] opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-[#FF6301]" />
              </span>
              Launching soon
            </p>
            <h1 className="cr-display cr-rise text-5xl font-extrabold leading-[1.02] sm:text-6xl lg:text-7xl" style={{ ["--i" as string]: 1 }}>
              Launch your business website at <span className="cr-gradient-text">rocket speed.</span>
            </h1>
            <p className="cr-rise mt-6 max-w-xl text-lg leading-relaxed text-white/75 sm:text-xl" style={{ ["--i" as string]: 2 }}>
              ClickRockets is the website builder for local businesses and the agencies that serve them. Pick a design, add
              your details and go live on your own domain. No developer, no plugins, no headaches.
            </p>
            <div className="cr-rise mt-10 max-w-xl" style={{ ["--i" as string]: 3 }}>
              <WaitlistForm source="landing-hero" tone="dark" />
            </div>
            <ul className="cr-rise mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/65" style={{ ["--i" as string]: 4 }}>
              {["Free to start", "Your own domain", "Leads straight to your inbox"].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <span aria-hidden="true" className="text-[#FF6301]">✦</span>
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
            <div className="cr-orbit pointer-events-none absolute -inset-10 hidden lg:block" aria-hidden="true">
              <span className="cr-orbit-dot" />
            </div>
            <div className="pointer-events-none absolute -right-8 -top-24 z-20 w-40 sm:w-52 lg:-right-14 lg:-top-28 lg:w-60" aria-hidden="true">
              <div className="cr-float relative">
                <div className="cr-engine-glow absolute -bottom-4 -left-4 size-32 rounded-full blur-xl" />
                <Image src={rocketLight} alt="" priority className="relative h-auto w-full drop-shadow-[0_10px_30px_rgba(255,99,1,0.35)]" />
              </div>
            </div>
            <BrowserMockup />
          </div>
        </div>

        {/* Curved horizon into the light section. */}
        <svg className="absolute inset-x-0 bottom-0 h-16 w-full text-[#f7f8fc] sm:h-24" viewBox="0 0 1440 96" preserveAspectRatio="none" aria-hidden="true">
          <path fill="currentColor" d="M0 96h1440V40C1200 88 960 96 720 96S240 88 0 40v56Z" />
        </svg>
      </section>

      <main>
        {/* ---------- Features ---------- */}
        <section aria-labelledby="features-title" className="mx-auto w-full max-w-7xl px-6 py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#d14f00]">Everything on board</p>
            <h2 id="features-title" className="cr-display mt-3 text-4xl font-extrabold sm:text-5xl">
              All you need to get found and get leads
            </h2>
            <p className="mt-4 text-lg text-[#011B52]/70">
              A great-looking site, your own domain and a steady flow of enquiries, without hiring a web developer.
            </p>
          </div>
          <ul className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <li key={f.title} className="cr-card rounded-3xl border border-[#011B52]/8 bg-white p-7 shadow-sm">
                <div className="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF6301] to-[#ff9a3c] text-white shadow-lg shadow-[#FF6301]/30">
                  <Icon d={f.icon} />
                </div>
                <h3 className="cr-display mt-5 text-xl font-bold">{f.title}</h3>
                <p className="mt-2 leading-relaxed text-[#011B52]/70">{f.body}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* ---------- How it works ---------- */}
        <section aria-labelledby="steps-title" className="bg-white">
          <div className="mx-auto w-full max-w-7xl px-6 py-24">
            <div className="grid items-center gap-14 lg:grid-cols-[1fr_1.4fr]">
              <div>
                <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#d14f00]">Countdown</p>
                <h2 id="steps-title" className="cr-display mt-3 text-4xl font-extrabold sm:text-5xl">
                  From idea to online in three steps
                </h2>
                <p className="mt-4 text-lg text-[#011B52]/70">
                  You know your business. We handle the hosting, security, speed and everything else that makes a website work.
                </p>
              </div>
              <ol className="relative grid gap-6 sm:grid-cols-3">
                <div className="absolute left-0 right-0 top-8 hidden h-px bg-gradient-to-r from-transparent via-[#FF6301]/50 to-transparent sm:block" aria-hidden="true" />
                {STEPS.map((s) => (
                  <li key={s.n} className="relative">
                    <div className="cr-display relative flex size-16 items-center justify-center rounded-2xl bg-[#011B52] text-xl font-extrabold text-white shadow-xl shadow-[#011B52]/25">
                      {s.n}
                    </div>
                    <h3 className="cr-display mt-5 text-xl font-bold">{s.title}</h3>
                    <p className="mt-2 leading-relaxed text-[#011B52]/70">{s.body}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* ---------- Roadmap teaser ---------- */}
        <section aria-labelledby="roadmap-title" className="mx-auto w-full max-w-7xl px-6 py-24">
          <div className="grid items-center gap-10 rounded-[2rem] border border-[#011B52]/8 bg-white p-8 shadow-sm sm:p-12 lg:grid-cols-2">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#d14f00]">The flight plan</p>
              <h2 id="roadmap-title" className="cr-display mt-3 text-3xl font-extrabold sm:text-4xl">
                Websites are just liftoff
              </h2>
              <p className="mt-4 text-lg text-[#011B52]/70">
                We&apos;re building ClickRockets into one home for growing your business online. Join the waitlist to shape
                what comes next.
              </p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {[
                { t: "Website builder", s: "First launch" },
                { t: "Custom domains", s: "First launch" },
                { t: "Lead forms", s: "First launch" },
                { t: "CRM & contacts", s: "On the roadmap" },
                { t: "Funnels", s: "On the roadmap" },
                { t: "Automations", s: "On the roadmap" },
              ].map((r) => {
                const live = r.s === "First launch";
                return (
                  <li key={r.t} className="flex items-center justify-between gap-3 rounded-2xl bg-[#f7f8fc] px-4 py-3">
                    <span className="font-semibold">{r.t}</span>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${
                        live ? "bg-[#FF6301] text-[#011B52]" : "bg-[#011B52]/8 text-[#011B52]/70"
                      }`}
                    >
                      {r.s}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* ---------- Final call to action ---------- */}
        <section id="join" aria-labelledby="join-title" className="px-6 pb-24">
          <div className="cr-space relative mx-auto max-w-5xl overflow-hidden rounded-[2rem] px-6 py-16 text-center text-white shadow-2xl shadow-[#011B52]/30 sm:px-16">
            <div className="cr-grid pointer-events-none absolute inset-0" aria-hidden="true" />
            <div className="relative">
              <Image src={rocketLight} alt="" className="cr-float mx-auto h-auto w-24" aria-hidden="true" />
              <h2 id="join-title" className="cr-display mt-6 text-4xl font-extrabold sm:text-5xl">
                Be first in line for launch
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-lg text-white/75">
                Join the waitlist for early access and launch pricing. One email when we&apos;re ready, no spam.
              </p>
              <div className="mx-auto mt-10 max-w-xl text-left">
                <WaitlistForm source="landing-footer" tone="dark" />
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#011B52]/8 bg-white">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-4 px-6 py-8 sm:flex-row">
          <Image src={logo} alt="ClickRockets" className="h-7 w-auto" />
          <p className="text-sm text-[#011B52]/60">© 2026 ClickRockets. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
