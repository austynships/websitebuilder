import { telHref } from "@/lib/sites/links";
import { list, s, TextLink } from "./ui";

export type FooterProps = {
  businessName: string;
  tagline: string;
  phone: string;
  email: string;
  address: string;
  links: { label: string; href: string }[];
  legal: string;
};

export function Footer(props: FooterProps) {
  const links = list<{ label: string; href: string }>(props.links);
  const tel = telHref(s(props.phone));
  return (
    <footer className="mt-auto bg-[var(--site-text)] px-5 py-14 text-[var(--site-bg)] sm:px-8">
      <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="text-xl font-bold" style={{ fontFamily: "var(--site-font-heading)" }}>{s(props.businessName)}</p>
          {s(props.tagline) && <p className="mt-3 max-w-sm opacity-75">{s(props.tagline)}</p>}
        </div>
        {links.length > 0 && (
          <nav aria-label="Footer">
            <p className="mb-3 text-sm font-bold uppercase tracking-wider opacity-60">Explore</p>
            <ul className="space-y-2">
              {links.map((l, i) => (
                <li key={i}>
                  <TextLink label={s(l.label)} href={s(l.href)} className="opacity-85 hover:opacity-100 hover:underline" />
                </li>
              ))}
            </ul>
          </nav>
        )}
        <div>
          <p className="mb-3 text-sm font-bold uppercase tracking-wider opacity-60">Contact</p>
          <ul className="space-y-2 opacity-85">
            {s(props.phone) && <li>{tel ? <a href={tel} className="hover:underline">{s(props.phone)}</a> : s(props.phone)}</li>}
            {s(props.email) && <li><a href={`mailto:${s(props.email)}`} className="break-all hover:underline">{s(props.email)}</a></li>}
            {s(props.address) && <li className="whitespace-pre-line">{s(props.address)}</li>}
          </ul>
        </div>
      </div>
      {s(props.legal) && (
        <p className="mx-auto mt-12 max-w-6xl border-t border-current/15 pt-6 text-sm opacity-60">{s(props.legal)}</p>
      )}
    </footer>
  );
}
