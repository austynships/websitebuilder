import type { Config } from "@puckeditor/core";
import type { CSSProperties, ReactNode } from "react";
import { fontPair } from "@/lib/sites/fonts";
import { DEFAULT_THEME, parseTheme, themeVars, type Theme } from "@/lib/sites/theme";
import { AgentProfile, type AgentProfileProps } from "./agent-profile";
import { ContactForm, type ContactFormProps } from "./contact-form";
import { Footer, type FooterProps } from "./footer";
import { Gallery, type GalleryProps } from "./gallery";
import { Header, type HeaderProps } from "./header";
import { Hero, type HeroProps } from "./hero";
import { Listings, type ListingsProps } from "./listings";
import { ServiceArea, type ServiceAreaProps } from "./service-area";
import { Services, type ServicesProps } from "./services";
import { Stats, type StatsProps } from "./stats";
import { Testimonials, type TestimonialsProps } from "./testimonials";
import "./site.css";

// How blocks render, shared by the editor and the public site. It holds no
// editor code, so public pages can use it with Puck's server <Render>.

export type BlockProps = {
  Header: HeaderProps;
  Hero: HeroProps;
  Services: ServicesProps;
  Gallery: GalleryProps;
  Testimonials: TestimonialsProps;
  ContactForm: ContactFormProps;
  ServiceArea: ServiceAreaProps;
  Listings: ListingsProps;
  Stats: StatsProps;
  AgentProfile: AgentProfileProps;
  Footer: FooterProps;
};
export { BLOCK_NAMES, type BlockName } from "./names";

/** Site-wide values every block can read, passed as Puck metadata. */
export type SiteMetadata = { theme: Theme; preview?: boolean };

const isPreview = (metadata: unknown) => Boolean((metadata as SiteMetadata | undefined)?.preview);

/** Wraps a page in the site's theme: colours, corners and font pair. */
export function SiteTheme({ theme, children }: { theme: Theme; children: ReactNode }) {
  const fonts = fontPair(theme.fontPair);
  return (
    <div className={`site-root flex flex-col ${fonts.className}`} style={{ ...themeVars(theme), ...fonts.vars } as CSSProperties}>
      {/* One main landmark for the page; the Header and Footer blocks still use <header> and <footer>. */}
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}

export const renderConfig: Config<BlockProps> = {
  root: {
    render: ({ children, puck }) => (
      <SiteTheme theme={(puck?.metadata as SiteMetadata | undefined)?.theme ?? parseTheme(DEFAULT_THEME)}>{children}</SiteTheme>
    ),
  },
  components: {
    Header: { render: (p) => <Header {...p} editing={p.puck.isEditing} /> },
    Hero: { render: (p) => <Hero {...p} editing={p.puck.isEditing} /> },
    Services: { render: (p) => <Services {...p} /> },
    Gallery: { render: (p) => <Gallery {...p} editing={p.puck.isEditing} /> },
    Testimonials: { render: (p) => <Testimonials {...p} editing={p.puck.isEditing} /> },
    ContactForm: {
      // A draft preview shows the form but never sends it.
      render: (p) => <ContactForm {...p} editing={p.puck.isEditing || isPreview(p.puck.metadata)} formId={p.id} />,
    },
    ServiceArea: { render: (p) => <ServiceArea {...p} editing={p.puck.isEditing} /> },
    Listings: { render: (p) => <Listings {...p} editing={p.puck.isEditing} /> },
    Stats: { render: (p) => <Stats {...p} editing={p.puck.isEditing} /> },
    AgentProfile: { render: (p) => <AgentProfile {...p} editing={p.puck.isEditing} /> },
    Footer: { render: (p) => <Footer {...p} /> },
  },
};
