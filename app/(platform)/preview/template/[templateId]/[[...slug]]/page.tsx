import { Render } from "@puckeditor/core/rsc";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { renderConfig, type SiteMetadata } from "@/components/blocks/render-config";
import { TemplatePreviewFrame } from "@/components/preview/template-preview-bar";
import { TEMPLATE_LIST, TEMPLATES } from "@/templates";

// A template rendered with sample content, so owners can look before they pick.
// Plain typed data, so every page is built ahead of time.

export const metadata: Metadata = { title: "Template preview", robots: { index: false, follow: false } };

type Props = PageProps<"/preview/template/[templateId]/[[...slug]]">;

export function generateStaticParams() {
  return TEMPLATE_LIST.flatMap((t) =>
    t.pages({ businessName: "Your Business" }).map((p) => ({ templateId: t.id, slug: p.path === "/" ? [] : p.path.slice(1).split("/") })),
  );
}

export default async function TemplatePreviewPage({ params }: Props) {
  const { templateId, slug } = await params;
  const template = Object.hasOwn(TEMPLATES, templateId) ? TEMPLATES[templateId] : undefined;
  if (!template) notFound();

  const path = `/${(slug ?? []).join("/")}`;
  const pages = template.pages({ businessName: "Your Business" });
  const current = pages.find((p) => p.path === path);
  if (!current) notFound();

  const metadata: SiteMetadata = { theme: template.theme, preview: true };
  return (
    <TemplatePreviewFrame templateId={template.id} templateName={template.name} path={path} pages={pages.map(({ path, title }) => ({ path, title }))}>
      <Render config={renderConfig} data={current.draft_data} metadata={metadata} />
    </TemplatePreviewFrame>
  );
}
