import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { GROK_PROVIDERS, signIn } from "@/lib/auth/client";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { AuthFrame, fieldClass } from "@/components/auth-frame";
import { postAuth, readAuthError } from "@/lib/password-session";

export const Route = createFileRoute("/login")({ component: LoginPage });

function LoginPage() {
  const { user, isPending } = useCurrentUserState();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      const response = await postAuth("/api/login", { identifier, password });
      if (!response.ok) {
        setError(await readAuthError(response, "Wrong email, mobile, or password."));
        setPending(false);
        return;
      }
      window.location.assign("/account");
    } catch {
      setError("Could not reach sign-in. Try again.");
      setPending(false);
    }
  }

  return (
    <AuthFrame title="Sign in" lede="Use the email or mobile number on your account.">
      {isPending ? (
        <div className="h-40 animate-pulse rounded-xl bg-line" />
      ) : user ? (
        <Link to="/account" className="block rounded-lg bg-navy px-4 py-3 text-center text-sm font-medium text-paper">
          Go to your account
        </Link>
      ) : (
        <>
          <form onSubmit={onSubmit} className="space-y-3">
            <label className="block text-sm font-medium text-navy">
              Email or mobile
              <input
                className={fieldClass}
                autoComplete="username"
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                required
              />
            </label>
            <label className="block text-sm font-medium text-navy">
              Password
              <span className="mt-1 flex gap-2">
                <input
                  className={fieldClass}
                  type={show ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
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
            {error ? <p className="rounded-lg bg-bad-soft px-3 py-2 text-sm text-bad">{error}</p> : null}
            <button
              type="submit"
              disabled={pending}
              className="w-full rounded-full bg-[#3d8bff] px-4 py-3.5 text-base font-semibold text-white disabled:opacity-60"
            >
              {pending ? "Signing in…" : "Sign in"}
            </button>
          </form>
          <p className="text-center text-sm text-muted">or</p>
          <div className="space-y-2">
            {GROK_PROVIDERS.map((provider) => (
              <button
                key={provider.providerId}
                type="button"
                disabled={pending}
                className="w-full rounded-lg border border-line bg-card px-4 py-3 text-sm font-medium text-navy disabled:opacity-60"
                onClick={() => {
                  setError("");
                  setPending(true);
                  void signIn(provider.providerId, { callbackURL: "/account" }).catch((err: unknown) => {
                    setError(err instanceof Error ? err.message : "Sign-in failed.");
                    setPending(false);
                  });
                }}
              >
                {pending ? "Opening Google…" : `Continue with ${provider.label}`}
              </button>
            ))}
          </div>
          <p className="text-center text-sm text-muted">
            New here?{" "}
            <Link to="/register" className="font-medium text-blue">
              Create an account
            </Link>
          </p>
        </>
      )}
    </AuthFrame>
  );
}
