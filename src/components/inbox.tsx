import { useEffect, useState } from "react";
import { getInbox, markInboxRead, type InboxNote } from "@/lib/settle";

export function Inbox() {
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState<InboxNote[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const next = await getInbox();
        if (!cancelled) setNotes(next);
      } catch {
        if (!cancelled) setNotes([]);
      }
    }
    load();
    const timer = setInterval(load, 8000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  const unread = notes.filter((note) => note.unread).length;

  return (
    <div className="relative">
      <button
        type="button"
        className="shrink-0 whitespace-nowrap rounded-lg px-2 py-2 text-sm font-medium text-navy"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        Updates{unread > 0 ? ` (${unread})` : ""}
      </button>
      {open ? (
        <div className="absolute right-0 z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-line bg-paper p-3 shadow-sm">
          {notes.length === 0 ? <p className="text-sm text-muted">No updates yet.</p> : null}
          <ul className="max-h-64 space-y-2 overflow-y-auto">
            {notes.map((note) => (
              <li key={note.id} className="text-sm">
                <p className={note.unread ? "font-medium text-navy" : "text-ink"}>{note.body}</p>
                <p className="text-muted">{note.when}</p>
              </li>
            ))}
          </ul>
          {unread > 0 ? (
            <button
              type="button"
              className="mt-3 text-sm font-medium text-blue"
              onClick={() => {
                markInboxRead()
                  .then((next) => setNotes(next))
                  .catch(() => undefined);
              }}
            >
              Mark read
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
