import { Link } from "@tanstack/react-router";
import { Bike, Car } from "lucide-react";
import { UserButton } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";

const steps = [
  ["1", "Describe the fault", "Pick the vehicle, the category, and where it stopped."],
  ["2", "A mechanic accepts", "Only an approved mechanic inside their own radius can take it."],
  ["3", "Watch the pin", "Their latest position stays on the job while they are coming."],
  ["4", "Pay, then rate", "Cash or UPI waits until they confirm it. One review after that."],
];

const repairs: { kind: string; items: string[] }[] = [
  {
    kind: "2 wheeler",
    items: ["Will not start", "Battery", "Puncture", "Chain", "Brakes", "Clutch", "Engine", "Fuel", "Electrical"],
  },
  {
    kind: "4 wheeler",
    items: ["Will not start", "Battery", "Tyre", "Brakes", "Engine", "Fuel", "Electrical", "Cooling", "Gearbox"],
  },
];

export function Landing() {
  const { user, isPending } = useCurrentUserState();

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 items-center gap-1 rounded-lg bg-navy px-2 text-paper">
              <Bike className="size-4" aria-hidden />
              <Car className="size-4" aria-hidden />
            </span>
            <div>
              <p className="font-display text-xl font-semibold leading-none text-navy">RoadResQ</p>
              <p className="text-sm text-muted">Roadside help for bikes and cars</p>
            </div>
          </div>
          <nav className="flex flex-wrap items-center gap-2 text-sm font-medium">
            <Link to="/plan" className="rounded-lg px-3 py-2 text-navy">
              Build notes
            </Link>
            {user ? (
              <UserButton />
            ) : (
              <Link to="/login" className="rounded-lg px-3 py-2 text-navy">
                Sign in
              </Link>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="grid items-end gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-orange">2 wheelers and 4 wheelers</p>
            <h1 className="mt-2 font-display text-5xl font-semibold text-navy sm:text-6xl">
              The engine died. Help is the next approved mechanic in range.
            </h1>
            <p className="mt-4 max-w-xl text-base text-muted">
              A rider opens one request. A mechanic accepts it or leaves it. The pin, the bill, and the review stay on that same job.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {isPending ? <div className="h-12 w-40 animate-pulse rounded-lg bg-line" /> : null}
              {!isPending && user ? (
                <Link to="/account" className="rounded-lg bg-blue px-4 py-3 text-sm font-medium text-paper">
                  Open your desk
                </Link>
              ) : null}
              {!isPending && !user ? (
                <Link to="/register" className="rounded-lg bg-blue px-4 py-3 text-sm font-medium text-paper">
                  Create an account
                </Link>
              ) : null}
              <Link to="/login" className="rounded-lg border border-line bg-card px-4 py-3 text-sm font-medium text-navy">
                I already have one
              </Link>
            </div>
          </div>
          <aside className="rounded-2xl border border-line bg-navy p-5 text-paper">
            <p className="text-xs font-medium uppercase tracking-wide text-orange">Example ticket</p>
            <p className="mt-2 font-display text-3xl font-semibold">RR-000000</p>
            <p className="mt-3 text-sm">Tyre puncture · front wheel flat, will not roll.</p>
            <p className="mt-1 text-sm text-paper/70">Near a station · waiting for a mechanic inside 8 km.</p>
            <ol className="mt-4 flex flex-wrap gap-1">
              {["Waiting", "Accepted", "En route", "Arrived", "Repair", "Done"].map((label, index) => (
                <li
                  key={label}
                  className={
                    index === 0
                      ? "rounded-md bg-paper px-2 py-1 text-xs font-medium text-navy"
                      : "rounded-md bg-navy-soft px-2 py-1 text-xs font-medium text-paper/80"
                  }
                >
                  {label}
                </li>
              ))}
            </ol>
          </aside>
        </div>

        <ol className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(([n, title, body]) => (
            <li key={n} className="rounded-xl border border-line bg-card p-4">
              <p className="font-display text-3xl font-semibold text-orange">{n}</p>
              <h2 className="mt-2 text-lg font-semibold text-navy">{title}</h2>
              <p className="mt-1 text-sm text-muted">{body}</p>
            </li>
          ))}
        </ol>

        <section className="mt-12 grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-line bg-card p-5">
            <h2 className="font-display text-3xl font-semibold text-navy">If you ride</h2>
            <p className="mt-2 text-sm text-muted">
              Register as a rider, add the vehicle, and open a request. You see the mechanic’s mobile only after they accept.
            </p>
            <Link to="/register" className="mt-4 inline-block text-sm font-medium text-blue">
              Start as a rider
            </Link>
          </div>
          <div className="rounded-xl border border-line bg-card p-5">
            <h2 className="font-display text-3xl font-semibold text-navy">If you repair vehicles</h2>
            <p className="mt-2 text-sm text-muted">
              Register as a mechanic, submit the workshop, and wait for approval. Going online shares a location. Accepting locks the job to you.
            </p>
            <Link to="/register" className="mt-4 inline-block text-sm font-medium text-blue">
              Start as a mechanic
            </Link>
          </div>
        </section>

        <section className="mt-12">
          <h2 className="font-display text-3xl font-semibold text-navy">What a request can be</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {repairs.map((group) => (
              <div key={group.kind}>
                <h3 className="text-sm font-medium text-navy">{group.kind}</h3>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {group.items.map((service) => (
                    <li key={service} className="rounded-lg border border-line bg-card px-3 py-2 text-sm text-navy">
                      {service}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm text-muted">Ranges on the request form are not a quote. The bill is set when the repair is finished.</p>
        </section>
      </main>
    </div>
  );
}
