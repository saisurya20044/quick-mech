import { useEffect, useState, type FormEvent } from "react";
import { fieldClass } from "@/components/auth-frame";
import { JobMap } from "@/components/job-map";
import { findPlace, placeFromHere } from "@/lib/places";
import {
  confirmPayment,
  fileComplaint,
  getFollowUp,
  leaveReview,
  sendPosition,
  setBill,
  startPayment,
  type FollowUp,
} from "@/lib/settle";

const LIVE = new Set(["ACCEPTED", "ON_THE_WAY", "ARRIVED", "IN_PROGRESS"]);

export function FollowUpPanel({ reference, status }: { reference: string; status: string }) {
  const [follow, setFollow] = useState<FollowUp | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const next = await getFollowUp({ data: reference });
        if (!cancelled) setFollow(next);
      } catch (err: unknown) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load this job.");
      }
    }
    load();
    if (!LIVE.has(status)) return () => {
      cancelled = true;
    };
    const timer = setInterval(load, 5000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [reference, status]);

  function apply(next: FollowUp | null) {
    if (next) setFollow(next);
  }

  async function run(action: () => Promise<FollowUp | null>) {
    setPending(true);
    setError("");
    try {
      apply(await action());
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not update this job.");
    } finally {
      setPending(false);
    }
  }

  if (!follow) return error ? <p className="mt-3 text-sm text-bad">{error}</p> : null;

  return (
    <div className="mt-3 space-y-3 border-t border-line pt-3">
      <JobMap
        job={follow.place}
        mechanic={follow.pin ? { lat: follow.pin.lat, lng: follow.pin.lng } : null}
        place={follow.place.line}
        helper={follow.helper}
      />
      {follow.track ? (
        <p className="text-sm text-ink">
          {follow.track.distanceKm} km from the bike · {follow.track.when}. This refreshes every few seconds.
        </p>
      ) : null}
      {follow.role === "mechanic" && LIVE.has(follow.status) ? (
        <PositionForm reference={reference} pending={pending} onSend={(lat, lng) => run(() => sendPosition({ data: { reference, lat, lng } }))} />
      ) : null}
      {follow.status === "COMPLETED" ? (
        <BillBlock follow={follow} pending={pending} onRun={run} />
      ) : null}
      {error ? <p className="text-sm text-bad">{error}</p> : null}
    </div>
  );
}

function PositionForm({
  reference,
  pending,
  onSend,
}: {
  reference: string;
  pending: boolean;
  onSend: (lat: number, lng: number) => void;
}) {
  const [street, setStreet] = useState("");
  const [landmark, setLandmark] = useState("");
  const [note, setNote] = useState("");

  async function sendHere() {
    setNote("");
    if (!navigator.geolocation) {
      setNote("This browser has no location service.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        placeFromHere({ data: { lat: pos.coords.latitude, lng: pos.coords.longitude } })
          .then((place) => {
            setStreet(place.street);
            setLandmark(place.landmark);
            setNote(`${place.line}. Position sent.`);
            onSend(place.lat, place.lng);
          })
          .catch((err: unknown) => setNote(err instanceof Error ? err.message : "Could not read that place."));
      },
      () => setNote("Location was blocked."),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  return (
    <form
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        findPlace({ data: { street, landmark } })
          .then((place) => {
            setNote(`${place.line}. Position sent.`);
            onSend(place.lat, place.lng);
          })
          .catch((err: unknown) => setNote(err instanceof Error ? err.message : "Could not look up that place."));
      }}
    >
      <p className="text-sm font-medium text-navy">Send a new position for {reference}</p>
      <label className="block text-sm font-medium text-navy">
        Street
        <input className={fieldClass} value={street} onChange={(event) => setStreet(event.target.value)} required />
      </label>
      <label className="block text-sm font-medium text-navy">
        Landmark
        <input className={fieldClass} value={landmark} onChange={(event) => setLandmark(event.target.value)} required />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pending} className="rounded-lg bg-navy px-3 py-2 text-sm font-medium text-paper">
          Send this place
        </button>
        <button type="button" className="rounded-lg border border-line px-3 py-2 text-sm font-medium text-navy" onClick={() => void sendHere()}>
          Use where I am
        </button>
      </div>
      {note ? <p className="text-sm text-muted">{note}</p> : null}
    </form>
  );
}

