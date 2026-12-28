import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";

export const fieldClass =
  "mt-1 w-full rounded-xl border border-line bg-white px-3 py-3 text-base text-ink";

export function AuthFrame({
  title,
  lede,
  children,
}: {
  title: string;
  lede: string;
  children: ReactNode;
}) {
  return (
    <main className="min-h-screen bg-[#f6f7fb] px-4 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-ink">
      <div className="mx-auto w-full max-w-md">
        <Link to="/" className="flex items-center gap-3">
          <img src="/icon.png" alt="" width={40} height={40} className="size-10 rounded-xl" />
          <span className="text-2xl font-extrabold tracking-tight">
            <span className="italic text-[#3d8bff]">Quick</span> <span className="text-black">Mech</span>
          </span>
        </Link>
        <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-black sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-muted">{lede}</p>
        <div className="mt-6 space-y-4">{children}</div>
      </div>
    </main>
  );
}
