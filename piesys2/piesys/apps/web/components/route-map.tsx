"use client";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
type LL = [number, number];
export type RouteInfo = { km: number; min: number; est: boolean };
const hav = (a: LL, b: LL) => { const r = (d: number) => (d * Math.PI) / 180, x = r(b[0] - a[0]), y = r(b[1] - a[1]); const h = Math.sin(x / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(y / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
export default function RouteMap({ from, to, onInfo, progress = 0, compact = false }: { from: LL; to: LL; onInfo: (i: RouteInfo) => void; progress?: number; compact?: boolean }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const map = L.map(el.current!, { attributionControl: true });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: "© OpenStreetMap" }).addTo(map);
    [from, to].forEach((p) => L.circleMarker(p, { radius: 8, color: "#fff", weight: 2, fillColor: "#8752B5", fillOpacity: 1 }).addTo(map));
    const placeMarker = (pts: LL[]) => { const pct = Math.max(0, Math.min(1, progress)); const index = Math.round((pts.length - 1) * pct); L.circleMarker(pts[index], { radius: 7, color: "#fff", weight: 2, fillColor: "#D14B78", fillOpacity: 1 }).addTo(map); };
    const fit = (pts: LL[]) => map.fitBounds(L.latLngBounds(pts), { padding: [30, 30] });
    fit([from, to]); const t = setTimeout(() => { map.invalidateSize(); fit([from, to]); }, 250); let dead = false;
    fetch(`https://router.project-osrm.org/route/v1/driving/${from[1]},${from[0]};${to[1]},${to[0]}?overview=full&geometries=geojson`).then((r) => r.json()).then((j) => {
      const rt = j.routes?.[0]; if (!rt) throw new Error("no route"); if (dead) return;
      const pts = rt.geometry.coordinates.map(([x, y]: number[]) => [y, x] as LL);
      L.polyline(pts, { color: "#8752B5", weight: 5 }).addTo(map); placeMarker(pts); fit(pts); onInfo({ km: rt.distance / 1000, min: rt.duration / 60, est: false });
    }).catch(() => { if (dead) return; L.polyline([from, to], { color: "#8752B5", weight: 4, dashArray: "8 8" }).addTo(map); placeMarker([from, to]); const km = hav(from, to) * 1.25; onInfo({ km, min: (km / 45) * 60, est: true }); });
    return () => { dead = true; clearTimeout(t); map.remove(); };
  }, [from[0], from[1], to[0], to[1], progress]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={el} className={`isolate w-full overflow-hidden rounded-lg border border-line ${compact ? "h-40" : "h-64"}`} />;
}
