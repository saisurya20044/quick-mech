import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { saveProfile } from "@/lib/account";
import { AuthFrame, fieldClass } from "@/components/auth-frame";
import { postAuth, readAuthError } from "@/lib/password-session";

export const Route = createFileRoute("/register")({ component: RegisterPage });

function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [role, setRole] = useState<"CUSTOMER" | "MECHANIC">("CUSTOMER");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    if (password.length < 8) {
      setError("Use at least 8 characters.");
      return;
    }
    setPending(true);
    try {
      const response = await postAuth("/api/auth/sign-up/email", {
        name: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
      });
      if (!response.ok) {
        setError(await readAuthError(response, "Could not create the account."));
        setPending(false);
        return;
      }
      await saveProfile({ data: { fullName, mobile, role } });
      window.location.assign("/account");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not finish the profile.");
      setPending(false);
    }
  }

  return (
    <AuthFrame title="Get help on the road" lede="Customers request a mechanic. Mechanics join after the workshop is approved.">
      <form onSubmit={onSubmit} className="space-y-3">
        <label className="block text-sm font-medium text-navy">
          Full name
          <input className={fieldClass} autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
        </label>
        <label className="block text-sm font-medium text-navy">
          Email
          <input className={fieldClass} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="block text-sm font-medium text-navy">
          Mobile
          <input className={fieldClass} autoComplete="tel" inputMode="tel" value={mobile} onChange={(e) => setMobile(e.target.value)} required />
        </label>
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-navy">I am a</legend>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["CUSTOMER", "I need help"],
                ["MECHANIC", "I repair"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={role === value}
                className={
                  role === value
                    ? "rounded-lg bg-navy px-3 py-3 text-sm font-medium text-paper"
                    : "rounded-lg border border-line bg-card px-3 py-3 text-sm font-medium text-navy"
                }
                onClick={() => setRole(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="block text-sm font-medium text-navy">
          Password
          <span className="mt-1 flex gap-2">
            <input
              className={fieldClass}
              type={show ? "text" : "password"}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
            />
            <button
              type="button"
              className="shrink-0 rounded-lg border border-line bg-card px-3 text-sm font-medium text-navy"
              aria-pressed={show}
              onClick={() => setShow((value) => !value)}
            >
              {show ? "Hide" : "Show"}
            </button>
          </span>
        </label>
        <label className="block text-sm font-medium text-navy">
          Confirm password
          <input
            className={fieldClass}
            type={show ? "text" : "password"}
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            minLength={8}
            required
          />
        </label>
        {error ? <p className="rounded-lg bg-bad-soft px-3 py-2 text-sm text-bad">{error}</p> : null}
        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-full bg-[#3d8bff] px-4 py-3.5 text-base font-semibold text-white disabled:opacity-60"
        >
          {pending ? "Creating account…" : "Create account"}
        </button>
      </form>
      <p className="text-center text-sm text-muted">
        Already registered?{" "}
        <Link to="/login" className="font-medium text-blue">
          Sign in
        </Link>
      </p>
    </AuthFrame>
  );
}
