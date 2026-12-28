import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { UserButton } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import {
  Check,
  Database,
  Folder,
  Lock,
  MapPin,
  Radio,
  Shield,
} from "lucide-react";
import { FoundationPanel } from "@/components/foundation-panel";
import {
  actors,
  apis,
  backendTree,
  concurrency,
  customerNeeds,
  adminNeeds,
  entities,
  frontendTree,
  layers,
  mechanicNeeds,
  nonFunctional,
  phases,
  rules,
  scenario,
  searchSteps,
  sections,
  services,
  statuses,
  transitions,
  type SectionId,
} from "@/data/phase1";

export function PhaseOne() {
  const [section, setSection] = useState<SectionId>("foundation");
  const current = sections.find((item) => item.id === section) ?? sections[0];

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="sticky top-0 z-20 border-b border-line bg-paper/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <img src="/icon.png" alt="" width={40} height={40} className="size-10 rounded-xl" />
            <div>
              <p className="text-xl font-extrabold leading-none tracking-tight">
                <span className="italic text-[#3d8bff]">Quick</span> <span className="text-black">Mech</span>
              </p>
              <p className="text-sm text-muted">Breakdown happens. Help is nearby.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="rounded-lg bg-ok-soft px-3 py-2 text-sm font-medium text-ok">
              Complete
            </p>
            <AuthSlot />
          </div>
        </div>
      </header>

      <div className="mx-auto grid min-w-0 max-w-6xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:py-8">
        <nav aria-label="Architecture sections" className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <div className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
            {sections.map((item) => {
              const active = item.id === section;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={
                    active
                      ? "shrink-0 rounded-lg bg-navy px-4 py-3 text-left text-sm font-medium text-paper"
                      : "shrink-0 rounded-lg px-4 py-3 text-left text-sm font-medium text-navy hover:bg-card"
                  }
                  aria-current={active ? "page" : undefined}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </nav>

        <main className="min-w-0">
          <p className="text-sm font-medium tracking-wide text-blue uppercase">{current.kicker}</p>
          <h1 className="mt-1 font-display text-4xl font-semibold text-navy">{current.label}</h1>
          <div className="mt-6">
            {section === "foundation" && <FoundationPanel />}
            {section === "brief" && <Brief />}
            {section === "requirements" && <Requirements />}
            {section === "architecture" && <Architecture />}
            {section === "data" && <DataModel />}
            {section === "actors" && <Actors />}
            {section === "lifecycle" && <Lifecycle />}
            {section === "api" && <ApiMap />}
            {section === "structure" && <Structure />}
            {section === "roadmap" && <Roadmap onOpen={() => setSection("foundation")} />}
          </div>
        </main>
      </div>
    </div>
  );
}

function AuthSlot() {
  const { user, isPending } = useCurrentUserState();
  if (isPending) return <div className="h-10 w-24 animate-pulse rounded-lg bg-line" />;
  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link to="/login" className="rounded-lg px-3 py-3 text-sm font-medium text-navy">
          Sign in
        </Link>
        <Link to="/customer" className="rounded-lg bg-blue px-4 py-3 text-sm font-medium text-paper">
          Request help
        </Link>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <Link to="/customer" className="rounded-lg bg-blue px-4 py-3 text-sm font-medium text-paper">
        Request help
      </Link>
      <Link to="/mechanic" className="rounded-lg border border-line bg-card px-4 py-3 text-sm font-medium text-navy">
        Workshop
      </Link>
      <Link to="/account" className="rounded-lg px-3 py-2 text-sm font-medium text-navy">
        Account
      </Link>
      <UserButton />
    </div>
  );
}

function Brief() {
  return (
    <div className="space-y-6">
      <section className="border-l-4 border-orange bg-card p-5 shadow-sm rounded-xl">
        <h2 className="text-lg font-semibold text-navy">The problem</h2>
        <p className="mt-2 max-w-2xl text-base leading-relaxed">
          A motorcycle or scooter stops. The rider does not know which mechanic is close, free, and
          actually verified. Quick Mech is the dispatch desk for that moment: request help, watch them
          arrive, pay, and review.
        </p>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <Stat value="3" label="Roles, strictly separated" />
        <Stat value="14" label="Tables in the first schema" />
        <Stat value="10" label="Phases, this one is planning only" />
      </section>

      <section className="rounded-xl border border-line bg-card p-5">
        <h2 className="text-lg font-semibold text-navy">A job, from stop to review</h2>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2">
          {scenario.map((step, index) => (
            <li key={step} className="flex gap-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-navy text-sm font-semibold text-paper tabular-nums">
                {index + 1}
              </span>
              <span className="pt-1 text-sm leading-relaxed">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-xl border border-line bg-card p-5">
        <h2 className="text-lg font-semibold text-navy">In this phase</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {[
            "Functional and non-functional requirements",
            "Layered system architecture",
            "Entity model and relationship rules",
            "Use cases for four actors",
            "Booking lifecycle and concurrency",
            "REST map, folders, and the ten-phase roadmap",
          ].map((item) => (
            <li key={item} className="flex items-start gap-2 text-sm">
              <Check className="mt-0.5 size-4 shrink-0 text-ok" aria-hidden />
              {item}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-muted">
          The build is complete. A rider requests help, a mechanic takes the job, and an administrator approves workshops.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-navy">Target stack</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {[
            "React",
            "Java 21",
            "Spring Boot 3",
            "Spring Security + JWT",
            "PostgreSQL + Flyway",
            "WebSocket",
            "Razorpay test",
            "Docker Compose",
          ].map((item) => (
            <li key={item} className="rounded-lg border border-line bg-card px-3 py-2 text-sm">
              {item}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-xl bg-navy p-4 text-paper">
      <p className="font-display text-4xl font-semibold tabular-nums">{value}</p>
      <p className="mt-1 text-sm text-paper/80">{label}</p>
    </div>
  );
}

function Requirements() {
  return (
    <div className="space-y-6">
      <RoleList title="Customer" items={customerNeeds} />
      <RoleList title="Mechanic" items={mechanicNeeds} />
      <RoleList title="Administrator" items={adminNeeds} />

      <section className="rounded-xl border border-line bg-card p-5">
        <h2 className="text-lg font-semibold text-navy">Repair categories</h2>
        <p className="mt-1 text-sm text-muted">
          Each card later carries a name, description, icon, duration, an optional price range, and
          whether it is available. A price range is a hint, not a quote.
        </p>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {services.map((name, index) => (
            <li key={name} className="flex items-center gap-3 rounded-lg bg-paper px-3 py-2 text-sm">
              <span className="w-6 text-right font-semibold text-blue tabular-nums">{index + 1}</span>
              {name}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-navy">Non-functional</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {nonFunctional.map((item) => (
            <article key={item.title} className="rounded-xl border border-line bg-card p-4">
              <h3 className="font-semibold text-navy">{item.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">{item.body}</p>
            </article>
          ))}
        </div>
      </section>

      <ul className="space-y-2 text-sm">
        <li className="rounded-lg bg-warn-soft px-4 py-3 text-ink">
          A mechanic receives jobs only after an administrator sets verification to approved.
        </li>
        <li className="rounded-lg bg-bad-soft px-4 py-3 text-ink">
          Customers and mechanics never reach administrator functions.
        </li>
      </ul>
    </div>
  );
}

function RoleList({ title, items }: { title: string; items: string[] }) {
  return (
    <section>
      <h2 className="text-lg font-semibold text-navy">{title}</h2>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {items.map((item) => (
          <li key={item} className="rounded-lg border border-line bg-card px-3 py-2 text-sm">
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Architecture() {
  return (
    <div className="space-y-6">
      <p className="max-w-2xl text-sm leading-relaxed text-muted">
        The backend is the product. React renders three role shells and talks to Spring through
        DTOs. Entities never leave the server.
      </p>
      <ol className="space-y-3">
        {layers.map((layer, index) => (
          <li key={layer.name} className="rounded-xl border border-line bg-card p-4">
            <div className="flex items-baseline gap-3">
              <span className="font-display text-2xl font-semibold text-blue tabular-nums">0{index + 1}</span>
              <h2 className="text-lg font-semibold text-navy">{layer.name}</h2>
            </div>
            <p className="mt-1 text-sm leading-relaxed">{layer.detail}</p>
          </li>
        ))}
      </ol>

      <section className="grid gap-3 sm:grid-cols-3">
        <Aside icon={<Shield className="size-4" />} title="Security" body="JWT filter, role checks, BCrypt, global errors that do not leak internals." />
        <Aside icon={<Radio className="size-4" />} title="Live lane" body="Authenticated WebSocket for status and position. Polling if the socket drops." />
        <Aside icon={<Database className="size-4" />} title="Data" body="PostgreSQL, Flyway, indexes on status, email, and the latest location." />
      </section>

      <section className="rounded-xl bg-navy p-5 text-paper">
        <div className="flex items-center gap-2">
          <MapPin className="size-4" aria-hidden />
          <h2 className="text-lg font-semibold">Nearby search</h2>
        </div>
        <ol className="mt-3 space-y-2">
          {searchSteps.map((step, index) => (
            <li key={step} className="flex gap-3 text-sm leading-relaxed">
              <span className="font-semibold text-orange tabular-nums">{index + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

function Aside({ icon, title, body }: { icon: ReactNode; title: string; body: string }) {
  return (
    <article className="rounded-xl border border-line bg-card p-4">
      <div className="flex items-center gap-2 text-navy">
        {icon}
        <h3 className="font-semibold">{title}</h3>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
    </article>
  );
}

function DataModel() {
  const [selectedId, setSelectedId] = useState("bookings");
  const selected = entities.find((item) => item.id === selectedId) ?? entities[0];
  const linked = new Set([selected.id, ...selected.relates]);

  return (
    <div className="space-y-4">
      <p className="max-w-2xl text-sm leading-relaxed text-muted">
        Fourteen tables. Select one to read its fields. Related tables stay marked.
      </p>
      <div className="flex flex-wrap gap-2">
        {entities.map((entity) => {
          const on = entity.id === selected.id;
          const related = !on && linked.has(entity.id);
          return (
            <button
              key={entity.id}
              type="button"
              onClick={() => setSelectedId(entity.id)}
              className={
                on
                  ? "rounded-lg bg-navy px-3 py-2 text-sm font-medium text-paper"
                  : related
                    ? "rounded-lg bg-blue px-3 py-2 text-sm font-medium text-paper"
                    : "rounded-lg border border-line bg-card px-3 py-2 text-sm text-navy"
              }
            >
              {entity.name}
            </button>
          );
        })}
      </div>

      <article className="rounded-xl border border-line bg-card p-5">
        <h2 className="font-display text-3xl font-semibold text-navy">{selected.name}</h2>
        <p className="mt-1 text-sm text-muted">{selected.purpose}</p>
        <dl className="mt-4 divide-y divide-line">
          {selected.fields.map(([field, note]) => (
            <div key={field} className="grid gap-1 py-2 sm:grid-cols-[220px_1fr] sm:gap-4">
              <dt className="text-sm font-medium text-navy">{field}</dt>
              <dd className="text-sm text-muted">{note}</dd>
            </div>
          ))}
        </dl>
      </article>

      <section className="rounded-xl border border-line bg-card p-5">
        <h2 className="text-lg font-semibold text-navy">Relationship rules</h2>
        <ul className="mt-3 space-y-2">
          {rules.map((rule) => (
            <li key={rule} className="text-sm leading-relaxed">
              {rule}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Actors() {
  return (
    <div className="space-y-4">
      <p className="max-w-2xl text-sm leading-relaxed text-muted">
        Four actors. The system actor covers expiry, distance, notifications, and payment checks so
        those rules are not left inside a screen.
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        {actors.map((actor) => (
          <article key={actor.name} className="rounded-xl border border-line bg-card p-4">
            <h2 className="text-lg font-semibold text-navy">{actor.name}</h2>
            <ul className="mt-3 space-y-2">
              {actor.cases.map((item) => (
                <li key={item} className="rounded-lg border border-line px-3 py-2 text-sm">
                  {item}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </div>
  );
}

function Lifecycle() {
  return (
    <div className="space-y-6">
      <ol className="space-y-2">
        {statuses.map((status) => (
          <li
            key={status.name}
            className="grid gap-1 rounded-xl border border-line bg-card px-4 py-3 sm:grid-cols-[180px_1fr] sm:items-center"
          >
            <span
              className={
                status.tone === "end"
                  ? "text-sm font-semibold text-ok"
                  : status.tone === "stop"
                    ? "text-sm font-semibold text-bad"
                    : status.tone === "wait"
                      ? "text-sm font-semibold text-warn"
                      : "text-sm font-semibold text-blue"
              }
            >
              {status.name}
            </span>
            <span className="text-sm text-muted">{status.note}</span>
          </li>
        ))}
      </ol>

      <section className="rounded-xl border border-line bg-card p-5">
        <h2 className="text-lg font-semibold text-navy">Allowed moves</h2>
        <ul className="mt-3 space-y-2">
          {transitions.map((line) => (
            <li key={line} className="text-sm leading-relaxed">
              {line}
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-xl bg-navy p-5 text-paper">
        <div className="flex items-center gap-2">
          <Lock className="size-4" aria-hidden />
          <h2 className="text-lg font-semibold">Concurrency</h2>
        </div>
        <ul className="mt-3 space-y-2">
          {concurrency.map((line) => (
            <li key={line} className="text-sm leading-relaxed">
              {line}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function ApiMap() {
  return (
    <div className="space-y-6">
      <p className="max-w-2xl text-sm leading-relaxed text-muted">
        Contracts for Swagger. Controllers return DTOs and consistent error bodies. Status codes
        follow the method: 201 on create, 409 on a booking conflict, 403 when the role is wrong.
      </p>
      {apis.map((group) => (
        <section key={group.name}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold text-navy">{group.name}</h2>
            <p className="text-sm text-muted">{group.role}</p>
          </div>
          <ul className="mt-3 divide-y divide-line overflow-hidden rounded-xl border border-line bg-card">
            {group.calls.map((call) => (
              <li key={call.method + call.path} className="grid gap-1 px-4 py-3 sm:grid-cols-[88px_1fr] sm:gap-3">
                <span className="text-sm font-semibold text-blue">{call.method}</span>
                <div>
                  <p className="text-sm font-medium break-all text-navy">{call.path}</p>
                  <p className="text-sm text-muted">{call.does}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Structure() {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Tree title="Frontend" rows={frontendTree} />
      <Tree title="Backend" rows={backendTree} />
    </div>
  );
}

function Tree({ title, rows }: { title: string; rows: { path: string; note: string }[] }) {
  return (
    <section className="rounded-xl border border-line bg-card p-4">
      <h2 className="text-lg font-semibold text-navy">{title}</h2>
      <ul className="mt-3 space-y-2">
        {rows.map((row) => (
          <li key={row.path} className="flex items-start gap-2">
            <Folder className="mt-0.5 size-4 shrink-0 text-blue" aria-hidden />
            <div>
              <p className="text-sm font-medium break-all text-navy">{row.path}</p>
              <p className="text-sm text-muted">{row.note}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Roadmap({ onOpen }: { onOpen: () => void }) {
  return (
    <div className="space-y-4">
      <p className="max-w-2xl text-sm leading-relaxed text-muted">
        All ten phases are in this app. Cash and UPI are confirmed by the mechanic.
      </p>
      <ol className="space-y-3">
        {phases.map((phase) => (
          <li
            key={phase.n}
            className={
              phase.state === "now"
                ? "rounded-xl bg-navy p-4 text-paper"
                : "rounded-xl border border-line bg-card p-4"
            }
          >
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-lg font-semibold">
                <span className="tabular-nums">{phase.n}. </span>
                {phase.title}
              </h2>
              <span
                className={
                  phase.state === "now"
                    ? "text-sm text-orange"
                    : phase.state === "done"
                      ? "text-sm text-ok"
                      : "text-sm text-muted"
                }
              >
                {phase.state === "now" ? "Live" : phase.state === "done" ? "Approved" : "Locked"}
              </span>
            </div>
            <ul className="mt-2 flex flex-wrap gap-2">
              {phase.items.map((item) => (
                <li
                  key={item}
                  className={
                    phase.state === "now"
                      ? "rounded-lg bg-navy-soft px-2 py-1 text-sm"
                      : phase.state === "done"
                        ? "rounded-lg bg-ok-soft px-2 py-1 text-sm text-ink"
                        : "rounded-lg bg-paper px-2 py-1 text-sm"
                  }
                >
                  {item}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      <button
        type="button"
        onClick={onOpen}
        className="rounded-lg bg-blue px-4 py-3 text-sm font-medium text-paper"
      >
        Open the live check
      </button>
    </div>
  );
}
