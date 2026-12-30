import { list, s, Section, SectionHeading } from "./ui";

export type TestimonialsProps = {
  heading: string;
  intro: string;
  items: { quote: string; name: string; detail: string }[];
};

/** Template text starts with this, so it's clearly a placeholder and never a made-up review. */
export const PLACEHOLDER_PREFIX = "Placeholder:";

export function Testimonials(props: TestimonialsProps & { editing: boolean }) {
  // Sample reviews are only ever shown in the editor, never to visitors.
  const items = list<TestimonialsProps["items"][number]>(props.items).filter(
    (t) => s(t.quote).trim() && (props.editing || !s(t.quote).trim().startsWith(PLACEHOLDER_PREFIX)),
  );
  if (!props.editing && items.length === 0) return null;
  return (
    <Section tint>
      <SectionHeading heading={s(props.heading)} intro={s(props.intro)} center />
      <ul className="grid gap-5 md:grid-cols-3">
        {items.map((t, i) => {
          const placeholder = s(t.quote).trim().startsWith(PLACEHOLDER_PREFIX);
          return (
            <li key={i} className={`site-surface flex flex-col p-7 ${placeholder ? "border-dashed" : ""}`}>
              {placeholder && (
                <span className="mb-4 self-start rounded-full border border-dashed border-current px-3 py-1 text-xs font-bold uppercase tracking-wide site-muted">
                  Sample text
                </span>
              )}
              <svg aria-hidden="true" viewBox="0 0 24 24" className="site-accent mb-3 size-8" fill="currentColor">
                <path d="M9.5 6C6.5 7.2 4.5 9.8 4.5 13v5h6v-6h-3c0-1.8 1.2-3.4 3-4.2L9.5 6Zm10 0c-3 1.2-5 3.8-5 7v5h6v-6h-3c0-1.8 1.2-3.4 3-4.2L19.5 6Z" />
              </svg>
              <blockquote className="flex-1 text-lg">
                <p>{s(t.quote)}</p>
              </blockquote>
              <footer className="mt-6 border-t border-[var(--site-border)] pt-4">
                <p className="font-bold">{s(t.name)}</p>
                {s(t.detail) && <p className="site-muted text-sm">{s(t.detail)}</p>}
              </footer>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
