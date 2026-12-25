import "../globals.css";

// Root layout for customer sites. Keep it lean: no platform fonts or scripts.
export default function SitesLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
