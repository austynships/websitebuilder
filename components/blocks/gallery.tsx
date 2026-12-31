import { list, s, Section, SectionHeading, SiteImage } from "./ui";

export type GalleryProps = {
  heading: string;
  intro: string;
  images: { image: string; alt: string; caption: string }[];
};

export function Gallery(props: GalleryProps & { editing: boolean }) {
  const images = list<GalleryProps["images"][number]>(props.images).filter((img) => props.editing || img.image);
  if (!props.editing && images.length === 0) return null;
  return (
    <Section>
      <SectionHeading heading={s(props.heading)} intro={s(props.intro)} />
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {images.map((img, i) => (
          <li key={i} className={i === 0 ? "col-span-2 row-span-2 lg:col-span-2" : ""}>
            <figure className="flex h-full flex-col">
              <SiteImage
                path={s(img.image)}
                alt={s(img.alt)}
                editing={props.editing}
                sizes={i === 0 ? "(min-width: 1024px) 760px, 100vw" : "(min-width: 1024px) 380px, 50vw"}
                className={`site-radius-lg w-full ${i === 0 ? "aspect-square sm:aspect-[4/3] lg:aspect-auto lg:min-h-0 lg:flex-1" : "aspect-square"}`}
              />
              {s(img.caption) && <figcaption className="site-muted mt-2 text-sm">{s(img.caption)}</figcaption>}
            </figure>
          </li>
        ))}
      </ul>
    </Section>
  );
}
