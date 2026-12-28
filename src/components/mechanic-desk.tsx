import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { fieldClass } from "@/components/auth-frame";
import { JobMap } from "@/components/job-map";
import { findPlace, placeFromHere } from "@/lib/places";
import { FollowUpPanel } from "@/components/follow-up";
import { Inbox } from "@/components/inbox";
import { JobRail } from "@/components/job-rail";
import { UserButton } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import {
  acceptRequest,
  advanceRequest,
  declineRequest,
  getMechanicDispatch,
  type MechanicOffer,
} from "@/lib/dispatch";
import { canGoOnline, reviewBlockers } from "@/lib/mechanic-input";
import {
  getMechanicBoard,
  saveMechanicLocation,
  saveMechanicSetup,
  setMechanicOnline,
  submitMechanicReview,
  type MechanicBoard,
} from "@/lib/mechanic";

type Tab = "setup" | "review" | "online" | "jobs";

const STATUS_LABEL: Record<MechanicBoard["profile"]["verification"], string> = {
  NOT_SUBMITTED: "Not submitted",
  PENDING: "Waiting for an administrator",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

export function MechanicDesk() {
  const { user, isPending } = useCurrentUserState();
  const [tab, setTab] = useState<Tab>("setup");
  const [board, setBoard] = useState<MechanicBoard | null>(null);
  const [denied, setDenied] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const [banner, setBanner] = useState("");

  useEffect(() => {
    if (isPending || !user) return;
    let cancelled = false;
    getMechanicBoard()
      .then((data) => {
        if (cancelled) return;
        if (!data.ok) {
          setDenied(true);
          setStatus("ready");
          return;
        }
        setBoard(data);
        setStatus("ready");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Could not load the workshop.");
        setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [isPending, user]);

  function apply(next: MechanicBoard | { ok: false }) {
    if (!next.ok) {
      setDenied(true);
      return;
    }
    setBoard(next);
  }

  if (isPending || (user && status === "loading")) {
    return (
      <Shell>
        <div className="h-48 animate-pulse rounded-xl bg-line" aria-busy="true" />
      </Shell>
    );
  }

  if (!user) {
    return (
      <Shell>
        <h1 className="text-3xl font-extrabold tracking-tight text-black">Workshop</h1>
        <p className="mt-2 text-sm text-muted">Sign in as a mechanic to set up your profile.</p>
        <Link to="/login" className="mt-6 inline-block rounded-lg bg-blue px-4 py-3 text-sm font-medium text-paper">
          Sign in
        </Link>
      </Shell>
    );
  }

  if (denied) {
    return (
      <Shell>
        <h1 className="text-3xl font-extrabold tracking-tight text-black">Mechanics only</h1>
        <p className="mt-2 max-w-md text-sm text-muted">This desk is for people who repair bikes.</p>
        <Link to="/customer" className="mt-6 inline-block rounded-lg bg-blue px-4 py-3 text-sm font-medium text-paper">
          Request help
        </Link>
      </Shell>
    );
  }

  if (status === "error" || !board) {
    return (
      <Shell>
        <h1 className="text-3xl font-extrabold tracking-tight text-black">Could not open the workshop</h1>
        <p className="mt-2 text-sm text-bad">{error}</p>
      </Shell>
    );
  }

  return (
    <Shell inbox>
      <h1 className="text-3xl font-extrabold tracking-tight text-black">Workshop</h1>
      <p className="mt-1 text-sm text-muted">
        {board.profile.name}. An open request goes to the first approved mechanic who accepts it.
      </p>
      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {(
          [
            ["setup", "Setup"],
            ["review", "Review"],
            ["online", "Online"],
            ["jobs", "Jobs"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={tab === id}
            onClick={() => {
              setTab(id);
              setError("");
            }}
            className={
              tab === id
                ? "shrink-0 rounded-full bg-black px-4 py-2.5 text-sm font-semibold text-white"
                : "shrink-0 rounded-full border border-line bg-white px-4 py-2.5 text-sm font-semibold text-black"
            }
          >
            {label}
          </button>
        ))}
      </div>
      {banner ? <p className="mt-4 rounded-lg bg-ok-soft px-3 py-3 text-sm text-ink">{banner}</p> : null}
      {error ? <p className="mt-4 rounded-lg bg-bad-soft px-3 py-3 text-sm text-bad">{error}</p> : null}
      <div className="mt-4">
        {tab === "setup" ? (
          <SetupForm
            board={board}
            onSaved={(next) => {
              apply(next);
              setBanner("Setup saved.");
              setError("");
            }}
            onError={setError}
          />
        ) : null}
        {tab === "review" ? (
          <ReviewPanel
            board={board}
            onSubmitted={(next) => {
              apply(next);
              setBanner("Submitted. An administrator has not reviewed it yet.");
              setError("");
            }}
            onError={setError}
          />
        ) : null}
        {tab === "online" ? (
          <OnlinePanel
            board={board}
            onChanged={(next) => {
              apply(next);
              setError("");
            }}
            onError={setError}
          />
        ) : null}
        {tab === "jobs" ? <JobsPanel onError={setError} /> : null}
      </div>
    </Shell>
  );
}

function Shell({ children, inbox = false }: { children: ReactNode; inbox?: boolean }) {
  return (
    <div className="min-h-screen bg-[#f6f7fb] text-ink">
      <header className="sticky top-0 z-20 border-b border-line bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-4 py-3">
          <Link to="/" className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
            <img src="/icon.png" alt="" width={32} height={32} className="size-8 rounded-lg" />
            <span>
              <span className="italic text-[#3d8bff]">Quick</span> <span className="text-black">Mech</span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            {inbox ? <Inbox /> : null}
            <Link to="/account" className="text-sm font-medium text-navy">
              Account
            </Link>
            <UserButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">{children}</main>
    </div>
  );
}

function SetupForm({
  board,
  onSaved,
  onError,
}: {
  board: MechanicBoard;
  onSaved: (board: MechanicBoard) => void;
  onError: (message: string) => void;
}) {
  const [name, setName] = useState(board.profile.name);
  const [mobile, setMobile] = useState(board.profile.mobile);
  const [workshop, setWorkshop] = useState(board.profile.workshop);
  const [experience, setExperience] = useState(String(board.profile.experience));
  const [visitCharge, setVisitCharge] = useState(String(board.profile.visitCharge));
  const [radiusKm, setRadiusKm] = useState(String(board.profile.radiusKm));
  const [licence, setLicence] = useState(board.profile.licence);
  const [serviceIds, setServiceIds] = useState<string[]>(board.profile.serviceIds);
  const [pending, setPending] = useState(false);

  function toggle(id: string) {
    setServiceIds((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    try {
      const next = await saveMechanicSetup({
        data: {
          name,
          mobile,
          workshop,
          experience: Number(experience),
          visitCharge: Number(visitCharge),
          radiusKm: Number(radiusKm),
          licence,
          serviceIds,
        },
      });
      if (!next.ok) onError("Only a mechanic can save this.");
      else onSaved(next);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : "Could not save the setup.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <label className="block text-sm font-medium text-navy">
        Name
        <input className={fieldClass} value={name} onChange={(event) => setName(event.target.value)} required />
      </label>
      <label className="block text-sm font-medium text-navy">
        Mobile
        <input className={fieldClass} value={mobile} onChange={(event) => setMobile(event.target.value)} required />
      </label>
      <p className="text-sm text-muted">Email {board.profile.email} stays as it was at sign-up.</p>
      <label className="block text-sm font-medium text-navy">
        Workshop
        <input className={fieldClass} value={workshop} onChange={(event) => setWorkshop(event.target.value)} required />
      </label>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block text-sm font-medium text-navy">
          Years
          <input className={fieldClass} inputMode="numeric" value={experience} onChange={(event) => setExperience(event.target.value)} required />
        </label>
        <label className="block text-sm font-medium text-navy">
          Visit charge, ₹
          <input className={fieldClass} inputMode="numeric" value={visitCharge} onChange={(event) => setVisitCharge(event.target.value)} required />
        </label>
        <label className="block text-sm font-medium text-navy">
          Coverage, km
          <input className={fieldClass} inputMode="numeric" value={radiusKm} onChange={(event) => setRadiusKm(event.target.value)} required />
        </label>
      </div>
      <label className="block text-sm font-medium text-navy">
        Licence number
        <input className={fieldClass} value={licence} onChange={(event) => setLicence(event.target.value)} />
      </label>
      <fieldset>
        <legend className="text-sm font-medium text-navy">Repairs you can do</legend>
        <div className="mt-2 space-y-2">
          {board.services.map((service) => {
            const on = serviceIds.includes(service.id);
            return (
              <button
                key={service.id}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(service.id)}
                className={
                  on
                    ? "block w-full rounded-xl bg-navy p-4 text-left text-paper"
                    : "block w-full rounded-xl border border-line bg-card p-4 text-left"
                }
              >
                <span className="font-semibold">{service.name}</span>
                <span className="mt-1 block text-sm opacity-80">
                  {service.kind === "FOUR_WHEELER" ? "4 wheeler" : "2 wheeler"} · {service.description}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>
      <button type="submit" disabled={pending} className="rounded-lg bg-blue px-4 py-3 text-sm font-medium text-paper disabled:opacity-60">
        {pending ? "Saving…" : "Save setup"}
      </button>
    </form>
  );
}

function ReviewPanel({
  board,
  onSubmitted,
  onError,
}: {
  board: MechanicBoard;
  onSubmitted: (board: MechanicBoard) => void;
  onError: (message: string) => void;
}) {
  const [pending, setPending] = useState(false);
  const blockers = reviewBlockers({
    name: board.profile.name,
    workshop: board.profile.workshop,
    experience: board.profile.experience,
    visitCharge: board.profile.visitCharge,
    radiusKm: board.profile.radiusKm,
    licence: board.profile.licence,
    serviceCount: board.profile.serviceIds.length,
  });
  const status = board.profile.verification;
  const tone =
    status === "APPROVED" ? "bg-ok-soft" : status === "REJECTED" ? "bg-bad-soft" : status === "PENDING" ? "bg-warn-soft" : "bg-card";

  return (
    <section className="space-y-4">
      <p className={`rounded-xl px-4 py-3 text-sm font-medium text-navy ${tone}`}>{STATUS_LABEL[status]}</p>
      <dl className="space-y-1 text-sm">
        <Row label="Workshop" value={board.profile.workshop || "—"} />
        <Row label="Experience" value={`${board.profile.experience} years`} />
        <Row label="Visit charge" value={`₹${board.profile.visitCharge}`} />
        <Row label="Coverage" value={`${board.profile.radiusKm} km`} />
        <Row label="Licence" value={board.profile.licence || "—"} />
        <Row label="Repairs" value={String(board.profile.serviceIds.length)} />
      </dl>
      {blockers.length > 0 ? (
        <ul className="space-y-1 text-sm text-bad">
          {blockers.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : null}
      {status === "NOT_SUBMITTED" || status === "REJECTED" ? (
        <button
          type="button"
          disabled={pending || blockers.length > 0}
          className="rounded-lg bg-blue px-4 py-3 text-sm font-medium text-paper disabled:opacity-60"
          onClick={() => {
            setPending(true);
            submitMechanicReview()
              .then((next) => {
                if (!next.ok) onError("Only a mechanic can submit this.");
                else onSubmitted(next);
              })
              .catch((err: unknown) => onError(err instanceof Error ? err.message : "Could not submit."))
              .finally(() => setPending(false));
          }}
        >
          {pending ? "Submitting…" : "Submit for review"}
        </button>
      ) : status === "APPROVED" ? (
        <p className="text-sm text-muted">Approved. Go online to take a request inside your coverage.</p>
      ) : (
        <p className="text-sm text-muted">You cannot approve yourself. An administrator does that from the admin desk.</p>
      )}
    </section>
  );
}

function OnlinePanel({
  board,
  onChanged,
  onError,
}: {
  board: MechanicBoard;
  onChanged: (board: MechanicBoard) => void;
  onError: (message: string) => void;
}) {
  const saved = board.profile.location;
  const [street, setStreet] = useState("");
  const [landmark, setLandmark] = useState("");
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(saved ? { lat: saved.lat, lng: saved.lng } : null);
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const allowed = canGoOnline(board.profile.verification);

  useEffect(() => {
    if (!saved) return;
    let cancelled = false;
    placeFromHere({ data: { lat: saved.lat, lng: saved.lng } })
      .then((place) => {
        if (cancelled) return;
        setStreet(place.street);
        setLandmark(place.landmark);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [saved]);

  async function setOnline(online: boolean) {
    setPending(true);
    try {
      const next = await setMechanicOnline({ data: online });
      if (!next.ok) onError("Only a mechanic can change this.");
      else onChanged(next);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : "Could not update availability.");
    } finally {
      setPending(false);
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setNote("");
    try {
      const located = pin ?? (await findPlace({ data: { street, landmark } }));
      const next = await saveMechanicLocation({ data: { lat: located.lat, lng: located.lng } });
      if (!next.ok) onError("Only a mechanic can save a location.");
      else onChanged(next);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : "Could not save the location.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        {allowed
          ? "You are approved. Going online lets you accept a request inside your coverage."
          : "You can go online only after an administrator approves you. You can still save a location."}
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          aria-pressed={!board.profile.online}
          disabled={pending}
          onClick={() => void setOnline(false)}
          className={!board.profile.online ? "rounded-lg bg-navy px-4 py-3 text-sm font-medium text-paper" : "rounded-lg border border-line px-4 py-3 text-sm font-medium text-navy"}
        >
          Offline
        </button>
        <button
          type="button"
          aria-pressed={board.profile.online}
          disabled={pending || !allowed}
          onClick={() => void setOnline(true)}
          className={board.profile.online ? "rounded-lg bg-ok px-4 py-3 text-sm font-medium text-paper" : "rounded-lg border border-line px-4 py-3 text-sm font-medium text-navy disabled:opacity-50"}
        >
          Online
        </button>
      </div>
      <form onSubmit={onSubmit} className="space-y-3">
        {pin ? (
          <JobMap job={pin} mechanic={null} place={street && landmark ? `${street} · ${landmark}` : "Your workshop"} helper={null} solo />
        ) : null}
        <label className="block text-sm font-medium text-navy">
          Street
          <input className={fieldClass} value={street} onChange={(event) => { setStreet(event.target.value); setPin(null); }} required />
        </label>
        <label className="block text-sm font-medium text-navy">
          Landmark
          <input className={fieldClass} value={landmark} onChange={(event) => { setLandmark(event.target.value); setPin(null); }} required />
        </label>
        <button
          type="button"
          className="rounded-lg border border-line bg-card px-4 py-3 text-sm font-medium text-navy"
          onClick={() => {
            setNote("");
            if (!navigator.geolocation) {
              setNote("This browser has no location service. Type the street and a landmark.");
              return;
            }
            navigator.geolocation.getCurrentPosition(
              (pos) => {
                const here = { lat: pos.coords.latitude, lng: pos.coords.longitude };
                setPin(here);
                placeFromHere({ data: here })
                  .then((place) => {
                    setStreet(place.street);
                    setLandmark(place.landmark);
                    setPin({ lat: place.lat, lng: place.lng });
                    setNote(place.line);
                  })
                  .catch(() => setNote("Could not name this place. Type the street and a landmark."));
              },
              () => setNote("Location was blocked. Type the street and a landmark."),
              { enableHighAccuracy: true, timeout: 8000 },
            );
          }}
        >
          Use where I am
        </button>
        {note ? <p className="text-sm text-muted">{note}</p> : null}
        {saved ? <p className="text-sm text-muted">Last saved {saved.when}.</p> : <p className="text-sm text-muted">No location saved yet.</p>}
        <button type="submit" disabled={pending} className="rounded-lg bg-blue px-4 py-3 text-sm font-medium text-paper disabled:opacity-60">
          {pending ? "Saving…" : "Save location"}
        </button>
      </form>
    </div>
  );
}

function JobsPanel({ onError }: { onError: (message: string) => void }) {
  const [jobs, setJobs] = useState<MechanicOffer[] | null>(null);
  const [pending, setPending] = useState("");

  useEffect(() => {
    let cancelled = false;
    getMechanicDispatch()
      .then((data) => {
        if (!cancelled) setJobs(data ?? []);
      })
      .catch((err: unknown) => {
        if (!cancelled) onError(err instanceof Error ? err.message : "Could not load jobs.");
      });
    return () => {
      cancelled = true;
    };
  }, [onError]);

  function run(reference: string, action: (reference: string) => Promise<MechanicOffer[] | null>) {
    setPending(reference);
    action(reference)
      .then((next) => {
        setJobs(next ?? []);
      })
      .catch((err: unknown) => onError(err instanceof Error ? err.message : "Could not update the job."))
      .finally(() => setPending(""));
  }

  if (!jobs) return <div className="h-24 animate-pulse rounded-xl bg-line" />;

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">
        Open requests are inside your coverage. Accepting locks the job to you. Passing leaves it for someone else.
      </p>
      {jobs.length === 0 ? (
        <p className="text-sm text-muted">
          No open request in range. You must be approved, online, and have a saved location.
        </p>
      ) : null}
      <ul className="space-y-3">
        {jobs.map((job) => (
          <li key={job.reference} className="rounded-xl border border-line bg-card p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-semibold text-navy">{job.reference}</h2>
              <p className="text-sm font-medium text-warn">{job.status}</p>
            </div>
            <JobRail status={job.status} />
            <p className="mt-1 text-sm">{job.service}</p>
            <p className="mt-1 text-sm text-ink">{job.problem}</p>
            <p className="mt-1 text-sm text-muted">
              {job.address} · {job.distanceKm} km
            </p>
            {job.customer ? (
              <p className="mt-2 text-sm text-ink">
                {job.customer.name} · {job.customer.mobile}
              </p>
            ) : null}
            <div className="mt-3 flex flex-wrap gap-2">
              {job.status === "PENDING" ? (
                <>
                  <button
                    type="button"
                    disabled={pending === job.reference}
                    className="rounded-lg bg-blue px-3 py-2 text-sm font-medium text-paper"
                    onClick={() => run(job.reference, (reference) => acceptRequest({ data: reference }))}
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    disabled={pending === job.reference}
                    className="rounded-lg border border-line px-3 py-2 text-sm font-medium text-navy"
                    onClick={() => run(job.reference, (reference) => declineRequest({ data: reference }))}
                  >
                    Pass
                  </button>
                </>
              ) : null}
              {job.next ? (
                <button
                  type="button"
                  disabled={pending === job.reference}
                  className="rounded-lg bg-navy px-3 py-2 text-sm font-medium text-paper"
                  onClick={() => run(job.reference, (reference) => advanceRequest({ data: reference }))}
                >
                  Mark {job.next.replaceAll("_", " ").toLowerCase()}
                </button>
              ) : null}
            </div>
            {job.mine ? <FollowUpPanel reference={job.reference} status={job.status} /> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="font-medium text-navy">{value}</dd>
    </div>
  );
}
