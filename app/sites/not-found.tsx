// Reached only when app/sites/[host]/layout.tsx finds a suspended site.
// Served with a 404 status, and Next.js adds noindex.
export default function SiteUnavailable() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-white p-8 text-gray-800">
      <h1 className="text-2xl font-semibold">This site is unavailable</h1>
    </main>
  );
}
