type Point = { lat: number; lng: number };

export function JobMap({
  job,
  mechanic,
  place,
  helper,
  solo = false,
}: {
  job: Point;
  mechanic: Point | null;
  place: string;
  helper: { name: string; workshop: string; mobile: string; distanceKm: number } | null;
  solo?: boolean;
}) {
  const src = mechanic
    ? `https://www.google.com/maps?saddr=${job.lat},${job.lng}&daddr=${mechanic.lat},${mechanic.lng}&output=embed`
    : `https://maps.google.com/maps?q=${job.lat},${job.lng}&z=16&output=embed`;
  const open = mechanic
    ? `https://www.google.com/maps/dir/?api=1&origin=${job.lat},${job.lng}&destination=${mechanic.lat},${mechanic.lng}`
    : `https://www.google.com/maps/search/?api=1&query=${job.lat},${job.lng}`;

  return (
    <figure className="overflow-hidden rounded-xl border border-line bg-card">
      <iframe title="This job on Google Maps" src={src} className="h-56 w-full border-0 sm:h-72" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
      <figcaption className="space-y-2 px-3 py-3 text-sm">
        <p className="text-ink">
          <span className="font-medium text-navy">Bike. </span>
          {place}
        </p>
        {helper ? (
          <p className="text-ink">
            <span className="font-medium text-orange">Mechanic. </span>
            {helper.name}
            {helper.workshop ? `, ${helper.workshop}` : ""}. {helper.distanceKm} km away. Mobile {helper.mobile}.
          </p>
        ) : solo ? null : (
          <p className="text-muted">The mechanic appears on this map after one accepts.</p>
        )}
        <a href={open} target="_blank" rel="noreferrer" className="mt-1 block rounded-lg bg-navy px-4 py-3 text-center text-sm font-medium text-paper">
          Open in Google Maps
        </a>
      </figcaption>
    </figure>
  );
}
