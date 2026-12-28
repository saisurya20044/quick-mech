-- RoadResQ phase 2: empty domain tables plus the public repair catalog.
-- No customer, mechanic, or booking rows. Those wait for sign-in.

create table if not exists users (
  id text primary key default gen_random_uuid()::text,
  role text not null check (role in ('CUSTOMER', 'MECHANIC', 'ADMIN')),
  email text not null unique,
  mobile text not null unique,
  password_hash text not null,
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'SUSPENDED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists customers (
  id text primary key default gen_random_uuid()::text,
  user_id text not null unique references users (id),
  full_name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists mechanics (
  id text primary key default gen_random_uuid()::text,
  user_id text not null unique references users (id),
  verification_status text not null default 'NOT_SUBMITTED'
    check (verification_status in ('NOT_SUBMITTED', 'PENDING', 'APPROVED', 'REJECTED')),
  online boolean not null default false,
  coverage_radius_km integer not null default 5 check (coverage_radius_km > 0),
  visit_charge integer not null default 0 check (visit_charge >= 0),
  experience_years integer not null default 0 check (experience_years >= 0),
  workshop_name text,
  rating_avg numeric(3, 2) not null default 0,
  rating_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists vehicles (
  id text primary key default gen_random_uuid()::text,
  customer_id text not null references customers (id),
  type text not null check (type in ('MOTORCYCLE', 'SCOOTER')),
  manufacturer text not null,
  model text not null,
  registration_number text not null unique,
  fuel_type text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists service_categories (
  id text primary key,
  name text not null unique,
  description text not null,
  duration_min integer not null check (duration_min > 0),
  price_min integer not null check (price_min >= 0),
  price_max integer not null check (price_max >= price_min),
  active boolean not null default true,
  sort_order integer not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists mechanic_services (
  mechanic_id text not null references mechanics (id),
  service_id text not null references service_categories (id),
  primary key (mechanic_id, service_id)
);

create table if not exists bookings (
  id text primary key default gen_random_uuid()::text,
  public_ref text not null unique default gen_random_uuid()::text,
  customer_id text not null references customers (id),
  vehicle_id text not null references vehicles (id),
  service_id text not null references service_categories (id),
  mechanic_id text references mechanics (id),
  status text not null default 'PENDING' check (status in (
    'PENDING', 'ACCEPTED', 'REJECTED', 'ON_THE_WAY', 'ARRIVED',
    'IN_PROGRESS', 'COMPLETED', 'CANCELLED'
  )),
  problem_text text not null,
  photo_url text,
  lat double precision not null,
  lng double precision not null,
  address text not null,
  estimate_amount integer,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists bookings_status_idx on bookings (status);
create index if not exists bookings_customer_idx on bookings (customer_id);
create index if not exists bookings_mechanic_idx on bookings (mechanic_id);

create table if not exists mechanic_locations (
  id text primary key default gen_random_uuid()::text,
  mechanic_id text not null references mechanics (id),
  lat double precision not null,
  lng double precision not null,
  recorded_at timestamptz not null default now()
);

create index if not exists mechanic_locations_recent_idx
  on mechanic_locations (mechanic_id, recorded_at desc);

create table if not exists payments (
  id text primary key default gen_random_uuid()::text,
  booking_id text not null references bookings (id),
  method text not null check (method in ('CASH', 'UPI', 'RAZORPAY')),
  amount integer not null check (amount >= 0),
  status text not null check (status in ('CREATED', 'PENDING', 'SUCCESS', 'FAILED', 'REFUNDED')),
  provider_order_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists reviews (
  id text primary key default gen_random_uuid()::text,
  booking_id text not null unique references bookings (id),
  customer_id text not null references customers (id),
  mechanic_id text not null references mechanics (id),
  stars integer not null check (stars between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);

create table if not exists notifications (
  id text primary key default gen_random_uuid()::text,
  user_id text not null references users (id),
  kind text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_idx on notifications (user_id, created_at desc);

create table if not exists complaints (
  id text primary key default gen_random_uuid()::text,
  customer_id text not null references customers (id),
  booking_id text references bookings (id),
  body text not null,
  status text not null default 'OPEN' check (status in ('OPEN', 'RESOLVED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists addresses (
  id text primary key default gen_random_uuid()::text,
  customer_id text not null references customers (id),
  label text not null check (label in ('HOME', 'WORK', 'OTHER')),
  line text not null,
  lat double precision not null,
  lng double precision not null,
  created_at timestamptz not null default now()
);

create table if not exists audit_logs (
  id text primary key default gen_random_uuid()::text,
  actor_id text not null references users (id),
  action text not null,
  entity text not null,
  entity_id text not null,
  created_at timestamptz not null default now()
);

create index if not exists audit_logs_created_idx on audit_logs (created_at desc);

insert into service_categories
  (id, name, description, duration_min, price_min, price_max, sort_order)
values
  ('bike-not-starting', 'Bike not starting', 'The engine will not turn over or fires and dies.', 45, 300, 900, 1),
  ('battery-failure', 'Battery failure', 'A flat or weak battery, including a jump-start.', 30, 200, 700, 2),
  ('tyre-puncture', 'Tyre puncture', 'A puncture repair or a tube change at the roadside.', 25, 150, 400, 3),
  ('chain', 'Chain loose or broken', 'A loose, slipped, or snapped drive chain.', 35, 200, 800, 4),
  ('brakes', 'Brake problems', 'Spongy levers, worn pads, or a brake that will not hold.', 40, 250, 900, 5),
  ('clutch', 'Clutch problems', 'Slipping, dragging, or a cable that will not engage.', 40, 300, 1000, 6),
  ('engine', 'Engine-related problems', 'Noise, overheating, or a fault that needs a closer look.', 50, 400, 1500, 7),
  ('fuel', 'Fuel delivery', 'No fuel reaching the engine, including a blocked line.', 35, 200, 700, 8),
  ('electrical', 'Electrical problems', 'Lights, horn, wiring, or a charging fault.', 40, 250, 900, 9),
  ('general', 'General roadside repair', 'Anything else that can be tried on the spot.', 40, 200, 800, 10)
on conflict (id) do nothing;
