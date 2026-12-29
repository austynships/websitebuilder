import { telHref } from "@/lib/sites/links";
import { ButtonLink, Icon, list, s, SiteImage, TextLink } from "./ui";

export type HeaderProps = {
  businessName: string;
  logo: string;
  links: { label: string; href: string }[];
  phone: string;
  ctaLabel: string;
  ctaHref: string;
};

export function Header(props: HeaderProps & { editing: boolean }) {
  const name = s(props.businessName);
  const phone = s(props.phone);
  const links = list<{ label: string; href: string }>(props.links);
  const tel = telHref(phone);
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--site-border)] bg-[var(--site-bg)]/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
        {/* A customer site's own home page, not an app route, so a plain link. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className="flex min-w-0 items-center gap-3 font-bold no-underline">
          {props.logo ? (
            <SiteImage path={props.logo} alt={name} editing={props.editing} className="h-10 w-auto max-w-40" eager sizes="160px" />
          ) : null}
          <span className="truncate text-lg" style={{ fontFamily: "var(--site-font-heading)" }}>
            {name}
          </span>
        </a>

        <nav aria-label="Main" className="hidden items-center gap-7 text-[15px] font-medium lg:flex">
          {links.map((l, i) => (
            <TextLink key={i} label={s(l.label)} href={s(l.href)} className="opacity-80 transition hover:opacity-100" />
          ))}
        </nav>

        <div className="hidden items-center gap-4 lg:flex">
          {tel && (
            <a href={tel} className="flex items-center gap-2 font-semibold">
              <Icon name="phone" className="size-4 site-accent" />
              {phone}
            </a>
          )}
          <ButtonLink label={s(props.ctaLabel)} href={s(props.ctaHref)} />
        </div>

        {/* Small screens: a menu that works without JavaScript. */}
        <details className="group relative lg:hidden">
          <summary className="flex cursor-pointer list-none items-center gap-2 rounded-[var(--site-radius)] border border-[var(--site-border)] px-3 py-2 text-sm font-semibold [&::-webkit-details-marker]:hidden">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M4 7h16M4 12h16M4 17h16" className="group-open:hidden" />
              <path d="M6 6l12 12M18 6 6 18" className="hidden group-open:block" />
            </svg>
            Menu
          </summary>
          <div className="site-surface absolute right-0 top-full mt-2 flex w-64 flex-col gap-1 p-3 shadow-xl">
            {links.map((l, i) => (
              <TextLink key={i} label={s(l.label)} href={s(l.href)} className="rounded-[var(--site-radius)] px-3 py-2.5 font-medium hover:bg-[var(--site-tint)]" />
            ))}
            {tel && (
              <a href={tel} className="flex items-center gap-2 px-3 py-2.5 font-semibold">
                <Icon name="phone" className="size-4 site-accent" />
                {phone}
              </a>
            )}
            <div className="mt-1 [&>a]:w-full">
              <ButtonLink label={s(props.ctaLabel)} href={s(props.ctaHref)} />
            </div>
          </div>
        </details>
      </div>
    </header>
  );
}
