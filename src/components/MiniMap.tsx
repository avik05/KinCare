// A small, key-free map of where a check-in happened: OpenStreetMap tiles, a pin and the GPS accuracy circle.
const Z = 17, T = 256;

export default function MiniMap({ lat, lng, acc, label }: { lat: number; lng: number; acc?: number; label?: string }) {
  const n = 2 ** Z;
  const px = ((lng + 180) / 360) * n * T;
  const r = (lat * Math.PI) / 180;
  const py = ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n * T;
  const tx = Math.floor(px / T), ty = Math.floor(py / T);
  const mpp = (156543.03392 * Math.cos(r)) / n; // metres per pixel at this zoom
  const ring = Math.max(18, Math.min(220, ((acc ?? 10) / mpp) * 2));
  const tiles: { x: number; y: number }[] = [];
  for (let dx = -2; dx <= 2; dx++) for (let dy = -1; dy <= 1; dy++) tiles.push({ x: tx + dx, y: ty + dy });
  const href = `https://www.google.com/maps?q=${lat},${lng}`;
  return (
    <a className="minimap" href={href} target="_blank" rel="noreferrer" aria-label={`Check-in location on a map${acc != null ? `, accurate to ${Math.round(acc)} metres` : ''}. Opens Google Maps.`}>
      <div className="mm-tiles" aria-hidden="true">
        {tiles.map(t => <img key={`${t.x}-${t.y}`} src={`https://tile.openstreetmap.org/${Z}/${t.x}/${t.y}.png`} alt="" loading="lazy" draggable={false}
          style={{ left: t.x * T - px, top: t.y * T - py }} />)}
        <span className="mm-ring" style={{ width: ring, height: ring }} />
        <span className="mm-pin" />
      </div>
      {label && <span className="mm-label">{label}</span>}
      <span className="mm-attr">© OpenStreetMap</span>
    </a>
  );
}
