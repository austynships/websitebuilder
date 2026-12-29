import { ButtonLink, Icon, list, s, SiteImage } from "./ui";

export type HeroProps = {
  eyebrow: string;
  heading: string;
  text: string;
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel: string;
  secondaryHref: string;
  highlights: { text: string }[];
  image: string;
  imageAlt: string;
};

export function Hero(props: HeroProps & { editing: boolean }) {
  const highlights = list<{ text: string }>(props.highlights).filter((h) => s(h.text).trim());
  const hasImage = Boolean(props.image) || props.editing;
  return (
    <section className="relative overflow-hidden px-5 pb-16 pt-12 sm:px-8 md:pb-24 md:pt-20">
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-40 size-[34rem] rounded-full opacity-60 blur-3xl" style={{ background: "var(--site-tint)" }} />
      <div className={`relative mx-auto grid max-w-6xl items-center gap-12 ${hasImage ? "lg:grid-cols-[1.05fr_1fr]" : "text-center"}`}>
        <div className={hasImage ? "" : "mx-auto max-w-3xl"}>
          {s(props.eyebrow) && (
            <p className="site-accent mb-4 text-sm font-bold uppercase tracking-[0.14em]">{s(props.eyebrow)}</p>
          )}
          <h1 className="text-4xl font-extrabold sm:text-5xl lg:text-6xl">{s(props.heading)}</h1>
          {s(props.text) && <p className="site-muted mt-6 max-w-xl text-lg sm:text-xl" style={hasImage ? undefined : { marginInline: "auto" }}>{s(props.text)}</p>}
          <div className={`mt-8 flex flex-wrap gap-3 ${hasImage ? "" : "justify-center"}`}>
            <ButtonLink label={s(props.primaryLabel)} href={s(props.primaryHref)} />
            <ButtonLink label={s(props.secondaryLabel)} href={s(props.secondaryHref)} variant="outline" />
          </div>
          {highlights.length > 0 && (
            <ul className={`mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold ${hasImage ? "" : "justify-center"}`}>
              {highlights.map((h, i) => (
                <li key={i} className="flex items-center gap-2">
                  <span className="flex size-6 items-center justify-center rounded-full bg-[var(--site-primary)] text-[var(--site-on-primary)]">
                    <Icon name="check" className="size-3.5" />
                  </span>
                  {s(h.text)}
                </li>
              ))}
            </ul>
          )}
        </div>
        {hasImage && (
          <div className="relative">
            <SiteImage
              path={s(props.image)}
              alt={s(props.imageAlt)}
              editing={props.editing}
              eager
              sizes="(min-width: 1024px) 560px, 100vw"
              placeholder="Add a photo of your work"
              className="site-radius-lg aspect-[4/3] w-full shadow-2xl"
            />
          </div>
        )}
      </div>
    </section>
  );
}
