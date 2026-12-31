"use client";

import type { Config, Fields } from "@puckeditor/core";
import { BLOCK_DEFAULTS } from "@/components/blocks/defaults";
import { renderConfig, type BlockProps } from "@/components/blocks/render-config";
import type { MapLocation } from "@/components/blocks/service-area";
import { ICONS, type IconName } from "@/components/blocks/ui";
import { ImageField } from "./image-field";
import { LocationField } from "./location-field";

// The editing side of each block: fields and defaults. Rendering comes from
// the shared render config, so the editor shows exactly what the site shows.

const text = (label: string, placeholder?: string) => ({ type: "text" as const, label, placeholder });
const area = (label: string, placeholder?: string) => ({ type: "textarea" as const, label, placeholder });
const link = (label: string) => ({ type: "text" as const, label, placeholder: "/contact or https://…" });

const image = (label: string) => ({
  type: "custom" as const,
  label,
  render: ({ value, onChange, readOnly }: { value: string; onChange: (v: string) => void; readOnly?: boolean }) => (
    <ImageField value={value ?? ""} onChange={onChange} label={label} readOnly={readOnly} />
  ),
});

const links = {
  type: "array" as const,
  label: "Links",
  max: 8,
  arrayFields: { label: text("Text"), href: link("Goes to") },
  defaultItemProps: { label: "New link", href: "/" },
  getItemSummary: (item: { label: string }) => item.label || "Link",
};

const ICON_OPTIONS = (Object.keys(ICONS) as IconName[])
  .filter((k) => !["phone", "mail", "pin", "check"].includes(k))
  .map((k) => ({ label: k[0].toUpperCase() + k.slice(1), value: k }));

