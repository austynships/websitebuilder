"use client";

import { useId, useState } from "react";
import type { MapLocation } from "@/components/blocks/service-area";

/**
 * Finds coordinates for the optional Service Area map with OpenStreetMap's
 * Nominatim search. Runs only when the owner presses "Find", one request at a time.
 */
export function LocationField({ value, onChange, readOnly }: { value: MapLocation; onChange: (v: MapLocation) => void; readOnly?: boolean }) {
  const id = useId();
  const [query, setQuery] = useState(value?.label ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function find() {
    const q = query.trim();
    if (q.length < 3) return setMessage("Type a town, area or address first.");
    setBusy(true);
    setMessage(null);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(q)}`;
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(String(res.status));
      const results = (await res.json()) as { lat: string; lon: string; display_name: string }[];
      if (!results.length) return setMessage("We couldn't find that place. Try adding the town or region.");
      const lat = Number(results[0].lat);
      const lon = Number(results[0].lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) throw new Error("bad result");
      onChange({ label: q.slice(0, 120), lat, lon });
      setMessage(`Found: ${results[0].display_name}`);
    } catch {
      setMessage("The map search isn't responding. Please try again in a minute.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="cr-location-field">
      <label htmlFor={id} className="cr-field-label">
        Map location (optional)
      </label>
      <div className="cr-row">
        <input
          id={id}
          className="cr-input"
          value={query}
          maxLength={120}
          placeholder="e.g. Springfield, IL"
          disabled={readOnly}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void find();
            }
          }}
        />
        <button type="button" className="cr-btn" onClick={() => void find()} disabled={busy || readOnly}>
          {busy ? "Finding…" : "Find"}
        </button>
      </div>
      {value && (
        <button type="button" className="cr-btn cr-btn-ghost cr-mt" onClick={() => { onChange(null); setQuery(""); setMessage(null); }} disabled={readOnly}>
          Remove map
        </button>
      )}
      {message && <p className="cr-hint" role="status">{message}</p>}
      <p className="cr-hint">Visitors see a &ldquo;Show map&rdquo; button; the map loads from OpenStreetMap only when they click it.</p>
    </div>
  );
}
