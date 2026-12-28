import { useEffect, useState } from "react";
import { getFoundation, type FoundationReport } from "@/lib/foundation";

type Status = "loading" | "ready" | "error";

export function FoundationPanel() {
  const [status, setStatus] = useState<Status>("loading");
  const [report, setReport] = useState<FoundationReport | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    getFoundation()
      .then((data) => {
        if (cancelled) return;
        setReport(data);
        setStatus("ready");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "The database did not answer.");
        setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  if (status === "loading") {
    return (
      <div className="space-y-3" aria-busy="true" aria-live="polite">
        <p className="text-sm text-muted">Checking PostgreSQL…</p>
        <div className="h-24 animate-pulse rounded-xl bg-line" />
        <div className="h-40 animate-pulse rounded-xl bg-line" />
      </div>
    );
  }

  if (status === "error" || !report) {
    return (
      <div className="rounded-xl bg-bad-soft p-5">
        <h2 className="text-lg font-semibold text-navy">Database unreachable</h2>
        <p className="mt-2 text-sm text-ink">{error}</p>
        <button
          type="button"
          onClick={() => setAttempt((value) => value + 1)}
          className="mt-4 rounded-lg bg-navy px-4 py-3 text-sm font-medium text-paper"
        >
          Try again
        </button>
      </div>
    );
  }

  const catalog = report.tables.find((table) => table.name === "service_categories");

  return (
    <div className="space-y-6">
      <section className="rounded-xl bg-navy p-5 text-paper">
        <p className="text-sm text-orange">Connected</p>
        <h2 className="mt-1 font-display text-3xl font-semibold">PostgreSQL is up</h2>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-paper/80">
          Fourteen tables are in place. The repair catalog is loaded. A customer or mechanic row
          appears only after someone signs in and saves a profile.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-navy">Tables</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {report.tables.map((table) => (
            <li
              key={table.name}
              className="flex items-center justify-between gap-3 rounded-lg border border-line bg-card px-3 py-2"
            >
              <span className="text-sm font-medium text-navy">{table.name}</span>
              <span className="text-sm tabular-nums text-muted">
                {table.rows} {table.rows === 1 ? "row" : "rows"}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-navy">
          Catalog from the database
          {catalog ? <span className="text-muted"> · {catalog.rows}</span> : null}
        </h2>
        <p className="mt-1 text-sm text-muted">
          Prices are indicative ranges in rupees, not a quote.
        </p>
        {report.services.length === 0 ? (
          <p className="mt-3 rounded-xl border border-line bg-card p-4 text-sm">
            No repair categories were seeded.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {report.services.map((service) => (
              <li key={service.id} className="rounded-xl border border-line bg-card p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-semibold text-navy">{service.name}</h3>
                  <p className="text-sm tabular-nums text-muted">
                    {service.durationMin} min · ₹{service.priceMin}–{service.priceMax}
                  </p>
                </div>
                <p className="mt-1 text-sm text-muted">{service.description}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
