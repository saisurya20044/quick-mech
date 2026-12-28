const STEPS = [
  ["PENDING", "Waiting"],
  ["ACCEPTED", "Accepted"],
  ["ON_THE_WAY", "En route"],
  ["ARRIVED", "Arrived"],
  ["IN_PROGRESS", "Repair"],
  ["COMPLETED", "Done"],
] as const;

export function JobRail({ status }: { status: string }) {
  if (status === "CANCELLED" || status === "REJECTED" || status === "EXPIRED") {
    return <p className="text-sm font-medium text-bad">{status.replaceAll("_", " ")}</p>;
  }
  const current = STEPS.findIndex(([step]) => step === status);
  return (
    <ol className="mt-3 flex gap-1 overflow-x-auto" aria-label="Booking progress">
      {STEPS.map(([step, label], index) => {
        const reached = current >= index;
        return (
          <li
            key={step}
            className={
              reached
                ? "shrink-0 rounded-md bg-navy px-2 py-1 text-xs font-medium text-paper"
                : "shrink-0 rounded-md bg-paper px-2 py-1 text-xs font-medium text-muted"
            }
            aria-current={step === status ? "step" : undefined}
          >
            {label}
          </li>
        );
      })}
    </ol>
  );
}
