import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { BadgeCheck, ChevronDown, IndianRupee, MapPin, Navigation, Wrench } from "lucide-react";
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

function Wheel({ cx }: { cx: number }) {
  return (
    <g>
      <circle cx={cx} cy="6" r="7.4" fill="#1c1917" />
      <circle cx={cx} cy="6" r="4.6" fill="none" stroke="#7dd3fc" strokeWidth="1.5" />
      <circle className="bike-spin" cx={cx} cy="6" r="2.6" fill="none" stroke="#e2e8f0" strokeWidth="1" strokeDasharray="1.5 1.7" />
      <circle cx={cx} cy="6" r="1.2" fill="#e2e8f0" />
    </g>
  );
}

function Bike() {
  return (
    <g>
      <ellipse cx="2" cy="13" rx="20" ry="2.4" fill="#000" opacity="0.28" />
      <Wheel cx={-14} />
      <Wheel cx={16} />
      <path d="M-10 8.5 H7" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
      <rect x="-5" y="1.5" width="11" height="6" rx="1.4" fill="#7dd3fc" stroke="#0f172a" strokeWidth="0.7" />
      <path d="M-16 4.5 Q-14 -1 -7 1.2 L-13 6.2 Z" fill="#ef4444" stroke="#0f172a" strokeWidth="0.7" />
      <path d="M-8 -0.5 H4 Q6 1.2 4 3.2 H-6 Z" fill="#1e293b" stroke="#0f172a" strokeWidth="0.6" />
      <path d="M1 -0.4 Q8 -8 15 -1.6 L10 2.4 H1.4 Z" fill="#ef4444" stroke="#0f172a" strokeWidth="0.7" />
      <path d="M12 -2.6 L16 6" stroke="#0f172a" strokeWidth="1.5" strokeLinecap="round" />
      <rect x="14.2" y="-5.2" width="4.2" height="3.2" rx="0.6" fill="#f8fafc" stroke="#0f172a" strokeWidth="0.6" />
      <path d="M10.5 -3.2 H16" stroke="#0f172a" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M10.6 -3.2 V-7.4" stroke="#94a3b8" strokeWidth="1.1" />
      <circle cx="10.6" cy="-8.4" r="1.45" fill="#7dd3fc" stroke="#0f172a" strokeWidth="0.5" />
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

const faqs = [
  [
    "What is Quick Mech?",
    "Roadside help for a 2 wheeler or a 4 wheeler. You say what failed and which street you are on. An approved mechanic comes to the vehicle.",
  ],
  [
    "How do I ask for help?",
    "Make an account, add the vehicle once, pick the fault, then the street and a landmark. You see an average bill in rupees before the request goes out.",
  ],
  [
    "Why is the bill under ₹300?",
    "The amount is the repair for the fault you chose, plus a short travel charge for the distance. What you see on the page stays under ₹300.",
  ],
  [
    "When do I pay?",
    "After the job is finished. You can pay cash or UPI. Sending the request does not take any money.",
  ],
  [
    "How do I know they are coming?",
    "After a mechanic accepts, the job shows on Google Maps with their name, workshop, mobile, and how far away they are.",
  ],
  [
    "Can I cancel?",
    "Yes, while it is still waiting, or just after someone accepts. Once they are on the way, the request stays open.",
  ],
  [
    "I repair bikes and cars. How do I join?",
    "Use Join as a mechanic, add the workshop and the area you cover, then wait to be approved. Jobs open only after you are approved and online.",
  ],
] as const;

function Faqs() {
  const [open, setOpen] = useState(0);

  return (
    <section id="faq" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-12 sm:px-6">
      <h2 className="text-3xl font-extrabold tracking-tight text-black">Questions, answered</h2>
      <p className="mt-2 max-w-xl text-sm text-muted">Tap a question to see how the app works.</p>
      <div className="mt-5 divide-y divide-neutral-200 overflow-hidden rounded-3xl border border-neutral-200 bg-white">
        {faqs.map(([question, answer], index) => {
          const on = open === index;
          return (
            <div key={question}>
              <button
                type="button"
                aria-expanded={on}
                onClick={() => setOpen(on ? -1 : index)}
                className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left text-base font-semibold text-black"
              >
                {question}
                <ChevronDown className={`size-5 shrink-0 text-muted transition ${on ? "rotate-180" : ""}`} aria-hidden />
              </button>
              {on ? <p className="px-4 pb-4 text-sm leading-6 text-muted">{answer}</p> : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function Landing() {
  const { user, isPending } = useCurrentUserState();
  const live = useRescueProgress();
  const helpTo = user ? "/customer" : "/register";

  return (
    <div className="min-h-screen bg-[#f6f7fb] text-black">
      <header className="sticky top-0 z-20 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <a href="#top" className="flex shrink-0 items-center gap-2">
            <img src="/icon.png" alt="" width={40} height={40} className="size-10 rounded-xl" />
            <span className="text-lg font-extrabold tracking-tight sm:text-xl">
              <span className="italic text-[#3d8bff]">Quick</span> <span className="text-black">Mech</span>
            </span>
          </a>
          <nav className="hidden items-center gap-7 text-sm font-medium text-neutral-500 lg:flex">
            <a href="#top" className="border-b-2 border-black pb-1 font-semibold text-black">
              Home
            </a>
            <a href="#how" className="hover:text-black">
              How it works
            </a>
            <a href="#safety" className="hover:text-black">
              Safety
            </a>
            <a href="#faq" className="hover:text-black">
              FAQs
            </a>
            <a href="#workshops" className="hover:text-black">
              For mechanics
            </a>
          </nav>
          <div className="flex shrink-0 items-center gap-2 text-sm font-medium">
            {user ? (
              <UserButton />
            ) : (
              <Link to="/login" className="px-2 py-2 text-black">
                Sign in
              </Link>
            )}
          </div>
        </div>
        <nav className="flex gap-5 overflow-x-auto px-4 pb-3 text-sm font-medium text-neutral-500 lg:hidden">
          <a href="#top" className="shrink-0 border-b-2 border-black pb-1 font-semibold text-black">
            Home
          </a>
          <a href="#how" className="shrink-0">
            How it works
          </a>
          <a href="#safety" className="shrink-0">
            Safety
          </a>
          <a href="#faq" className="shrink-0">
            FAQs
          </a>
          <a href="#workshops" className="shrink-0">
            For mechanics
          </a>
        </nav>
      </header>

      <main id="top">
        <section className="overflow-hidden">
          <div className="mx-auto flex max-w-6xl flex-col items-start gap-8 px-4 py-8 sm:px-6 sm:py-14 lg:flex-row lg:items-center lg:py-16">
            <div className="w-full max-w-xl">
              <h1 className="text-[2.45rem] font-extrabold leading-[1.02] tracking-tight text-black sm:text-6xl">
                A mechanic
                <span className="mt-1 block">at your vehicle.</span>
              </h1>
              <p className="mt-4 max-w-md text-lg text-neutral-600">
                Fast roadside repairs for bikes and cars, right where you stopped.
              </p>
              {!isPending ? (
                <Link
                  to={helpTo}
                  className="mt-8 flex items-center gap-3 rounded-2xl border border-neutral-200 bg-white px-4 py-4 text-base text-neutral-500 shadow-sm"
                >
                  <MapPin className="size-5 shrink-0 text-black" aria-hidden />
                  {user ? "Open your request" : "Enter the street you are on"}
                </Link>
              ) : (
                <div className="mt-8 h-14 animate-pulse rounded-2xl bg-white" />
              )}
            </div>
            <div className="w-full lg:-mr-16">
              <img
                src="/hero-mech.jpg"
                alt="A mechanic repairing a motorcycle at the roadside"
                width={640}
                height={640}
                className="ml-auto aspect-square w-full max-w-md rounded-full object-cover object-center sm:max-w-lg lg:max-w-[32rem]"
              />
            </div>
          </div>
        </section>
        <section className="mx-auto max-w-6xl px-4 pb-4 sm:px-6">
          <aside className="rescue-card rounded-3xl border border-white/10 p-4 text-paper sm:p-5">
              <div className="flex items-start justify-between gap-2">
                <p className="min-w-0 text-[0.7rem] font-semibold leading-snug tracking-wide text-[#f97316]">A MECHANIC ON THE WAY</p>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2 py-1 text-[10px] font-semibold tracking-wide">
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
                    <span className="block text-base font-semibold leading-tight text-white sm:text-xl">Est. ₹250</span>
                    <span className="text-xs text-paper/50">Average bill</span>
                  </span>
                </li>
                <li className="road-card flex items-start gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5" style={{ animationDelay: "240ms" }}>
                  <BadgeCheck className="mt-0.5 size-3.5 shrink-0 text-paper/55" aria-hidden />
                  <span>
                    <span className="block text-sm font-medium leading-tight text-paper/90">Mechanic assigned</span>
                    <span className="text-xs text-paper/50">Approved, in range</span>
                  </span>
                </li>
                <li className="road-card flex items-start gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5" style={{ animationDelay: "360ms" }}>
                  <Navigation className="mt-1 size-4 shrink-0 text-[#f97316]" aria-hidden />
                  <span>
                    <span className="block text-base font-semibold leading-tight text-white sm:text-xl">
                      {live.km.toFixed(1)} km
                      <span className="mt-0.5 block text-sm font-medium text-paper/80">{live.mins} min</span>
                    </span>
                    <span className="text-xs text-paper/50">Coming to you</span>
                  </span>
                </li>
              </ul>
          </aside>
        </section>

        <section id="safety" className="mx-auto grid max-w-6xl scroll-mt-24 gap-3 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          {promises.map(([title, body]) => (
            <div key={title} className="rounded-2xl border border-neutral-200 bg-white p-4">
              <h2 className="text-base font-semibold text-black">{title}</h2>
              <p className="mt-1 text-sm text-muted">{body}</p>
            </div>
          ))}
        </section>

        <section id="how" className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-4 sm:px-6">
          <h2 className="text-3xl font-extrabold tracking-tight text-black">Four steps. Then you are moving again.</h2>
          <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(([n, title, body]) => (
              <li key={n} className="rounded-2xl border border-neutral-200 bg-white p-4">
                <p className="text-3xl font-extrabold text-[#f5c400]">{n}</p>
                <h3 className="mt-2 text-lg font-semibold text-black">{title}</h3>
                <p className="mt-1 text-sm text-muted">{body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto mt-8 grid max-w-6xl gap-4 px-4 sm:px-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]">
          <div className="rounded-3xl border border-neutral-200 bg-white p-6">
            <h2 className="text-3xl font-extrabold tracking-tight text-black">Faults we send someone for</h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              {repairs.map((group) => (
                <div key={group.kind}>
                  <h3 className="text-sm font-semibold text-black">{group.kind}</h3>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {group.items.map((service) => (
                      <li key={service} className="rounded-full bg-[#f6f7fb] px-3 py-2 text-sm text-black">
                        {service}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-col justify-between rounded-3xl bg-[#f5c400] p-6 text-black">
            <div>
              <h2 className="text-3xl font-extrabold tracking-tight">Need a mechanic now?</h2>
              <p className="mt-2 text-sm text-black/70">
                Create an account, add the vehicle once, and send the request from the street you are on.
              </p>
            </div>
            <Link to={helpTo} className="mt-6 block rounded-full bg-black px-5 py-3.5 text-center text-base font-semibold text-white">
              {user ? "Open your request" : "Create a free account"}
            </Link>
          </div>
        </section>

        <section id="workshops" className="mx-auto mt-4 max-w-6xl scroll-mt-24 px-4 pb-12 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl bg-black p-5 text-white sm:p-6">
            <div className="mechanic-join-shine" aria-hidden />
            <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="mechanic-join-mark grid size-12 shrink-0 place-items-center rounded-full bg-[#f5c400] text-black">
                  <Wrench className="size-6" aria-hidden />
                </span>
                <div>
                  <p className="text-xs font-semibold tracking-wide text-[#f5c400]">For workshops</p>
                  <h2 className="mt-1 text-2xl font-extrabold tracking-tight">Join as a mechanic</h2>
                  <p className="mt-1 max-w-md text-sm text-paper/70">
                    Get approved, go online, and take jobs that stop inside your area.
                  </p>
                </div>
              </div>
              <Link
                to="/register"
                className="block rounded-full bg-[#f5c400] px-5 py-3.5 text-center text-base font-semibold text-black sm:shrink-0"
              >
                Start the workshop
              </Link>
            </div>
          </div>
        </section>
        <Faqs />
      </main>

      <footer className="border-t border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-sm text-neutral-500 sm:px-6">
          <p>Quick Mech · roadside help for 2 wheelers and 4 wheelers</p>
          <a href="#faq" className="font-semibold text-black">
            FAQs
          </a>
        </div>
      </footer>
    </div>
  );
}
