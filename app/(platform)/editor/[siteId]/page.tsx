import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SiteEditor } from "@/components/editor/site-editor";
import { getEditorData } from "@/lib/editor/data";

export const metadata: Metadata = { title: "Editor", robots: { index: false, follow: false } };

export default function EditorPage({ params, searchParams }: PageProps<"/editor/[siteId]">) {
  return (
    <Suspense fallback={<EditorLoading />}>
      <EditorContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

function EditorLoading() {
  return (
    <div className="flex h-dvh items-center justify-center bg-[#f4f6fb] text-[#011B52]" aria-busy="true">
      <p className="font-semibold">Loading the editor…</p>
    </div>
  );
}

async function EditorContent({ params, searchParams }: Pick<PageProps<"/editor/[siteId]">, "params" | "searchParams">) {
  const [{ siteId }, query] = await Promise.all([params, searchParams]);
  const pageId = typeof query.page === "string" ? query.page : undefined;
  const data = await getEditorData(siteId, pageId);
  if (!data) notFound();
  return <SiteEditor key={data.page.id} site={data.site} pages={data.pages} page={data.page} />;
}
