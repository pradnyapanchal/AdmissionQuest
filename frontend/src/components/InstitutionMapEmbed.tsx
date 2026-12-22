'use client';

import React, { useEffect, useState } from 'react';
import { MapPin, ExternalLink } from 'lucide-react';

interface InstitutionMapEmbedProps {
  name: string;
  city?: string;
  state?: string;
  latitude?: number | string | null;
  longitude?: number | string | null;
  fullUrl: string;
}

export const InstitutionMapEmbed: React.FC<InstitutionMapEmbedProps> = ({
  name,
  city,
  state,
  latitude,
  longitude,
  fullUrl,
}) => {
  const parsedLat = latitude !== null && latitude !== undefined && latitude !== '' ? Number(latitude) : NaN;
  const parsedLon = longitude !== null && longitude !== undefined && longitude !== '' ? Number(longitude) : NaN;
  const hasInitialCoords = Number.isFinite(parsedLat) && Number.isFinite(parsedLon);

  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(
    hasInitialCoords ? { lat: parsedLat, lon: parsedLon } : null
  );

  useEffect(() => {
    if (hasInitialCoords) {
      setCoords({ lat: parsedLat, lon: parsedLon });
      return;
    }
    const queries = [
      [name, city, state, 'India'].filter(Boolean).join(', '),
      [city, state, 'India'].filter(Boolean).join(', '),
    ].filter(Boolean);
    if (!queries.length) return;

    let cancelled = false;
    (async () => {
      for (const q of queries) {
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`,
            { headers: { Accept: 'application/json' } }
          );
          if (!res.ok) continue;
          const rows = await res.json();
          if (Array.isArray(rows) && rows[0]?.lat && rows[0]?.lon) {
            const lat = Number(rows[0].lat);
            const lon = Number(rows[0].lon);
            if (!cancelled && Number.isFinite(lat) && Number.isFinite(lon)) {
              setCoords({ lat, lon });
              return;
            }
          }
        } catch {
          // try fallback query
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [hasInitialCoords, parsedLat, parsedLon, name, city, state]);

  if (coords) {
    const d = 0.015;
    const bbox = `${(coords.lon - d).toFixed(5)},${(coords.lat - d).toFixed(5)},${(coords.lon + d).toFixed(5)},${(coords.lat + d).toFixed(5)}`;
    const osmSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${coords.lat.toFixed(5)},${coords.lon.toFixed(5)}`;
    return (
      <div className="w-full overflow-hidden bg-[#e8eef7]" style={{ width: '100%', height: '300px' }}>
        <iframe
          key={osmSrc}
          title={`${name} Map`}
          src={osmSrc}
          width="100%"
          height="300"
          style={{ width: '100%', height: '300px', border: 0, display: 'block' }}
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div
      className="w-full flex flex-col items-center justify-center gap-2.5 p-5 text-center bg-gradient-to-br from-[#e8f0fe] via-[#f1f6ff] to-[#dbeafe]"
      style={{ width: '100%', height: '300px' }}
    >
      <span className="w-11 h-11 rounded-full bg-[#1d4ed8] text-white flex items-center justify-center shadow-md">
        <MapPin className="w-5 h-5" />
      </span>
      <div>
        <div className="text-sm font-bold text-[#0b1e4d]">{name}</div>
        <div className="text-xs text-[#4d6288] mt-0.5">{[city, state, 'India'].filter(Boolean).join(', ')}</div>
      </div>
      <a
        href={fullUrl}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1d4ed8] text-white text-xs font-bold shadow-sm hover:brightness-110 transition no-underline"
      >
        <span>Open Campus on Google Maps</span>
        <ExternalLink className="w-3.5 h-3.5" />
      </a>
    </div>
  );
};