const fields: { [K in keyof BlockProps]: Fields<BlockProps[K]> } = {
  Header: {
    businessName: text("Business name"),
    logo: image("Logo (optional)"),
    links,
    phone: text("Phone number"),
    ctaLabel: text("Button text"),
    ctaHref: link("Button goes to"),
  },
  Hero: {
    eyebrow: text("Small heading"),
    heading: area("Main heading"),
    text: area("Text"),
    primaryLabel: text("Main button text"),
    primaryHref: link("Main button goes to"),
    secondaryLabel: text("Second button text"),
    secondaryHref: link("Second button goes to"),
    highlights: {
      type: "array",
      label: "Highlights",
      max: 4,
      arrayFields: { text: text("Highlight") },
      defaultItemProps: { text: "Free estimates" },
      getItemSummary: (item) => item.text || "Highlight",
    },
    image: image("Image"),
    imageAlt: text("Image description (for screen readers)", "e.g. Technician fixing a kitchen sink"),
    layout: {
      type: "radio",
      label: "Layout",
      options: [
        { label: "Photo beside text", value: "split" },
        { label: "Full-width photo", value: "photo" },
      ],
    },
  },
  Services: {
    heading: text("Heading"),
    intro: area("Intro"),
    items: {
      type: "array",
      label: "Services",
      max: 12,
      arrayFields: {
        icon: { type: "select", label: "Icon", options: ICON_OPTIONS },
        title: text("Service"),
        description: area("Description"),
      },
      defaultItemProps: { icon: "star", title: "New service", description: "Describe what's included and who it's for." },
      getItemSummary: (item) => item.title || "Service",
    },
    ctaLabel: text("Button text (optional)"),
    ctaHref: link("Button goes to"),
  },
  Gallery: {
    heading: text("Heading"),
    intro: area("Intro"),
    images: {
      type: "array",
      label: "Photos",
      max: 12,
      arrayFields: {
        image: image("Photo"),
        alt: text("Photo description (for screen readers)"),
        caption: text("Caption (optional)"),
      },
      defaultItemProps: { image: "", alt: "", caption: "" },
      getItemSummary: (item, i) => item.caption || item.alt || `Photo ${(i ?? 0) + 1}`,
    },
  },
  Testimonials: {
    heading: text("Heading"),
    intro: area("Intro"),
    items: {
      type: "array",
      label: "Reviews",
      max: 9,
      arrayFields: {
        quote: area("Review (use real reviews only)"),
        name: text("Customer name"),
        detail: text("Detail", "e.g. Kitchen remodel, Springfield"),
      },
      defaultItemProps: { quote: "", name: "", detail: "" },
      getItemSummary: (item, i) => item.name || `Review ${(i ?? 0) + 1}`,
    },
  },
  ContactForm: {
    heading: text("Heading"),
    intro: area("Intro"),
    askPhone: {
      type: "radio",
      label: "Ask for a phone number",
      options: [
        { label: "Yes", value: "yes" },
        { label: "No", value: "no" },
      ],
    },
    buttonLabel: text("Button text"),
    phone: text("Phone number"),
    email: text("Email address"),
    address: area("Address (optional)"),
    hours: area("Opening hours (optional)"),
  },
  ServiceArea: {
    heading: text("Heading"),
    intro: area("Intro"),
    areas: {
      type: "array",
      label: "Areas",
      max: 30,
      arrayFields: { name: text("Town or neighbourhood") },
      defaultItemProps: { name: "New area" },
      getItemSummary: (item) => item.name || "Area",
    },
    location: {
      type: "custom",
      label: "Map",
      render: ({ value, onChange, readOnly }: { value: MapLocation; onChange: (v: MapLocation) => void; readOnly?: boolean }) => (
        <LocationField value={value ?? null} onChange={onChange} readOnly={readOnly} />
      ),
    },
  },
  Listings: {
    heading: text("Heading"),
    intro: area("Intro"),
    items: {
      type: "array",
      label: "Properties",
      max: 12,
      arrayFields: {
        image: image("Photo"),
        alt: text("Photo description (for screen readers)"),
        status: text("Label", "e.g. For sale, Sold, For rent"),
        price: text("Price", "e.g. $425,000"),
        address: text("Address"),
        beds: text("Bedrooms"),
        baths: text("Bathrooms"),
        size: text("Size", "e.g. 1,850 sq ft"),
        href: link("Details link (optional)"),
      },
      defaultItemProps: { image: "", alt: "", status: "For sale", price: "", address: "New property", beds: "", baths: "", size: "", href: "" },
      getItemSummary: (item) => item.address || item.price || "Property",
    },
    ctaLabel: text("Button text (optional)"),
    ctaHref: link("Button goes to"),
  },
  Stats: {
    heading: text("Heading (optional)"),
    items: {
      type: "array",
      label: "Numbers",
      max: 4,
      arrayFields: { value: text("Number", "e.g. 250+"), label: text("What it counts", "e.g. Homes sold") },
      defaultItemProps: { value: "100+", label: "Something you're proud of" },
      getItemSummary: (item) => [item.value, item.label].filter(Boolean).join(" ") || "Number",
    },
  },
  AgentProfile: {
    image: image("Photo"),
    imageAlt: text("Photo description (for screen readers)", "e.g. Taylor smiling outside a home"),
    eyebrow: text("Small heading"),
    name: text("Name"),
    role: text("Job title"),
    bio: area("About (leave a blank line between paragraphs)"),
    credentials: {
      type: "array",
      label: "Credentials",
      max: 6,
      arrayFields: { text: text("Credential") },
      defaultItemProps: { text: "Licensed agent" },
      getItemSummary: (item) => item.text || "Credential",
    },
    phone: text("Phone number"),
    email: text("Email address"),
    ctaLabel: text("Button text (optional)"),
    ctaHref: link("Button goes to"),
  },
  Footer: {
    businessName: text("Business name"),
    tagline: area("Short description"),
    phone: text("Phone number"),
    email: text("Email address"),
    address: area("Address (optional)"),
    links,
    legal: text("Small print"),
  },
};

const LABELS: Record<keyof BlockProps, string> = {
  Header: "Header",
  Hero: "Hero",
  Services: "Services",
  Gallery: "Gallery",
  Testimonials: "Testimonials",
  ContactForm: "Contact form",
  ServiceArea: "Map / Service area",
  Listings: "Property listings",
  Stats: "Stats band",
  AgentProfile: "Agent / team profile",
  Footer: "Footer",
};

function withEditing<K extends keyof BlockProps>(name: K) {
  return {
    ...renderConfig.components[name],
    label: LABELS[name],
    fields: fields[name],
    defaultProps: BLOCK_DEFAULTS[name],
  };
}

export const editorConfig: Config<BlockProps> = {
  root: { ...renderConfig.root, fields: {} },
  categories: {
    layout: { title: "Layout", components: ["Header", "Footer"] },
    content: {
      title: "Sections",
      components: ["Hero", "Services", "Gallery", "Testimonials", "ContactForm", "ServiceArea", "Listings", "Stats", "AgentProfile"],
    },
  },
  components: {
    Header: withEditing("Header"),
    Hero: withEditing("Hero"),
    Services: withEditing("Services"),
    Gallery: withEditing("Gallery"),
    Testimonials: withEditing("Testimonials"),
    ContactForm: withEditing("ContactForm"),
    ServiceArea: withEditing("ServiceArea"),
    Listings: withEditing("Listings"),
    Stats: withEditing("Stats"),
    AgentProfile: withEditing("AgentProfile"),
    Footer: withEditing("Footer"),
  },
};
