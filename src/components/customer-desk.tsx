import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  createBooking,
  deleteVehicle,
  getCustomerBoard,
  saveVehicle,
  updateCustomerProfile,
  type CustomerBoard,
  type CustomerVehicle,
} from "@/lib/customer";
import { UserButton } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { fieldClass } from "@/components/auth-frame";
import { FollowUpPanel } from "@/components/follow-up";
import { Inbox } from "@/components/inbox";
import { JobRail } from "@/components/job-rail";
import { averageBill, cancelRequest, getCustomerDispatch, quoteAverage, type AverageBill, type CustomerJob } from "@/lib/dispatch";
import { deletePlace, findPlace, getPlaces, placeFromHere, savePlace, type SavedPlace } from "@/lib/places";

const PROBLEM_OPTIONS: Record<string, string[]> = {
  "bike-not-starting": [
    "The engine will not turn over.",
    "It starts, then dies straight away.",
    "The starter only clicks.",
    "The key turns and nothing happens.",
  ],
  "battery-failure": [
    "The battery is completely flat.",
    "The lights are dim and it will not start.",
    "I need a jump-start.",
    "The battery dies after a short ride.",
  ],
  "tyre-puncture": [
    "The front tyre is flat.",
    "The rear tyre is flat.",
    "It is a slow puncture and still losing air.",
    "The tube has blown out.",
  ],
  chain: [
    "The chain has come off.",
    "The chain has snapped.",
    "The chain is too loose to ride.",
    "The chain is jammed.",
  ],
  brakes: [
    "The front brake will not hold.",
    "The rear brake will not hold.",
    "The lever feels spongy.",
    "A brake is stuck on.",
  ],
  clutch: [
    "The clutch is slipping.",
    "The clutch will not engage.",
    "The clutch cable feels broken.",
    "The bike creeps in gear with the lever pulled.",
  ],
  engine: [
    "The engine is knocking.",
    "The engine is overheating.",
    "There is smoke from the engine.",
    "It lost power and will not rev.",
  ],
  fuel: [
    "I have run out of fuel.",
    "Fuel is not reaching the engine.",
    "Petrol is leaking.",
    "It coughs and dies under load.",
  ],
  electrical: [
    "The lights do not work.",
    "The horn does not work.",
    "An indicator or a wire has failed.",
    "The charging light stays on.",
  ],
  general: [
    "There is a strange noise while riding.",
    "The bike will not move.",
    "It is still rideable, but something is wrong.",
    "I need a check before I ride further.",
  ],
  "car-not-starting": [
    "The car will not start.",
    "It starts, then dies.",
    "The starter only clicks.",
    "The key turns and nothing happens.",
  ],
  "car-battery": [
    "The battery is completely flat.",
    "I need a jump-start.",
    "The lights are dim and it will not start.",
    "The battery dies after a short drive.",
  ],
  "car-tyre": [
    "The front tyre is flat.",
    "A rear tyre is flat.",
    "It is a slow puncture.",
    "More than one tyre is down.",
  ],
  "car-brakes": [
    "The brake pedal is soft.",
    "The brakes are grinding.",
    "The car pulls to one side when I brake.",
    "The handbrake will not hold.",
  ],
  "car-engine": [
    "The engine is knocking.",
    "The engine is overheating.",
    "There is smoke from the engine.",
    "It lost power and will not rev.",
  ],
  "car-fuel": [
    "I have run out of fuel.",
    "Fuel is not reaching the engine.",
    "Petrol is leaking.",
    "It coughs and dies under load.",
  ],
  "car-electrical": [
    "The lights do not work.",
    "The horn does not work.",
    "A warning light stays on.",
    "The car will not lock or unlock.",
  ],
  "car-ac": [
    "The temperature gauge is in the red.",
    "Coolant is leaking.",
    "The radiator fan is not running.",
    "Steam is coming from the bonnet.",
  ],
  "car-gear": [
    "It will not go into gear.",
    "It slips out of gear.",
    "The clutch pedal stays on the floor.",
    "There is a grinding noise when I change gear.",
  ],
  "car-general": [
    "There is a strange noise while driving.",
    "The car will not move.",
    "It is still driveable, but something is wrong.",
    "I need a check before I drive further.",
  ],
};

