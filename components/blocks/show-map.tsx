"use client";

import { useState } from "react";

/**
 * Loads the OpenStreetMap embed only when the visitor asks for it, so the
 * page stays fast and no third party is contacted until then.
 */
export function ShowMap({ lat, lon, label }: { lat: number; lon: number; label: string }) {
  const [open, setOpen] = useState(false);
  const d = 0.06;
  const bbox = [lon - d, lat - d * 0.6, lon + d, lat + d * 0.6].map((n) => n.toFixed(5)).join(",");
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat.toFixed(5)},${lon.toFixed(5)}`;
  const link = `https://www.openstreetmap.org/?mlat=${lat.toFixed(5)}&mlon=${lon.toFixed(5)}#map=12/${lat.toFixed(5)}/${lon.toFixed(5)}`;

  if (!open) {
    return (
      <div className="site-placeholder site-radius-lg flex aspect-[4/3] w-full flex-col items-center justify-center gap-3 p-6 text-center">
        <button type="button" onClick={() => setOpen(true)} className="site-btn site-btn-primary">
          Show map
        </button>
        <p className="site-muted text-xs">Loads a map from OpenStreetMap.</p>
      </div>
    );
  }
  return (
    <div>
      <iframe
        title={`Map of ${label}`}
        src={src}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        className="site-radius-lg aspect-[4/3] w-full border border-[var(--site-border)]"
      />
      <p className="site-muted mt-2 text-xs">
        Map data ©{" "}
        <a href="https://www.openstreetmap.org/copyright" className="underline">
          OpenStreetMap contributors
        </a>
        {" · "}
        <a href={link} className="underline">
          View larger map
        </a>
      </p>
    </div>
  );
}
