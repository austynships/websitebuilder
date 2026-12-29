import { Render } from "@puckeditor/core/rsc";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { renderConfig, type SiteMetadata } from "@/components/blocks/render-config";
import { PreviewFrame } from "@/components/preview/preview-bar";
import { getPreviewData } from "@/lib/editor/data";

export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };

type Props = PageProps<"/preview/[siteId]/[[...slug]]">;

export default function PreviewPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="p-8 font-semibold text-[#011B52]">Loading the preview…</p>}>
      <PreviewContent params={params} />
    </Suspense>
  );
}

async function PreviewContent({ params }: Pick<Props, "params">) {
  const { siteId, slug } = await params;
  const path = `/${(slug ?? []).map(decodeURIComponent).join("/")}`;
  const data = await getPreviewData(siteId, path);
  if (!data) notFound();

  const metadata: SiteMetadata = { theme: data.site.theme, preview: true };
  return (
    <PreviewFrame siteId={data.site.id} siteName={data.site.name} pageId={data.page?.id ?? null} path={path} pages={data.pages}>
      {data.page ? (
        data.page.data.content.length ? (
          <Render config={renderConfig} data={data.page.data} metadata={metadata} />
        ) : (
          <Empty text="This page has no blocks yet. Add some in the editor." />
        )
      ) : (
        <Empty text={`Your site doesn't have a page at ${path}. A link may point to a page that was renamed or deleted.`} />
      )}
    </PreviewFrame>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="mx-auto max-w-md px-6 py-24 text-center text-[#011B52]/70">{text}</p>;
}