function problemsFor(serviceId: string) {
  return PROBLEM_OPTIONS[serviceId] ?? PROBLEM_OPTIONS.general;
}

function servicesFor(board: CustomerBoard, vehicleId: string) {
  const vehicle = board.vehicles.find((item) => item.id === vehicleId) ?? board.vehicles[0];
  const kind = vehicle?.type === "FOUR_WHEELER" ? "FOUR_WHEELER" : "TWO_WHEELER";
  const list = board.services.filter((service) => service.kind === kind);
  return list.length > 0 ? list : board.services;
}

type Tab = "request" | "vehicles" | "requests" | "profile";

export function CustomerDesk() {
  const { user, isPending } = useCurrentUserState();
  const [tab, setTab] = useState<Tab>("request");
  const [board, setBoard] = useState<CustomerBoard | null>(null);
  const [denied, setDenied] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const [banner, setBanner] = useState("");

  useEffect(() => {
    if (isPending || !user) return;
    let cancelled = false;
    getCustomerBoard()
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
        setError(err instanceof Error ? err.message : "Could not load your vehicles.");
        setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [isPending, user]);

  function apply(next: CustomerBoard | { ok: false }) {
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
        <h1 className="text-3xl font-extrabold tracking-tight text-black">Request help</h1>
        <p className="mt-2 text-sm text-muted">Sign in as a rider to save a vehicle and open a request.</p>
        <Link to="/login" className="mt-6 inline-block rounded-lg bg-blue px-4 py-3 text-sm font-medium text-paper">
          Sign in
        </Link>
      </Shell>
    );
  }

  if (denied) {
    return (
      <Shell>
        <h1 className="text-3xl font-extrabold tracking-tight text-black">Riders only</h1>
        <p className="mt-2 max-w-md text-sm text-muted">This desk is for people who need a repair.</p>
        <Link to="/mechanic" className="mt-6 inline-block rounded-lg bg-navy px-4 py-3 text-sm font-medium text-paper">
          Open the workshop
        </Link>
      </Shell>
    );
  }

  if (status === "error" || !board) {
    return (
      <Shell>
        <h1 className="text-3xl font-extrabold tracking-tight text-black">Could not open the desk</h1>
        <p className="mt-2 text-sm text-bad">{error}</p>
      </Shell>
    );
  }

  return (
    <Shell inbox>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-black">Request help</h1>
          <p className="mt-1 max-w-md text-sm text-muted">
            {board.profile.fullName}, pick the fault and the street. You will see an average bill before it goes out.
          </p>
        </div>
      </div>
      <div className="sticky top-0 z-10 -mx-4 mt-4 flex gap-2 overflow-x-auto bg-[#f6f7fb] px-4 py-2">
        {(
          [
            ["request", "New request"],
            ["vehicles", "Vehicles"],
            ["requests", "My requests"],
            ["profile", "Profile"],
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
        {tab === "request" ? (
          <RequestForm
            board={board}
            onDone={(next, reference) => {
              apply(next);
              setBanner(`Request ${reference} is pending. No mechanic is assigned yet.`);
              setTab("requests");
              setError("");
            }}
            onError={setError}
            onVehicles={() => setTab("vehicles")}
          />
        ) : null}
        {tab === "vehicles" ? (
          <VehicleForm
            vehicles={board.vehicles}
            onSaved={(next) => {
              apply(next);
              setError("");
            }}
            onError={setError}
          />
        ) : null}
        {tab === "requests" ? <RequestList /> : null}
        {tab === "profile" ? (
          <ProfileForm
            board={board}
            onSaved={(next) => {
              apply(next);
              setBanner("Profile saved.");
              setError("");
            }}
            onError={setError}
          />
        ) : null}
      </div>
    </Shell>
  );
}

function Shell({ children, inbox = false }: { children: ReactNode; inbox?: boolean }) {
  return (
    <div className="min-h-screen bg-[#f6f7fb] text-ink">
      <header className="sticky top-0 z-20 border-b border-line bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-4 py-3">
          <Link to="/" className="flex min-w-0 items-center gap-2 text-xl font-extrabold tracking-tight">
            <img src="/icon.png" alt="" width={32} height={32} className="size-8 shrink-0 rounded-lg" />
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

function RequestForm({
  board,
  onDone,
  onError,
  onVehicles,
}: {
  board: CustomerBoard;
  onDone: (board: CustomerBoard, reference: string) => void;
  onError: (message: string) => void;
  onVehicles: () => void;
}) {
  const [vehicleId, setVehicleId] = useState(board.vehicles[0]?.id ?? "");
  const offered = servicesFor(board, vehicleId);
  const [serviceId, setServiceId] = useState(offered[0]?.id ?? "");
  const [problem, setProblem] = useState(problemsFor(offered[0]?.id ?? "")[0]);
  const [street, setStreet] = useState("");
  const [landmark, setLandmark] = useState("");
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [locNote, setLocNote] = useState("");
  const [pending, setPending] = useState(false);
  const [places, setPlaces] = useState<SavedPlace[]>([]);
  const [placeLabel, setPlaceLabel] = useState<"HOME" | "WORK" | "OTHER">("HOME");
  const chosen = board.services.find((service) => service.id === serviceId);
  const [quote, setQuote] = useState<AverageBill | null>(
    chosen ? averageBill(chosen.priceMin, chosen.priceMax, []) : null,
  );

  useEffect(() => {
    if (!chosen) return;
    const local = averageBill(chosen.priceMin, chosen.priceMax, []);
    if (!pin) {
      setQuote(local);
      return;
    }
    let cancelled = false;
    quoteAverage({ data: { serviceId, lat: pin.lat, lng: pin.lng } })
      .then((next) => {
        if (!cancelled) setQuote(next);
      })
      .catch(() => {
        if (!cancelled) setQuote(local);
      });
    return () => {
      cancelled = true;
    };
  }, [chosen, pin, serviceId]);

  useEffect(() => {
    let cancelled = false;
    getPlaces()
      .then((next) => {
        if (!cancelled) setPlaces(next);
      })
      .catch(() => {
        if (!cancelled) setPlaces([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (board.vehicles.length === 0) {
    return (
      <section className="rounded-xl border border-line bg-card p-5">
        <h2 className="text-lg font-semibold text-navy">Add a vehicle first</h2>
        <p className="mt-1 text-sm text-muted">A request needs the vehicle that is stuck.</p>
        <button type="button" onClick={onVehicles} className="mt-4 rounded-lg bg-blue px-4 py-3 text-sm font-medium text-paper">
          Add a vehicle
        </button>
      </section>
    );
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    onError("");
    try {
      const located = pin ?? (await findPlace({ data: { street, landmark } }));
      const line = `${street.trim()} · ${landmark.trim()}`;
      const next = await createBooking({
        data: {
          vehicleId,
          serviceId,
          problem,
          address: line,
          lat: located.lat,
          lng: located.lng,
          photo,
        },
      });
      if (!next.ok || !next.reference) {
        onError("Only a rider can open a request.");
        setPending(false);
        return;
      }
      const { reference, ...board } = next;
      onDone(board, reference);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : "Could not open the request.");
      setPending(false);
    }
  }

  function useHere() {
    setLocNote("");
    if (!navigator.geolocation) {
      setLocNote("This browser has no location service. Type the street and a landmark.");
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
            setLocNote(`${place.line}. You can edit either line.`);
          })
          .catch(() => setLocNote("Could not name this place. Type the street and a landmark."));
      },
      () => setLocNote("Location was blocked. Type the street and a landmark."),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-3xl border border-line bg-white p-4 sm:p-5">
      <label className="block text-sm font-medium text-navy">
        Vehicle
        <select
          className={fieldClass}
          value={vehicleId}
          onChange={(event) => {
            const nextId = event.target.value;
            const nextService = servicesFor(board, nextId)[0];
            setVehicleId(nextId);
            if (nextService) {
              setServiceId(nextService.id);
              setProblem(problemsFor(nextService.id)[0]);
            }
          }}
        >
          {board.vehicles.map((vehicle) => (
            <option key={vehicle.id} value={vehicle.id}>
              {vehicleName(vehicle)} · {vehicle.type === "FOUR_WHEELER" ? "4 wheeler" : "2 wheeler"}
            </option>
          ))}
        </select>
      </label>
      <fieldset>
        <legend className="text-sm font-medium text-navy">What failed</legend>
        <div className="mt-2 space-y-2">
          {offered.map((service) => (
            <label
              key={service.id}
              className={
                serviceId === service.id
                  ? "block rounded-xl bg-navy p-4 text-paper"
                  : "block rounded-xl border border-line bg-card p-4"
              }
            >
              <input
                className="sr-only"
                type="radio"
                name="service"
                checked={serviceId === service.id}
                onChange={() => {
                  setServiceId(service.id);
                  setProblem(problemsFor(service.id)[0]);
                }}
              />
              <span className="font-semibold">{service.name}</span>
              <span className="mt-1 block text-sm opacity-80">
                {service.description} About {service.durationMin} min · ₹{service.priceMin}–{service.priceMax}, not a quote.
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="text-sm font-medium text-navy">What happened</legend>
        <div className="mt-2 grid gap-2">
          {problemsFor(serviceId).map((option) => (
            <button
              key={option}
              type="button"
              className={
                problem === option
                  ? "rounded-lg bg-navy px-3 py-3 text-left text-sm font-medium text-paper"
                  : "rounded-lg border border-line bg-card px-3 py-3 text-left text-sm font-medium text-navy"
              }
              onClick={() => setProblem(option)}
            >
              {option}
            </button>
          ))}
        </div>
      </fieldset>
      {quote ? (
        <p className="rounded-3xl bg-black p-5 text-white">
          <span className="text-xs font-semibold uppercase tracking-wide text-[#f5c400]">Average bill</span>
          <span className="mt-1 block text-4xl font-extrabold tracking-tight">{rupees(quote.total)}</span>
          <span className="mt-2 block text-sm text-white/75">
            {quote.km == null
              ? `Repair ${rupees(quote.repair)} for this fault. Travel is ₹${quote.perKm} per km once a mechanic is in range.`
              : `Repair ${rupees(quote.repair)} for this fault, plus ${rupees(quote.travel)} for ${quote.km} km at ₹${quote.perKm} per km.`}
          </span>
          <span className="mt-2 block text-sm text-white/60">An average, not the final bill. The mechanic sets that after the repair.</span>
        </p>
      ) : null}
      <label className="block text-sm font-medium text-navy">
        Street
        <input className={fieldClass} value={street} onChange={(event) => { setStreet(event.target.value); setPin(null); }} required />
      </label>
      <label className="block text-sm font-medium text-navy">
        Landmark
        <input className={fieldClass} value={landmark} onChange={(event) => { setLandmark(event.target.value); setPin(null); }} required />
      </label>
      <button type="button" onClick={useHere} className="rounded-lg border border-line bg-card px-4 py-3 text-sm font-medium text-navy">
        Use where I am
      </button>
      {locNote ? <p className="text-sm text-muted">{locNote}</p> : null}
      {places.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {places.map((place) => (
            <button
              key={place.id}
              type="button"
              className="rounded-lg border border-line bg-card px-3 py-2 text-sm text-navy"
              onClick={() => {
                const [savedStreet, savedLandmark] = place.line.split(" · ");
                setStreet(savedStreet || place.line);
                setLandmark(savedLandmark || "");
                setPin({ lat: place.lat, lng: place.lng });
                setLocNote(`Filled from ${place.label.toLowerCase()}.`);
              }}
            >
              {place.label.toLowerCase()} · {place.line}
            </button>
          ))}
        </div>
      ) : null}
      <div className="flex flex-wrap items-end gap-2">
        <label className="text-sm font-medium text-navy">
          Save this place
          <select className={fieldClass} value={placeLabel} onChange={(event) => setPlaceLabel(event.target.value as "HOME" | "WORK" | "OTHER")}>
            <option value="HOME">Home</option>
            <option value="WORK">Work</option>
            <option value="OTHER">Other</option>
          </select>
        </label>
        <button
          type="button"
          className="rounded-lg border border-line px-3 py-2 text-sm font-medium text-navy"
          onClick={() => {
            const line = `${street.trim()} · ${landmark.trim()}`;
            const ready = pin ? Promise.resolve(pin) : findPlace({ data: { street, landmark } });
            ready
              .then((located) => savePlace({ data: { label: placeLabel, line, lat: located.lat, lng: located.lng } }))
              .then((next) => {
                setPlaces(next);
                setLocNote("Place saved for the next request.");
              })
              .catch((err: unknown) => onError(err instanceof Error ? err.message : "Could not save that place."));
          }}
        >
          Save place
        </button>
        {places[0] ? (
          <button
            type="button"
            className="text-sm font-medium text-muted"
            onClick={() => {
              deletePlace({ data: places[0].id })
                .then(setPlaces)
                .catch((err: unknown) => onError(err instanceof Error ? err.message : "Could not remove that place."));
            }}
          >
            Remove latest
          </button>
        ) : null}
      </div>
      <label className="block text-sm font-medium text-navy">
        Photo, optional, under 80 KB
        <input
          className="mt-1 block text-sm"
          type="file"
          accept="image/*"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file) {
              setPhoto(null);
              return;
            }
            if (file.size > 80_000) {
              onError("That photo is too large. Use one under 80 KB.");
              event.target.value = "";
              return;
            }
            const reader = new FileReader();
            reader.onload = () => setPhoto(typeof reader.result === "string" ? reader.result : null);
            reader.readAsDataURL(file);
          }}
        />
      </label>
      <button type="submit" disabled={pending} className="w-full rounded-full bg-[#3d8bff] px-4 py-3.5 text-base font-semibold text-white disabled:opacity-60">
        {pending ? "Sending…" : "Open request"}
      </button>
    </form>
  );
}

function rupees(amount: number) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function vehicleName(vehicle: { manufacturer: string; model: string }) {
  if (!vehicle.model || vehicle.model === "-") return vehicle.manufacturer;
  return `${vehicle.manufacturer} ${vehicle.model}`;
}

function kindLabel(type: string) {
  return type === "FOUR_WHEELER" ? "4 wheeler" : "2 wheeler";
}

function VehicleForm({
  vehicles,
  onSaved,
  onError,
}: {
  vehicles: CustomerVehicle[];
  onSaved: (board: CustomerBoard) => void;
  onError: (message: string) => void;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [type, setType] = useState<"TWO_WHEELER" | "FOUR_WHEELER">("TWO_WHEELER");
  const [name, setName] = useState("");
  const [registration, setRegistration] = useState("");
  const [fuel, setFuel] = useState<"PETROL" | "ELECTRIC">("PETROL");
  const [pending, setPending] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  function edit(vehicle: CustomerVehicle) {
    setEditing(vehicle.id);
    setType(vehicle.type === "FOUR_WHEELER" ? "FOUR_WHEELER" : "TWO_WHEELER");
    setName(vehicleName(vehicle));
    setRegistration(vehicle.registration);
    setFuel(vehicle.fuel === "ELECTRIC" ? "ELECTRIC" : "PETROL");
  }

  function reset() {
    setEditing(null);
    setName("");
    setRegistration("");
    setType("TWO_WHEELER");
    setFuel("PETROL");
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    try {
      const next = await saveVehicle({
        data: { id: editing, type, manufacturer: name, model: "", registration, fuel },
      });
      if (!next.ok) {
        onError("Only a rider can save a vehicle.");
      } else {
        onSaved(next);
        reset();
      }
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : "Could not save the vehicle.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-4">
      {vehicles.length === 0 ? <p className="text-sm text-muted">No vehicles saved yet.</p> : null}
      <ul className="space-y-2">
        {vehicles.map((vehicle) => (
          <li key={vehicle.id} className="rounded-xl border border-line bg-card p-4">
            <p className="font-semibold text-navy">{vehicleName(vehicle)}</p>
            <p className="text-sm text-muted">
              {vehicle.registration} · {kindLabel(vehicle.type)} · {vehicle.fuel.toLowerCase()}
            </p>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => edit(vehicle)} className="rounded-lg border border-line px-3 py-2 text-sm font-medium text-navy">
                Edit
              </button>
              {confirmId === vehicle.id ? (
                <button
                  type="button"
                  className="rounded-lg bg-bad px-3 py-2 text-sm font-medium text-paper"
                  onClick={() => {
                    deleteVehicle({ data: vehicle.id })
                      .then((next) => {
                        if (!next.ok) onError("Only a rider can remove a vehicle.");
                        else onSaved(next);
                        setConfirmId(null);
                      })
                      .catch((err: unknown) => {
                        onError(err instanceof Error ? err.message : "Could not remove the vehicle.");
                      });
                  }}
                >
                  Confirm remove
                </button>
              ) : (
                <button type="button" onClick={() => setConfirmId(vehicle.id)} className="rounded-lg px-3 py-2 text-sm font-medium text-bad">
                  Remove
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
      <form onSubmit={onSubmit} className="space-y-3 rounded-xl border border-line bg-card p-4">
        <h2 className="text-lg font-semibold text-navy">{editing ? "Edit vehicle" : "Add a vehicle"}</h2>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ["TWO_WHEELER", "2 wheeler"],
              ["FOUR_WHEELER", "4 wheeler"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={type === value}
              onClick={() => setType(value)}
              className={type === value ? "rounded-lg bg-navy px-3 py-3 text-sm font-medium text-paper" : "rounded-lg border border-line px-3 py-3 text-sm font-medium text-navy"}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ["PETROL", "Petrol"],
              ["ELECTRIC", "Electric"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={fuel === value}
              onClick={() => setFuel(value)}
              className={fuel === value ? "rounded-lg bg-navy px-3 py-3 text-sm font-medium text-paper" : "rounded-lg border border-line px-3 py-3 text-sm font-medium text-navy"}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="block text-sm font-medium text-navy">
          Name
          <input className={fieldClass} value={name} onChange={(event) => setName(event.target.value)} placeholder="Honda Activa" required />
        </label>
        <label className="block text-sm font-medium text-navy">
          Registration
          <input className={fieldClass} value={registration} onChange={(event) => setRegistration(event.target.value)} placeholder="MH12AB1234" required />
        </label>
        <div className="flex gap-2">
          <button type="submit" disabled={pending} className="w-full rounded-full bg-[#3d8bff] px-4 py-3.5 text-base font-semibold text-white disabled:opacity-60 sm:w-auto">
            {pending ? "Saving…" : editing ? "Save changes" : "Save vehicle"}
          </button>
          {editing ? (
            <button type="button" onClick={reset} className="rounded-lg px-4 py-3 text-sm font-medium text-navy">
              Cancel
            </button>
          ) : null}
        </div>
      </form>
    </div>
  );
}

function RequestList() {
  const [jobs, setJobs] = useState<CustomerJob[] | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState("");

  useEffect(() => {
    let cancelled = false;
    getCustomerDispatch()
      .then((data) => {
        if (!cancelled) setJobs(data ?? []);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load requests.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) return <p className="text-sm text-bad">{error}</p>;
  if (!jobs) return <div className="h-24 animate-pulse rounded-xl bg-line" />;
  if (jobs.length === 0) return <p className="text-sm text-muted">No requests yet.</p>;

  return (
    <ul className="space-y-3">
      {jobs.map((job) => (
        <li key={job.reference} className="rounded-xl border border-line bg-card p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-semibold text-navy">{job.reference}</h2>
            <p className="text-sm font-medium text-warn">{job.status}</p>
          </div>
          <JobRail status={job.status} />
          <p className="mt-1 text-sm text-ink">{job.service}</p>
          <p className="mt-2 text-sm">{job.problem}</p>
          {job.estimate ? (
            <p className="mt-2 text-sm text-ink">
              Average bill {rupees(job.estimate.total)}.{" "}
              {job.estimate.km == null
                ? `Repair ${rupees(job.estimate.repair)}. No mechanic is close enough to add travel.`
                : `Repair ${rupees(job.estimate.repair)} plus ${rupees(job.estimate.travel)} for ${job.estimate.km} km.`}
            </p>
          ) : null}
          <p className="mt-1 text-sm text-muted">
            {job.address} · {job.when}
          </p>
          {job.assignee ? (
            <p className="mt-3 text-sm text-ink">
              {job.assignee.name}, {job.assignee.workshop}. Mobile {job.assignee.mobile}.
            </p>
          ) : null}
          {job.status === "PENDING" ? (
            <div className="mt-3">
              <p className="text-sm font-medium text-navy">Nearby and approved</p>
              {job.nearby.length === 0 ? (
                <p className="mt-1 text-sm text-muted">No approved mechanic is online inside their coverage.</p>
              ) : (
                <ul className="mt-2 space-y-1">
                  {job.nearby.map((person) => (
                    <li key={person.name} className="text-sm text-ink">
                      {person.name}, {person.workshop} · {person.distanceKm} km · ₹{person.visitCharge} visit
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-2 text-sm text-muted">The first mechanic who accepts gets the job.</p>
            </div>
          ) : null}
          {job.expired ? <p className="mt-3 text-sm text-bad">This request expired before anyone accepted.</p> : null}
          {job.canCancel ? (
            <button
              type="button"
              disabled={pending === job.reference}
              className="mt-3 rounded-lg border border-line px-3 py-2 text-sm font-medium text-navy"
              onClick={() => {
                setPending(job.reference);
                cancelRequest({ data: job.reference })
                  .then((next) => setJobs(next ?? []))
                  .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not cancel."))
                  .finally(() => setPending(""));
              }}
            >
              {pending === job.reference ? "Cancelling…" : "Cancel request"}
            </button>
          ) : null}
          <FollowUpPanel reference={job.reference} status={job.status} />
        </li>
      ))}
    </ul>
  );
}

function ProfileForm({
  board,
  onSaved,
  onError,
}: {
  board: CustomerBoard;
  onSaved: (board: CustomerBoard) => void;
  onError: (message: string) => void;
}) {
  const [fullName, setFullName] = useState(board.profile.fullName);
  const [mobile, setMobile] = useState(board.profile.mobile);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    try {
      const next = await updateCustomerProfile({ data: { fullName, mobile } });
      if (!next.ok) onError("Only a rider can edit this profile.");
      else onSaved(next);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : "Could not save the profile.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="max-w-md space-y-3">
      <label className="block text-sm font-medium text-navy">
        Full name
        <input className={fieldClass} value={fullName} onChange={(event) => setFullName(event.target.value)} required />
      </label>
      <label className="block text-sm font-medium text-navy">
        Mobile
        <input className={fieldClass} value={mobile} onChange={(event) => setMobile(event.target.value)} required />
      </label>
      <label className="block text-sm font-medium text-navy">
        Email
        <input className={fieldClass} value={board.profile.email} disabled />
      </label>
      <button type="submit" disabled={pending} className="w-full rounded-full bg-[#3d8bff] px-4 py-3.5 text-base font-semibold text-white disabled:opacity-60">
        {pending ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}
