import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import type { Hospital } from "@/lib/directory";

type Props = {
  hospitals: Hospital[];
  origin: { lat: number; lng: number };
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  className?: string;
};

/** OpenStreetMap map. Leaflet is loaded in the browser only, after the page is interactive. */
export function HospitalMap({ hospitals, origin, selectedId, onSelect, className }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const state = useRef<{ map: import("leaflet").Map; layer: import("leaflet").LayerGroup; L: typeof import("leaflet") } | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    let cancelled = false;
    void import("leaflet").then((mod) => {
      const L = mod.default ?? mod;
      if (cancelled || !el.current || state.current) return;
      const map = L.map(el.current, { scrollWheelZoom: false }).setView([origin.lat, origin.lng], 12);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 18,
      }).addTo(map);
      state.current = { map, layer: L.layerGroup().addTo(map), L };
      draw();
    });
    return () => {
      cancelled = true;
      state.current?.map.remove();
      state.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function draw() {
    const s = state.current;
    if (!s) return;
    const { L, layer, map } = s;
    layer.clearLayers();
    const css = getComputedStyle(document.documentElement);
    const primary = css.getPropertyValue("--primary").trim();
    const danger = css.getPropertyValue("--destructive").trim();
    const teal = css.getPropertyValue("--secondary").trim();
    L.circleMarker([origin.lat, origin.lng], { radius: 8, color: teal, fillColor: teal, fillOpacity: 0.9, weight: 3 })
      .bindTooltip("Your search location")
      .addTo(layer);
    const pts: Array<[number, number]> = [[origin.lat, origin.lng]];
    for (const h of hospitals) {
      const selected = h.id === selectedId;
      const color = h.emergency_services ? danger : primary;
      L.circleMarker([h.latitude, h.longitude], {
        radius: selected ? 12 : 8,
        color,
        fillColor: color,
        fillOpacity: selected ? 0.95 : 0.6,
        weight: selected ? 4 : 2,
      })
        .bindTooltip(h.name)
        .on("click", () => onSelectRef.current?.(h.id))
        .addTo(layer);
      pts.push([h.latitude, h.longitude]);
    }
    const sel = hospitals.find((h) => h.id === selectedId);
    if (sel) map.setView([sel.latitude, sel.longitude], Math.max(map.getZoom(), 13));
    else if (pts.length > 1) map.fitBounds(L.latLngBounds(pts.slice(0, 9)), { padding: [30, 30], maxZoom: 14 });
    else map.setView([origin.lat, origin.lng], 12);
  }

  useEffect(() => {
    draw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hospitals, origin.lat, origin.lng, selectedId]);

  return (
    <div
      ref={el}
      className={className}
      role="application"
      aria-label="Map of hospitals. Use the list for the same information."
    />
  );
}
