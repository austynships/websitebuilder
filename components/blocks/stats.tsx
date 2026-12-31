import { list, s } from "./ui";

export type StatsProps = {
  heading: string;
  items: { value: string; label: string }[];
};

/** A band of big numbers on the site's main colour. */
export function Stats(props: StatsProps & { editing: boolean }) {
  const items = list<StatsProps["items"][number]>(props.items).filter((i) => s(i.value).trim() || props.editing);
  if (!props.editing && items.length === 0) return null;
  return (
    <section aria-label={s(props.heading) || "Key numbers"} className="bg-[var(--site-primary)] px-5 py-14 text-[var(--site-on-primary)] sm:px-8 md:py-16">
      <div className="mx-auto w-full max-w-6xl">
        {s(props.heading) && <h2 className="mb-10 text-center text-2xl font-bold sm:text-3xl">{s(props.heading)}</h2>}
        <dl className={`grid gap-8 text-center sm:grid-cols-2 ${items.length >= 4 ? "lg:grid-cols-4" : items.length === 3 ? "lg:grid-cols-3" : ""}`}>
          {items.map((item, i) => (
            <div key={i} className="flex flex-col-reverse gap-1">
              <dt className="text-sm font-semibold uppercase tracking-[0.12em] opacity-85">{s(item.label)}</dt>
              <dd className="text-4xl font-bold sm:text-5xl" style={{ fontFamily: "var(--site-font-heading), serif" }}>
                {s(item.value)}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
