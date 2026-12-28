-- A mechanic can pass on an open request without closing it for everyone else.
create table if not exists booking_declines (
  booking_id text not null references bookings (id),
  mechanic_id text not null references mechanics (id),
  created_at timestamptz not null default now(),
  primary key (booking_id, mechanic_id)
);
