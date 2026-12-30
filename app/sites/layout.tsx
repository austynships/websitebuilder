import "../globals.css";

// Root layout for customer sites. Keep it lean: no platform fonts or scripts.
export default function SitesLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* Customer sites have no icon yet; this stops browsers asking for /favicon.ico. */}
        <link rel="icon" href="data:," />
      </head>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
