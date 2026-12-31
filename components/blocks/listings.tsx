import { ButtonLink, list, s, Section, SectionHeading, SiteImage, TextLink } from "./ui";

export type ListingsProps = {
  heading: string;
  intro: string;
  items: {
    image: string;
    alt: string;
    status: string;
    price: string;
    address: string;
    beds: string;
    baths: string;
    size: string;
    href: string;
  }[];
  ctaLabel: string;
  ctaHref: string;
};

type Item = ListingsProps["items"][number];

/** Property cards: photo, status, price, address and key facts. */
export function Listings(props: ListingsProps & { editing: boolean }) {
  const items = list<Item>(props.items).filter((l) => s(l.address).trim() || s(l.price).trim() || props.editing);
  if (!props.editing && items.length === 0) return null;
  return (
    <Section>
      <SectionHeading heading={s(props.heading)} intro={s(props.intro)} />
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((l, i) => {
          const facts = [
            s(l.beds) && `${s(l.beds)} bed${s(l.beds) === "1" ? "" : "s"}`,
            s(l.baths) && `${s(l.baths)} bath${s(l.baths) === "1" ? "" : "s"}`,
            s(l.size),
          ].filter(Boolean);
          return (
            <li key={i} className="site-surface group flex flex-col overflow-hidden">
              <div className="relative overflow-hidden">
                <SiteImage
                  path={s(l.image)}
                  alt={s(l.alt)}
                  editing={props.editing}
                  sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw"
                  placeholder="Add a photo of the home"
                  className="aspect-[4/3] w-full transition duration-500 group-hover:scale-[1.03]"
                />
                {s(l.status) && (
                  <span className="absolute left-3 top-3 rounded-full bg-[var(--site-primary)] px-3 py-1 text-xs font-bold uppercase tracking-wide text-[var(--site-on-primary)] shadow">
                    {s(l.status)}
                  </span>
                )}
              </div>
              <div className="flex flex-1 flex-col p-5 sm:p-6">
                {s(l.price) && <p className="site-accent text-2xl font-bold">{s(l.price)}</p>}
                {s(l.address) && <h3 className="mt-1 text-lg font-semibold">{s(l.address)}</h3>}
                {facts.length > 0 && (
                  <p className="site-muted mt-3 flex flex-wrap gap-x-3 gap-y-1 border-t border-[var(--site-border)] pt-3 text-sm">
                    {facts.map((f, j) => (
                      <span key={j}>{f}</span>
                    ))}
                  </p>
                )}
                <TextLink label={s(l.href) ? "View details →" : ""} href={s(l.href)} className="site-accent mt-4 font-semibold underline-offset-4 hover:underline" />
              </div>
            </li>
          );
        })}
      </ul>
      {s(props.ctaLabel) && (
        <div className="mt-10">
          <ButtonLink label={s(props.ctaLabel)} href={s(props.ctaHref)} variant="outline" />
        </div>
      )}
    </Section>
  );
}
