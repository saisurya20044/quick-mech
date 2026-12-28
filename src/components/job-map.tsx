type Point = { lat: number; lng: number };

const KM_PER_LAT = 110.574;

function kmPerLng(lat: number) {
  return 111.32 * Math.cos((lat * Math.PI) / 180);
}

export function JobMap({ job, mechanic }: { job: Point; mechanic: Point | null }) {
  const points = mechanic ? [job, mechanic] : [job];
  const lat0 = points.reduce((sum, point) => sum + point.lat, 0) / points.length;
  const lng0 = points.reduce((sum, point) => sum + point.lng, 0) / points.length;
  const lngScale = kmPerLng(lat0) || 1;
  const km = (point: Point) => ({
    x: (point.lng - lng0) * lngScale,
    y: (point.lat - lat0) * KM_PER_LAT,
  });
  let span = 0.2;
  for (const point of points) {
    const next = km(point);
    span = Math.max(span, Math.abs(next.x), Math.abs(next.y));
  }
  span *= 1.8;
  const plot = (point: Point) => {
    const next = km(point);
    return { x: 160 + (next.x / span) * 130, y: 100 - (next.y / span) * 78 };
  };
  const bike = plot(job);
  const van = mechanic ? plot(mechanic) : null;
  const rings = [0.25, 0.5, 0.75, 1];

  return (
    <figure className="overflow-hidden rounded-xl border border-line bg-paper">
      <svg viewBox="0 0 320 200" role="img" aria-label="Position map for this booking" className="h-52 w-full">
        <rect width="320" height="200" fill="#f4f1ea" />
        {rings.map((ring) => (
          <ellipse
            key={ring}
            cx="160"
            cy="100"
            rx={(ring * 130)}
            ry={(ring * 78)}
            fill="none"
            stroke="#e3dcd0"
          />
        ))}
        {van ? <line x1={bike.x} y1={bike.y} x2={van.x} y2={van.y} stroke="#1d4ed8" strokeDasharray="4 3" /> : null}
        <circle cx={bike.x} cy={bike.y} r="7" fill="#0b1f3a" />
        {van ? <circle cx={van.x} cy={van.y} r="8" fill="#e85d04" stroke="#fffcf7" strokeWidth="2" /> : null}
      </svg>
      <figcaption className="flex flex-wrap gap-3 px-3 py-2 text-xs text-muted">
        <span className="text-navy">Bike</span>
        <span className="text-orange">Mechanic</span>
        <span>Positions only. Streets are not drawn. About {span.toFixed(1)} km from the middle to the edge.</span>
      </figcaption>
    </figure>
  );
}
