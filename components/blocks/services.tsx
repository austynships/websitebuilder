import { ButtonLink, Icon, type IconName, list, s, Section, SectionHeading } from "./ui";

export type ServicesProps = {
  heading: string;
  intro: string;
  items: { icon: IconName; title: string; description: string }[];
  ctaLabel: string;
  ctaHref: string;
};

export function Services(props: ServicesProps) {
  const items = list<ServicesProps["items"][number]>(props.items);
  return (
    <Section tint>
      <SectionHeading heading={s(props.heading)} intro={s(props.intro)} />
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item, i) => (
          <li key={i} className="site-surface p-6 transition hover:-translate-y-0.5 hover:shadow-lg sm:p-7">
            <span className="mb-5 flex size-12 items-center justify-center rounded-[var(--site-radius)] bg-[var(--site-primary)] text-[var(--site-on-primary)]">
              <Icon name={item.icon} />
            </span>
            <h3 className="text-xl font-bold">{s(item.title)}</h3>
            <p className="site-muted mt-2">{s(item.description)}</p>
          </li>
        ))}
      </ul>
      {s(props.ctaLabel) && (
        <div className="mt-10">
          <ButtonLink label={s(props.ctaLabel)} href={s(props.ctaHref)} />
        </div>
      )}
    </Section>
  );
}
