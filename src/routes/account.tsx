import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { claimFirstAdmin, getAccount, saveProfile, type AccountDesk } from "@/lib/account";
import { UserButton } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { AuthFrame, fieldClass } from "@/components/auth-frame";

export const Route = createFileRoute("/account")({ component: AccountPage });

function AccountPage() {
  const { user, isPending } = useCurrentUserState();
  const [desk, setDesk] = useState<AccountDesk | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    if (isPending || !user) return;
    let cancelled = false;
    getAccount()
      .then((data) => {
        if (cancelled) return;
        setDesk(data);
        setStatus("ready");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Could not load the account.");
        setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [isPending, user]);

  if (isPending || (user && status === "loading")) {
    return (
      <AuthFrame title="Account" lede="Checking your session.">
        <div className="h-40 animate-pulse rounded-xl bg-line" />
      </AuthFrame>
    );
  }

  if (!user) {
    return (
      <AuthFrame title="Account" lede="Sign in to see your role.">
        <Link to="/login" className="block rounded-full bg-[#3d8bff] px-4 py-3 text-center text-sm font-semibold text-white">
          Sign in
        </Link>
      </AuthFrame>
    );
  }

  const roleName =
    desk?.profile?.role === "MECHANIC" ? "Mechanic" : desk?.profile?.role === "ADMIN" ? "Administrator" : "Rider";
  const lede = desk?.profile
    ? `This sign-in is a ${roleName.toLowerCase()} account.`
    : "Your role decides which desk you can open.";

  return (
    <AuthFrame title="Account" lede={lede}>
      <div className="flex items-center justify-between gap-3">
        <UserButton />
      </div>
      {error ? <p className="rounded-lg bg-bad-soft px-3 py-2 text-sm text-bad">{error}</p> : null}
      {status === "ready" && desk && !desk.profile ? (
        <FinishProfile
          onSaved={(next) => {
            setDesk(next);
            setError("");
          }}
        />
      ) : null}
      {desk?.profile ? (
        <section className="space-y-3 rounded-3xl border border-line bg-white p-4">
          <h2 className="text-lg font-semibold text-navy">{desk.profile.fullName || "Profile"}</h2>
          <dl className="space-y-2 text-sm">
            <Row label="Role" value={roleName} />
            <Row label="Email" value={desk.profile.email} />
            <Row label="Mobile" value={desk.profile.mobile} />
            <Row label="Status" value={desk.profile.status === "ACTIVE" ? "Active" : "Suspended"} />
            {desk.profile.verificationStatus ? (
              <Row label="Verification" value={desk.profile.verificationStatus} />
            ) : null}
          </dl>
        </section>
      ) : null}
      {desk?.customer === "allowed" ? (
        <Link to="/customer" className="block rounded-full bg-black px-4 py-3 text-center text-sm font-semibold text-white">
          Open rider desk
        </Link>
      ) : null}
      {desk?.mechanic === "allowed" ? (
        <Link to="/mechanic" className="block rounded-full bg-black px-4 py-3 text-center text-sm font-semibold text-white">
          Open workshop
        </Link>
      ) : null}
      {desk?.admin === "allowed" ? (
        <Link to="/admin" className="block rounded-full bg-black px-4 py-3 text-center text-sm font-semibold text-white">
          Open admin desk
        </Link>
      ) : null}
      {desk?.profile?.role === "CUSTOMER" ? (
        <p className="text-sm text-muted">A workshop or an administrator uses a different sign-in. This one stays on the rider desk.</p>
      ) : null}
      {desk?.profile?.role === "MECHANIC" ? (
        <p className="text-sm text-muted">Rider requests and the administrator desk use different sign-ins.</p>
      ) : null}
      {desk?.adminOpen && desk.profile ? (
        <button
          type="button"
          className="w-full rounded-lg border border-line bg-card px-4 py-3 text-sm font-medium text-navy"
          onClick={() => {
            claimFirstAdmin()
              .then((next) => setDesk(next))
              .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not assign the administrator."));
          }}
        >
          Become the administrator
        </button>
      ) : null}
      {desk?.adminOpen && desk.profile ? (
        <p className="text-sm text-muted">
          This installation has no administrator. Taking the role replaces your rider or mechanic role, and it can happen only once.
        </p>
      ) : null}
    </AuthFrame>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="break-all text-right font-medium text-navy">{value}</dd>
    </div>
  );
}

function FinishProfile({ onSaved }: { onSaved: (desk: AccountDesk) => void }) {
  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [role, setRole] = useState<"CUSTOMER" | "MECHANIC">("CUSTOMER");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      onSaved(await saveProfile({ data: { fullName, mobile, role } }));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not save the profile.");
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <p className="text-sm text-muted">This sign-in has no Quick Mech role yet. Add a mobile number and choose one.</p>
      <label className="block text-sm font-medium text-navy">
        Full name
        <input className={fieldClass} value={fullName} onChange={(e) => setFullName(e.target.value)} required />
      </label>
      <label className="block text-sm font-medium text-navy">
        Mobile
        <input className={fieldClass} value={mobile} onChange={(e) => setMobile(e.target.value)} required />
      </label>
      <div className="grid grid-cols-2 gap-2">
        {(
          [
            ["CUSTOMER", "Rider"],
            ["MECHANIC", "Mechanic"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            className={
              role === value
                ? "rounded-full bg-black px-3 py-3 text-sm font-semibold text-white"
                : "rounded-full border border-line bg-white px-3 py-3 text-sm font-semibold text-black"
            }
            onClick={() => setRole(value)}
          >
            {label}
          </button>
        ))}
      </div>
      {error ? <p className="rounded-lg bg-bad-soft px-3 py-2 text-sm text-bad">{error}</p> : null}
      <button type="submit" disabled={pending} className="w-full rounded-full bg-[#3d8bff] px-4 py-3.5 text-base font-semibold text-white disabled:opacity-60">
        {pending ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}
