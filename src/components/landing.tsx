import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { BadgeCheck, IndianRupee, Navigation, Wrench } from "lucide-react";
import { UserButton } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";

const steps = [
  ["1", "Tell us what stopped", "Pick the bike or car, the fault, and the street you are on."],
  ["2", "See the average bill", "The amount uses that fault and how far a mechanic has to come."],
  ["3", "Someone approved accepts", "Only a checked mechanic inside their own area can take the job."],
  ["4", "Watch them arrive", "Their pin stays on the map. You pay after the repair, by cash or UPI."],
];

const promises = [
  ["Approved only", "A mechanic has to be checked before they can accept your job."],
  ["One clear bill", "You see an average in rupees before you send the request."],
  ["They come to you", "No towing guesswork. You stay with the vehicle and watch the pin."],
  ["Pay when it is done", "Cash or UPI after the repair. One review, then the job closes."],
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

function Bike() {
  return (
    <g>
      <ellipse cx="1" cy="6" rx="18" ry="7" fill="#f97316" opacity="0.28" />
      <circle cx="-12" cy="5" r="6" fill="#0f172a" stroke="#fffaf4" strokeWidth="1.7" />
      <circle className="bike-spin" cx="-12" cy="5" r="3.2" fill="none" stroke="#f97316" strokeWidth="1.3" strokeDasharray="2.2 2.4" />
      <circle cx="13" cy="5" r="6" fill="#0f172a" stroke="#fffaf4" strokeWidth="1.7" />
      <circle className="bike-spin" cx="13" cy="5" r="3.2" fill="none" stroke="#f97316" strokeWidth="1.3" strokeDasharray="2.2 2.4" />
      <path d="M-12 5 L-2 -1 H8 L13 5" fill="none" stroke="#fffaf4" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M-1 -1 L4 -7 H9" fill="none" stroke="#fffaf4" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M0 -2 h7 l1.5 3 H1.5 Z" fill="#f97316" />
      <circle cx="2.5" cy="-8" r="2.3" fill="#fffaf4" />
    </g>
  );
}

function useRescueProgress() {
  const [live, setLive] = useState({ km: 4, mins: 8 });

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setLive({ km: 0.5, mins: 1 });
      return;
    }
    const start = performance.now();
    let frame = 0;
    let kmLabel = "4.0";
    let minLabel = "8";
    const tick = (now: number) => {
      const progress = Math.min(1, ((now - start) % 9000) / 9000 / 0.72);
      const km = (4 - 3.5 * progress).toFixed(1);
      const mins = String(Math.max(1, Math.round(8 - 7 * progress)));
      if (km !== kmLabel || mins !== minLabel) {
        kmLabel = km;
        minLabel = mins;
        setLive({ km: Number(km), mins: Number(mins) });
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return live;
}

export function Landing() {
  const { user, isPending } = useCurrentUserState();
  const live = useRescueProgress();
  const helpTo = user ? "/customer" : "/register";

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="sticky top-0 z-20 border-b border-line bg-paper/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <a href="#top" className="flex items-center gap-3">
            <img src="/icon.png" alt="" width={40} height={40} className="size-10 rounded-lg" />
            <div>
              <p className="font-display text-xl font-semibold leading-none text-navy">RoadResQ</p>
              <p className="text-sm text-muted">Help comes to the vehicle</p>
            </div>
          </a>
          <nav className="flex items-center gap-2 text-sm font-medium">
            {user ? (
              <UserButton />
            ) : (
              <Link to="/login" className="rounded-lg px-3 py-2 text-navy">
                Sign in
              </Link>
            )}
            {!isPending ? (
              <Link to={helpTo} className="rounded-lg bg-orange px-4 py-2.5 text-paper">
                Get help
              </Link>
            ) : null}
          </nav>
        </div>
      </header>

      <main id="top">
        <section className="bg-navy text-paper">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
            <div>
              <p className="text-sm font-medium uppercase tracking-wide text-orange">Bikes and cars</p>
              <h1 className="mt-3 font-display text-5xl font-semibold leading-[1.05] sm:text-6xl">
                Stuck on the road? A mechanic comes to you.
              </h1>
              <p className="mt-4 max-w-xl text-base text-paper/75">
                Tell us the fault and the street. You see an average bill in rupees, then an approved mechanic accepts and you watch them on the map.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                {isPending ? <div className="h-12 w-40 animate-pulse rounded-lg bg-navy-soft" /> : null}
                {!isPending ? (
                  <Link to={helpTo} className="rounded-lg bg-orange px-5 py-3.5 text-sm font-medium text-paper">
                    {user ? "Request help" : "Get help now"}
                  </Link>
                ) : null}
                {!isPending && !user ? (
                  <Link to="/login" className="rounded-lg border border-paper/20 px-5 py-3.5 text-sm font-medium text-paper">
                    I already have an account
                  </Link>
                ) : null}
              </div>
            </div>
            <aside className="rescue-card rounded-2xl border border-white/10 p-4 text-paper sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold tracking-[0.14em] text-[#f97316]">A MECHANIC ON THE WAY</p>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2 py-1 text-[10px] font-semibold tracking-wide">
                  <span className="live-dot size-1.5 rounded-full bg-emerald-400" />
                  LIVE
                </span>
              </div>
              <div className="relative mt-3">
                <svg viewBox="0 0 360 200" className="w-full" role="img" aria-label={`Mechanic ${live.km.toFixed(1)} kilometres away, about ${live.mins} minutes.`}>
                  <defs>
                    <filter id="hero-glow" x="-40%" y="-40%" width="180%" height="180%">
                      <feGaussianBlur stdDeviation="3.5" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  <path
                    d="M36 158 C 100 158, 140 128, 176 112 S 250 64, 300 72"
                    fill="none"
                    stroke="#f4f1ea"
                    strokeOpacity="0.16"
                    strokeWidth="8"
                    strokeLinecap="round"
                  />
                  <path
                    className="road-trail"
                    pathLength="100"
                    d="M36 158 C 100 158, 140 128, 176 112 S 250 64, 300 72"
                    fill="none"
                    stroke="#f97316"
                    strokeWidth="5"
                    strokeLinecap="round"
                    filter="url(#hero-glow)"
                  />
                  <path id="rescue-route" d="M36 158 C 100 158, 140 128, 176 112 S 250 64, 300 72" fill="none" />
                  <circle className="road-pulse" cx="300" cy="72" r="16" fill="none" stroke="#f97316" strokeWidth="2" />
                  <path d="M300 58c-7 0-12 5-12 12 0 9 12 20 12 20s12-11 12-20c0-7-5-12-12-12z" fill="#f97316" />
                  <circle cx="300" cy="70" r="3.5" fill="#fffaf4" />
                  <g className="road-move">
                    <animateMotion dur="9s" repeatCount="indefinite" rotate="auto" keyPoints="0;1;1" keyTimes="0;0.72;1" calcMode="linear">
                      <mpath href="#rescue-route" />
                    </animateMotion>
                    <Bike />
                  </g>
                  <g className="road-still" transform="translate(286 74)">
                    <Bike />
                  </g>
                </svg>
              </div>
              <ul className="mt-3 grid grid-cols-2 gap-2">
                <li className="road-card flex items-start gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5">
                  <Wrench className="mt-0.5 size-3.5 shrink-0 text-paper/55" aria-hidden />
                  <span>
                    <span className="block text-sm font-medium text-paper/90">Flat tyre</span>
                    <span className="text-xs text-paper/50">The fault</span>
                  </span>
                </li>
                <li className="road-card flex items-start gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5" style={{ animationDelay: "120ms" }}>
                  <IndianRupee className="mt-1 size-4 shrink-0 text-[#f97316]" aria-hidden />
                  <span>
                    <span className="block text-xl font-semibold leading-tight text-white">Est. ₹250</span>
                    <span className="text-xs text-paper/50">Average bill</span>
                  </span>
                </li>
                <li className="road-card flex items-start gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5" style={{ animationDelay: "240ms" }}>
                  <BadgeCheck className="mt-0.5 size-3.5 shrink-0 text-paper/55" aria-hidden />
                  <span>
                    <span className="block text-sm font-medium text-paper/90">Mechanic assigned</span>
                    <span className="text-xs text-paper/50">Approved, in range</span>
                  </span>
                </li>
                <li className="road-card flex items-start gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5" style={{ animationDelay: "360ms" }}>
                  <Navigation className="mt-1 size-4 shrink-0 text-[#f97316]" aria-hidden />
                  <span>
                    <span className="block text-xl font-semibold leading-tight text-white">
                      {live.km.toFixed(1)} km · {live.mins} min
                    </span>
                    <span className="text-xs text-paper/50">Coming to you</span>
                  </span>
                </li>
              </ul>
            </aside>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-3 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          {promises.map(([title, body]) => (
            <div key={title} className="rounded-xl border border-line bg-card p-4">
              <h2 className="text-base font-semibold text-navy">{title}</h2>
              <p className="mt-1 text-sm text-muted">{body}</p>
            </div>
          ))}
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-4 sm:px-6">
          <h2 className="font-display text-3xl font-semibold text-navy">Four steps. Then you are moving again.</h2>
          <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(([n, title, body]) => (
              <li key={n} className="rounded-xl border border-line bg-card p-4">
                <p className="font-display text-3xl font-semibold text-orange">{n}</p>
                <h3 className="mt-2 text-lg font-semibold text-navy">{title}</h3>
                <p className="mt-1 text-sm text-muted">{body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto mt-8 grid max-w-6xl gap-4 px-4 sm:px-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]">
          <div className="rounded-2xl border border-line bg-card p-6">
            <h2 className="font-display text-3xl font-semibold text-navy">Faults we send someone for</h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              {repairs.map((group) => (
                <div key={group.kind}>
                  <h3 className="text-sm font-medium text-navy">{group.kind}</h3>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {group.items.map((service) => (
                      <li key={service} className="rounded-lg bg-paper px-3 py-2 text-sm text-navy">
                        {service}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-col justify-between rounded-2xl bg-navy p-6 text-paper">
            <div>
              <h2 className="font-display text-3xl font-semibold">Need a mechanic now?</h2>
              <p className="mt-2 text-sm text-paper/75">
                Create an account, add the vehicle once, and send the request from the street you are on.
              </p>
            </div>
            <Link to={helpTo} className="mt-6 inline-block rounded-lg bg-orange px-5 py-3.5 text-center text-sm font-medium text-paper">
              {user ? "Open your request" : "Create a free account"}
            </Link>
          </div>
        </section>

        <section className="mx-auto mt-4 max-w-6xl px-4 pb-12 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-card px-5 py-4">
            <div>
              <h2 className="text-lg font-semibold text-navy">You repair bikes and cars?</h2>
              <p className="text-sm text-muted">Register the workshop. Jobs open after you are approved.</p>
            </div>
            <Link to="/register" className="rounded-lg border border-line px-4 py-2.5 text-sm font-medium text-navy">
              Join as a mechanic
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-sm text-muted sm:px-6">
          <p>RoadResQ · roadside help for 2 wheelers and 4 wheelers</p>
          <Link to="/plan" className="text-navy">
            Build notes
          </Link>
        </div>
      </footer>
    </div>
  );
}
