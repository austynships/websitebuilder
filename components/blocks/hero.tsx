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
  /** "split": text beside the photo. "photo": text over a full-width photo. */
  layout: "split" | "photo";
};

export function Hero(props: HeroProps & { editing: boolean }) {
  if (props.layout === "photo") return <PhotoHero {...props} />;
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

/** Headline over a full-width photo, darkened so white text stays readable. */
function PhotoHero(props: HeroProps & { editing: boolean }) {
  const highlights = list<{ text: string }>(props.highlights).filter((h) => s(h.text).trim());
  return (
    <section className="relative isolate flex min-h-[78svh] items-end overflow-hidden bg-[#0f172a] px-5 pb-16 pt-32 text-white sm:px-8 md:items-center md:pb-24">
      <SiteImage
        path={s(props.image)}
        alt={s(props.imageAlt)}
        editing={props.editing}
        eager
        sizes="100vw"
        placeholder="Add a large photo for the background"
        className="absolute inset-0 -z-20 h-full w-full"
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-black/80 via-black/45 to-black/25 md:bg-gradient-to-r md:from-black/75 md:via-black/45 md:to-black/10" />
      <div className="relative mx-auto w-full max-w-6xl">
        <div className="max-w-2xl">
          {s(props.eyebrow) && <p className="mb-4 text-sm font-bold uppercase tracking-[0.18em] text-white/85">{s(props.eyebrow)}</p>}
          <h1 className="text-4xl font-bold sm:text-5xl lg:text-7xl">{s(props.heading)}</h1>
          {s(props.text) && <p className="mt-6 max-w-xl text-lg text-white/85 sm:text-xl">{s(props.text)}</p>}
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink label={s(props.primaryLabel)} href={s(props.primaryHref)} variant="light" />
            <ButtonLink label={s(props.secondaryLabel)} href={s(props.secondaryHref)} variant="outline" />
          </div>
          {highlights.length > 0 && (
            <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-3 border-t border-white/20 pt-6 text-sm font-semibold">
              {highlights.map((h, i) => (
                <li key={i} className="flex items-center gap-2">
                  <span className="flex size-6 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/30">
                    <Icon name="check" className="size-3.5" />
                  </span>
                  {s(h.text)}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
