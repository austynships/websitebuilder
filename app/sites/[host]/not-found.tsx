// Neutral 404 for unknown hosts, unpublished sites and missing pages.
// Served with a 404 status, and Next.js adds noindex.
export default function SiteNotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-white p-8 text-gray-800">
      <h1 className="text-2xl font-semibold">Page not found</h1>
    </main>
  );
}
