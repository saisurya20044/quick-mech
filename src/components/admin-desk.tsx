import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { decideVerification, getAdminBoard, resolveComplaint, setAccountStatus, setCategoryActive, type AdminBoard } from "@/lib/admin";
import { UserButton } from "@/lib/auth/gates";
import { Inbox } from "@/components/inbox";

export function AdminDesk() {
  const [board, setBoard] = useState<AdminBoard | { ok: false } | null>(null);
  const [error, setError] = useState("");
  const [pendingId, setPendingId] = useState("");

  useEffect(() => {
    let cancelled = false;
    getAdminBoard()
      .then((next) => {
        if (!cancelled) setBoard(next);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not open the admin desk.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function decide(mechanicId: string, decision: "APPROVED" | "REJECTED") {
    setPendingId(mechanicId);
    setError("");
    try {
      setBoard(await decideVerification({ data: { mechanicId, decision } }));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not update that profile.");
    } finally {
      setPendingId("");
    }
  }

  async function act(id: string, action: () => Promise<AdminBoard | { ok: false }>) {
    setPendingId(id);
    setError("");
    try {
      setBoard(await action());
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not update that record.");
    } finally {
      setPendingId("");
    }
  }

  return (
    <div className="min-h-screen bg-[#f6f7fb] text-ink">
      <header className="sticky top-0 z-20 border-b border-line bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
            <img src="/icon.png" alt="" width={28} height={28} className="size-7 rounded-lg" />
            <span>
              <span className="italic text-[#3d8bff]">Quick</span> <span className="text-black">Mech</span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            {board?.ok ? <Inbox /> : null}
            <Link to="/account" className="text-sm font-medium text-navy">
              Account
            </Link>
            <UserButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6">
        <h1 className="text-3xl font-extrabold tracking-tight text-black">Administrator</h1>
        {error ? <p className="text-sm text-bad">{error}</p> : null}
        {!board && !error ? <div className="h-24 animate-pulse rounded-xl bg-line" /> : null}
        {board && !board.ok ? (
          <p className="text-sm text-muted">This desk is only for an administrator. Rider and mechanic accounts stay on their own desks.</p>
        ) : null}
        {board?.ok ? <BoardView board={board} pendingId={pendingId} onDecide={decide} onAct={act} /> : null}
      </main>
    </div>
  );
}

function BoardView({
  board,
  pendingId,
  onDecide,
  onAct,
}: {
  board: AdminBoard;
  pendingId: string;
  onDecide: (id: string, decision: "APPROVED" | "REJECTED") => void;
  onAct: (id: string, action: () => Promise<AdminBoard | { ok: false }>) => void;
}) {
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Riders" value={String(board.counts.customers)} />
        <Stat label="Mechanics" value={String(board.counts.mechanics)} />
        <Stat label="Open jobs" value={String(board.counts.openJobs)} />
        <Stat label="Paid" value={`₹${board.counts.paidRupees}`} />
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-navy">Waiting for a decision</h2>
        {board.pending.length === 0 ? <p className="text-sm text-muted">No workshop is waiting.</p> : null}
        <ul className="space-y-3">
          {board.pending.map((mechanic) => (
            <li key={mechanic.id} className="rounded-xl border border-line bg-card p-4">
              <p className="font-medium text-navy">{mechanic.name}</p>
              <p className="text-sm text-ink">
                {mechanic.workshop} · {mechanic.licence}
              </p>
              <p className="text-sm text-muted">{mechanic.mobile}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={pendingId === mechanic.id}
                  className="rounded-lg bg-ok px-3 py-2 text-sm font-medium text-paper"
                  onClick={() => onDecide(mechanic.id, "APPROVED")}
                >
                  Approve
                </button>
                <button
                  type="button"
                  disabled={pendingId === mechanic.id}
                  className="rounded-lg border border-line px-3 py-2 text-sm font-medium text-navy"
                  onClick={() => onDecide(mechanic.id, "REJECTED")}
                >
                  Reject
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-navy">Recent jobs</h2>
        <ul className="mt-3 space-y-2">
          {board.jobs.length === 0 ? <li className="text-sm text-muted">No jobs yet.</li> : null}
          {board.jobs.map((job) => (
            <li key={job.reference} className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg border border-line bg-card px-3 py-2 text-sm">
              <span className="font-medium text-navy">{job.reference}</span>
              <span>{job.service}</span>
              <span className="text-muted">{job.status}</span>
              <span className="text-muted">{job.when}</span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-navy">Recent payments</h2>
        <ul className="mt-3 space-y-2">
          {board.payments.length === 0 ? <li className="text-sm text-muted">No payments yet.</li> : null}
          {board.payments.map((payment) => (
            <li key={`${payment.reference}-${payment.method}`} className="flex flex-wrap justify-between gap-2 rounded-lg border border-line bg-card px-3 py-2 text-sm">
              <span className="font-medium text-navy">{payment.reference}</span>
              <span>{payment.method}</span>
              <span>₹{payment.amount}</span>
              <span className="text-muted">{payment.status}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-navy">Accounts</h2>
        <ul className="space-y-2">
          {board.people.map((person) => (
            <li key={person.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-card px-3 py-2 text-sm">
              <span>
                <span className="font-medium text-navy">{person.name}</span>
                <span className="text-muted"> · {person.role} · {person.status}</span>
              </span>
              <button
                type="button"
                disabled={pendingId === person.id}
                className="rounded-lg border border-line px-3 py-2 text-sm font-medium text-navy"
                onClick={() =>
                  onAct(person.id, () =>
                    setAccountStatus({
                      data: { userId: person.id, status: person.status === "SUSPENDED" ? "ACTIVE" : "SUSPENDED" },
                    }),
                  )
                }
              >
                {person.status === "SUSPENDED" ? "Restore" : "Suspend"}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-navy">Complaints</h2>
        {board.complaints.length === 0 ? <p className="text-sm text-muted">No complaints.</p> : null}
        <ul className="space-y-2">
          {board.complaints.map((complaint) => (
            <li key={complaint.id} className="rounded-lg border border-line bg-card px-3 py-2 text-sm">
              <p className="font-medium text-navy">
                {complaint.reference} · {complaint.status}
              </p>
              <p className="text-ink">{complaint.body}</p>
              {complaint.status === "OPEN" ? (
                <button
                  type="button"
                  disabled={pendingId === complaint.id}
                  className="mt-2 rounded-lg border border-line px-3 py-2 text-sm font-medium text-navy"
                  onClick={() => onAct(complaint.id, () => resolveComplaint({ data: complaint.id }))}
                >
                  Mark resolved
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-navy">Repair categories</h2>
        <ul className="flex flex-wrap gap-2">
          {board.categories.map((category) => (
            <li key={category.id}>
              <button
                type="button"
                disabled={pendingId === category.id}
                className={
                  category.active
                    ? "rounded-lg bg-navy px-3 py-2 text-sm font-medium text-paper"
                    : "rounded-lg border border-line px-3 py-2 text-sm font-medium text-muted"
                }
                onClick={() => onAct(category.id, () => setCategoryActive({ data: { id: category.id, active: !category.active } }))}
              >
                {category.name}
              </button>
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted">A dim category is hidden from new requests.</p>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-navy">Audit</h2>
        <ul className="mt-3 space-y-1">
          {board.audit.length === 0 ? <li className="text-sm text-muted">No administrator actions yet.</li> : null}
          {board.audit.map((row, index) => (
            <li key={`${row.when}-${row.action}-${index}`} className="text-sm text-ink">
              {row.when} · {row.action} · {row.entity}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line bg-card p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className="font-display text-3xl font-semibold text-navy">{value}</p>
    </div>
  );
}
