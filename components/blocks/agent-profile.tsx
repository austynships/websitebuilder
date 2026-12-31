import { ButtonLink, Icon, list, s, Section, SiteImage } from "./ui";

export type AgentProfileProps = {
  image: string;
  imageAlt: string;
  eyebrow: string;
  name: string;
  role: string;
  bio: string;
  credentials: { text: string }[];
  phone: string;
  email: string;
  ctaLabel: string;
  ctaHref: string;
};

/** A person: photo, name, role, bio, credentials and how to reach them. */
export function AgentProfile(props: AgentProfileProps & { editing: boolean }) {
  const credentials = list<{ text: string }>(props.credentials).filter((c) => s(c.text).trim());
  const paragraphs = s(props.bio).split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const phone = s(props.phone).trim();
  const email = s(props.email).trim();
  const hasImage = Boolean(s(props.image)) || props.editing;
  return (
    <Section>
      <div className={`grid items-center gap-10 md:gap-16 ${hasImage ? "md:grid-cols-[0.85fr_1.15fr]" : ""}`}>
        {hasImage && (
          <div className="relative mx-auto w-full max-w-sm md:max-w-none">
            <div aria-hidden="true" className="site-radius-lg absolute -bottom-4 -right-4 hidden h-full w-full border-2 border-[var(--site-primary)] md:block" />
            <SiteImage
              path={s(props.image)}
              alt={s(props.imageAlt)}
              editing={props.editing}
              sizes="(min-width: 768px) 420px, 90vw"
              placeholder="Add your photo"
              className="site-radius-lg relative aspect-[4/5] w-full shadow-xl"
            />
          </div>
        )}
        <div>
          {s(props.eyebrow) && <p className="site-accent mb-3 text-sm font-bold uppercase tracking-[0.14em]">{s(props.eyebrow)}</p>}
          {s(props.name) && <h2 className="text-4xl font-bold sm:text-5xl">{s(props.name)}</h2>}
          {s(props.role) && <p className="site-muted mt-2 text-lg font-semibold">{s(props.role)}</p>}
          {paragraphs.map((p, i) => (
            <p key={i} className="site-muted mt-5 text-lg">
              {p}
            </p>
          ))}
          {credentials.length > 0 && (
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {credentials.map((c, i) => (
                <li key={i} className="flex items-start gap-2.5 font-semibold">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-[var(--site-primary)] text-[var(--site-on-primary)]">
                    <Icon name="check" className="size-3.5" />
                  </span>
                  {s(c.text)}
                </li>
              ))}
            </ul>
          )}
          {(phone || email) && (
            <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2 font-semibold">
              {phone && (
                <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="flex items-center gap-2 hover:underline">
                  <Icon name="phone" className="site-accent size-5" />
                  {phone}
                </a>
              )}
              {email && (
                <a href={`mailto:${email}`} className="flex items-center gap-2 break-all hover:underline">
                  <Icon name="mail" className="site-accent size-5" />
                  {email}
                </a>
              )}
            </p>
          )}
          {s(props.ctaLabel) && (
            <div className="mt-8">
              <ButtonLink label={s(props.ctaLabel)} href={s(props.ctaHref)} />
            </div>
          )}
        </div>
      </div>
    </Section>
  );
}
