import { ShowMap } from "./show-map";
import { Icon, list, s, Section, SectionHeading } from "./ui";

export type MapLocation = { label: string; lat: number; lon: number } | null;

export type ServiceAreaProps = {
  heading: string;
  intro: string;
  areas: { name: string }[];
  location: MapLocation;
};

function validLocation(v: unknown): v is NonNullable<MapLocation> {
  if (!v || typeof v !== "object") return false;
  const { lat, lon } = v as Record<string, unknown>;
  return typeof lat === "number" && typeof lon === "number" && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
}

export function ServiceArea(props: ServiceAreaProps & { editing: boolean }) {
  const areas = list<{ name: string }>(props.areas).filter((a) => s(a.name).trim());
  const location = validLocation(props.location) ? props.location : null;
  return (
    <Section label={s(props.heading) || "Service area"}>
      <div className={`grid items-start gap-10 ${location || props.editing ? "lg:grid-cols-2 lg:gap-16" : ""}`}>
        <div>
          <SectionHeading heading={s(props.heading)} intro={s(props.intro)} />
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2">
            {areas.map((a, i) => (
              <li key={i} className="flex items-center gap-2 font-semibold">
                <Icon name="pin" className="site-accent size-5 shrink-0" />
                {s(a.name)}
              </li>
            ))}
          </ul>
        </div>
        {location ? (
          <ShowMap lat={location.lat} lon={location.lon} label={s(location.label) || s(props.heading)} />
        ) : props.editing ? (
          <div className="site-placeholder site-radius-lg flex aspect-[4/3] items-center justify-center p-6 text-center text-sm font-semibold site-muted">
            Optional: set a map location in the panel on the right
          </div>
        ) : null}
      </div>
    </Section>
  );
}