function BillBlock({
  follow,
  pending,
  onRun,
}: {
  follow: FollowUp;
  pending: boolean;
  onRun: (action: () => Promise<FollowUp | null>) => void;
}) {
  const [amount, setAmount] = useState(follow.bill == null ? "" : String(follow.bill));
  const [upi, setUpi] = useState("");
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState("");

  return (
    <div className="space-y-3">
      <p className="text-sm text-ink">{follow.bill == null ? "No bill yet." : `Bill ₹${follow.bill}.`}</p>
      {follow.role === "mechanic" && follow.payment !== "SUCCESS" ? (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            onRun(() => setBill({ data: { reference: follow.reference, amount: Number(amount) } }));
          }}
        >
          <label className="text-sm font-medium text-navy">
            Bill, ₹
            <input className={fieldClass} inputMode="numeric" value={amount} onChange={(event) => setAmount(event.target.value)} required />
          </label>
          <button type="submit" disabled={pending} className="rounded-lg bg-navy px-3 py-2 text-sm font-medium text-paper">
            Save bill
          </button>
        </form>
      ) : null}
      {follow.role === "customer" && follow.payment === "NONE" && follow.bill != null ? (
        <div className="space-y-2">
          <button
            type="button"
            disabled={pending}
            className="rounded-lg bg-blue px-3 py-2 text-sm font-medium text-paper"
            onClick={() => onRun(() => startPayment({ data: { reference: follow.reference, method: "CASH", upiRef: "" } }))}
          >
            Pay cash
          </button>
          <form
            className="flex flex-wrap items-end gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              onRun(() => startPayment({ data: { reference: follow.reference, method: "UPI", upiRef: upi } }));
            }}
          >
            <label className="text-sm font-medium text-navy">
              UPI reference
              <input className={fieldClass} value={upi} onChange={(event) => setUpi(event.target.value)} required />
            </label>
            <button type="submit" disabled={pending} className="rounded-lg border border-line px-3 py-2 text-sm font-medium text-navy">
              I’ve paid by UPI
            </button>
          </form>
        </div>
      ) : null}
      {follow.payment === "PENDING" ? (
        <p className="text-sm text-warn">
          {follow.paymentMethod === "UPI" ? "UPI" : "Cash"} is waiting for the mechanic to confirm they received it.
        </p>
      ) : null}
      {follow.role === "mechanic" && follow.payment === "PENDING" ? (
        <button
          type="button"
          disabled={pending}
          className="rounded-lg bg-ok px-3 py-2 text-sm font-medium text-paper"
          onClick={() => onRun(() => confirmPayment({ data: follow.reference }))}
        >
          Confirm payment received
        </button>
      ) : null}
      {follow.payment === "SUCCESS" ? (
        <p className="text-sm text-ok">
          Paid{follow.paymentAmount != null ? ` ₹${follow.paymentAmount}` : ""} by {follow.paymentMethod === "UPI" ? "UPI" : "cash"}.
        </p>
      ) : null}
      {follow.review ? (
        <p className="text-sm text-ink">
          Rated {follow.review.stars} of 5.{follow.review.comment ? ` ${follow.review.comment}` : ""}
        </p>
      ) : null}
      {follow.role === "customer" && follow.payment === "SUCCESS" && !follow.review ? (
        <form
          className="space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            onRun(() => leaveReview({ data: { reference: follow.reference, stars, comment } }));
          }}
        >
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={stars === value}
                onClick={() => setStars(value)}
                className={stars === value ? "rounded-lg bg-navy px-3 py-2 text-sm font-medium text-paper" : "rounded-lg border border-line px-3 py-2 text-sm font-medium text-navy"}
              >
                {value}
              </button>
            ))}
          </div>
          <label className="block text-sm font-medium text-navy">
            Comment, optional
            <input className={fieldClass} value={comment} onChange={(event) => setComment(event.target.value)} />
          </label>
          <button type="submit" disabled={pending} className="rounded-lg bg-blue px-3 py-2 text-sm font-medium text-paper">
            Save review
          </button>
        </form>
      ) : null}
      {follow.role === "customer" && follow.status === "COMPLETED" ? <ComplaintBox follow={follow} pending={pending} onRun={onRun} /> : null}
    </div>
  );
}

function ComplaintBox({
  follow,
  pending,
  onRun,
}: {
  follow: FollowUp;
  pending: boolean;
  onRun: (action: () => Promise<FollowUp | null>) => void;
}) {
  const [body, setBody] = useState("");
  if (follow.complaint) {
    return (
      <p className="text-sm text-ink">
        Complaint {follow.complaint.status.toLowerCase()}: {follow.complaint.body}
      </p>
    );
  }
  return (
    <form
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        onRun(() => fileComplaint({ data: { reference: follow.reference, body } }));
      }}
    >
      <label className="block text-sm font-medium text-navy">
        Complaint, if the job was not right
        <textarea className={fieldClass} rows={2} value={body} onChange={(event) => setBody(event.target.value)} required />
      </label>
      <button type="submit" disabled={pending} className="rounded-lg border border-line px-3 py-2 text-sm font-medium text-navy">
        Send complaint
      </button>
    </form>
  );
}
