import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";
import { getSql } from "@/lib/db";
import {
  assertCoords,
  cleanPhoto,
  FUELS,
  normalizeRegistration,
  VEHICLE_TYPES,
  type Fuel,
  type VehicleType,
} from "@/lib/customer-input";

export type CustomerVehicle = {
  id: string;
  type: VehicleType;
  manufacturer: string;
  model: string;
  registration: string;
  fuel: string;
};

export type CustomerService = {
  id: string;
  name: string;
  description: string;
  durationMin: number;
  priceMin: number;
  priceMax: number;
  kind: "TWO_WHEELER" | "FOUR_WHEELER";
};

export type CustomerBooking = {
  reference: string;
  status: string;
  problem: string;
  address: string;
  service: string;
  vehicle: string;
  when: string;
  photo: string | null;
};

export type CustomerBoard = {
  ok: true;
  profile: { fullName: string; email: string; mobile: string };
  vehicles: CustomerVehicle[];
  services: CustomerService[];
  bookings: CustomerBooking[];
};

export type CustomerDenied = { ok: false; reason: "role" };

type VehicleInput = {
  id: string | null;
  type: VehicleType;
  manufacturer: string;
  model: string;
  registration: string;
  fuel: Fuel;
};

type BookingInput = {
  vehicleId: string;
  serviceId: string;
  problem: string;
  address: string;
  lat: number;
  lng: number;
  photo: string | null;
};

function cleanVehicle(input: VehicleInput): VehicleInput {
  const manufacturer = input.manufacturer.trim();
  const model = input.model.trim();
  if (!VEHICLE_TYPES.includes(input.type)) throw new Error("Choose a 2 wheeler or a 4 wheeler.");
  if (!FUELS.includes(input.fuel)) throw new Error("Choose petrol or electric.");
  if (manufacturer.length < 2) throw new Error("Enter the vehicle name.");
  if (manufacturer.length > 40) throw new Error("That name is too long.");
  if (model.length > 40) throw new Error("That name is too long.");
  return {
    id: input.id,
    type: input.type,
    manufacturer,
    model,
    registration: normalizeRegistration(input.registration),
    fuel: input.fuel,
  };
}

function cleanBooking(input: BookingInput): BookingInput {
  const problem = input.problem.trim();
  const address = input.address.trim();
  assertCoords(input.lat, input.lng);
  if (problem.length < 10 || problem.length > 500) {
    throw new Error("Describe the problem in a sentence or two.");
  }
  if (address.length < 5 || address.length > 160) throw new Error("Enter the street or landmark.");
  if (!input.vehicleId || !input.serviceId) throw new Error("Choose a vehicle and a repair.");
  return {
    vehicleId: input.vehicleId,
    serviceId: input.serviceId,
    problem,
    address,
    lat: input.lat,
    lng: input.lng,
    photo: cleanPhoto(input.photo),
  };
}

export async function ensureServiceCatalog(sql: Awaited<ReturnType<typeof getSql>>) {
  await sql`alter table service_categories add column if not exists kind text not null default 'TWO_WHEELER'`;
  await sql`
    insert into service_categories
      (id, name, description, duration_min, price_min, price_max, sort_order, kind)
    values
      ('car-not-starting', 'Car will not start', 'The engine will not turn over or starts and dies.', 45, 120, 240, 11, 'FOUR_WHEELER'),
      ('car-battery', 'Car battery', 'A flat battery or a jump-start.', 30, 90, 180, 12, 'FOUR_WHEELER'),
      ('car-tyre', 'Car tyre', 'A flat tyre or a puncture at the roadside.', 30, 80, 160, 13, 'FOUR_WHEELER'),
      ('car-brakes', 'Car brakes', 'Soft pedal, grinding, or a brake that will not hold.', 40, 100, 200, 14, 'FOUR_WHEELER'),
      ('car-engine', 'Car engine', 'Noise, overheating, smoke, or lost power.', 50, 140, 260, 15, 'FOUR_WHEELER'),
      ('car-fuel', 'Car fuel', 'Empty tank, no fuel delivery, or a leak.', 30, 80, 160, 16, 'FOUR_WHEELER'),
      ('car-electrical', 'Car electrical', 'Lights, horn, wiring, or a charging fault.', 40, 90, 180, 17, 'FOUR_WHEELER'),
      ('car-ac', 'Car cooling', 'Overheating or the cooling system has failed.', 40, 100, 220, 18, 'FOUR_WHEELER'),
      ('car-gear', 'Car gearbox', 'It will not go into gear or slips out of gear.', 45, 140, 280, 19, 'FOUR_WHEELER'),
      ('car-general', 'Other car fault', 'Anything else that can be tried on the spot.', 40, 80, 180, 20, 'FOUR_WHEELER')
    on conflict (id) do update set price_min = excluded.price_min, price_max = excluded.price_max
  `;
  await sql`
    update service_categories as s
    set price_min = v.price_min, price_max = v.price_max
    from (values
      ('bike-not-starting', 100, 200),
      ('battery-failure', 80, 160),
      ('tyre-puncture', 60, 140),
      ('chain', 80, 160),
      ('brakes', 90, 180),
      ('clutch', 100, 200),
      ('engine', 120, 240),
      ('fuel', 70, 150),
      ('electrical', 80, 170),
      ('general', 70, 150)
    ) as v(id, price_min, price_max)
    where s.id = v.id
  `;
}

async function customerId(userId: string): Promise<string | null> {
  const sql = await getSql();
  const rows = await sql<{ id: string }>`
    select c.id
    from customers c
    join users u on u.id = c.user_id
    where c.user_id = ${userId} and u.role = 'CUSTOMER'
  `;
  return rows[0]?.id ?? null;
}

async function loadBoard(userId: string): Promise<CustomerBoard | CustomerDenied> {
  const sql = await getSql();
  await ensureServiceCatalog(sql);
  const people = await sql<{ id: string; full_name: string; email: string; mobile: string }>`
    select c.id, c.full_name, u.email, u.mobile
    from customers c
    join users u on u.id = c.user_id
    where c.user_id = ${userId} and u.role = 'CUSTOMER'
  `;
  const person = people[0];
  if (!person) return { ok: false, reason: "role" };

  const vehicles = await sql<{
    id: string;
    type: VehicleType;
    manufacturer: string;
    model: string;
    registration_number: string;
    fuel_type: string;
  }>`
    select id, type, manufacturer, model, registration_number, fuel_type
    from vehicles
    where customer_id = ${person.id}
    order by created_at desc
  `;
  const services = await sql<{
    id: string;
    name: string;
    description: string;
    duration_min: number;
    price_min: number;
    price_max: number;
    kind: "TWO_WHEELER" | "FOUR_WHEELER";
  }>`
    select id, name, description, duration_min, price_min, price_max, kind
    from service_categories
    where active = true
    order by sort_order
  `;
  const bookings = await sql<{
    reference: string;
    status: string;
    problem: string;
    address: string;
    service: string;
    vehicle: string;
    when: string;
    photo: string | null;
  }>`
    select b.public_ref as reference, b.status, b.problem_text as problem, b.address,
           s.name as service,
           v.manufacturer || ' ' || v.model || ' · ' || v.registration_number as vehicle,
           to_char(b.created_at at time zone 'UTC', 'DD Mon HH24:MI') || ' UTC' as when,
           b.photo_url as photo
    from bookings b
    join service_categories s on s.id = b.service_id
    join vehicles v on v.id = b.vehicle_id
    where b.customer_id = ${person.id}
    order by b.created_at desc
  `;

  return {
    ok: true,
    profile: { fullName: person.full_name, email: person.email, mobile: person.mobile },
    vehicles: vehicles.map((row) => ({
      id: row.id,
      type: row.type,
      manufacturer: row.manufacturer,
      model: row.model,
      registration: row.registration_number,
      fuel: row.fuel_type,
    })),
    services: services.map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description,
      durationMin: Number(row.duration_min),
      priceMin: Number(row.price_min),
      priceMax: Number(row.price_max),
      kind: row.kind === "FOUR_WHEELER" ? "FOUR_WHEELER" : "TWO_WHEELER",
    })),
    bookings: bookings.map((row) => ({
      reference: row.reference,
      status: row.status,
      problem: row.problem,
      address: row.address,
      service: row.service,
      vehicle: row.vehicle,
      when: row.when,
      photo: row.photo,
    })),
  };
}

export const getCustomerBoard = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => loadBoard(context.userId));

export const updateCustomerProfile = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { fullName: string; mobile: string }) => {
    const fullName = input.fullName.trim().replace(/\s+/g, " ");
    const mobile = input.mobile.replace(/[\s-]/g, "");
    if (fullName.length < 2 || fullName.length > 80) throw new Error("Enter your full name.");
    if (!/^\+?[0-9]{10,15}$/.test(mobile)) throw new Error("Enter a valid mobile number.");
    return { fullName, mobile };
  })
  .handler(async ({ context, data }) => {
    const id = await customerId(context.userId);
    if (!id) return { ok: false as const, reason: "role" as const };
    const sql = await getSql();
    const taken = await sql<{ id: string }>`
      select id from users where mobile = ${data.mobile} and id <> ${context.userId} limit 1
    `;
    if (taken.length > 0) throw new Error("That mobile number is already registered.");
    await sql`
      update customers set full_name = ${data.fullName}, updated_at = now()
      where id = ${id} and user_id = ${context.userId}
    `;
    await sql`
      update users set mobile = ${data.mobile}, updated_at = now() where id = ${context.userId}
    `;
    return loadBoard(context.userId);
  });

export const saveVehicle = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: VehicleInput) => cleanVehicle(input))
  .handler(async ({ context, data }) => {
    const id = await customerId(context.userId);
    if (!id) return { ok: false as const, reason: "role" as const };
    const sql = await getSql();
    await sql`alter table vehicles drop constraint if exists vehicles_type_check`;
    await sql`update vehicles set type = 'TWO_WHEELER' where type in ('MOTORCYCLE', 'SCOOTER')`;
    await sql`alter table vehicles add constraint vehicles_type_check check (type in ('TWO_WHEELER', 'FOUR_WHEELER'))`;
    const clash = await sql<{ id: string }>`
      select id from vehicles where registration_number = ${data.registration} limit 1
    `;
    if (clash[0] && clash[0].id !== data.id) {
      throw new Error("That registration is already saved.");
    }
    if (data.id) {
      const updated = await sql<{ id: string }>`
        update vehicles
        set type = ${data.type}, manufacturer = ${data.manufacturer}, model = ${data.model},
            registration_number = ${data.registration}, fuel_type = ${data.fuel}, updated_at = now()
        where id = ${data.id} and customer_id = ${id}
        returning id
      `;
      if (!updated[0]) throw new Error("That vehicle is not on your account.");
    } else {
      await sql`
        insert into vehicles (customer_id, type, manufacturer, model, registration_number, fuel_type)
        values (${id}, ${data.type}, ${data.manufacturer}, ${data.model}, ${data.registration}, ${data.fuel})
      `;
    }
    return loadBoard(context.userId);
  });

export const deleteVehicle = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((id: string) => {
    const next = id.trim();
    if (!next) throw new Error("Choose a vehicle.");
    return next;
  })
  .handler(async ({ context, data }) => {
    const id = await customerId(context.userId);
    if (!id) return { ok: false as const, reason: "role" as const };
    const sql = await getSql();
    const used = await sql<{ id: string }>`
      select id from bookings where vehicle_id = ${data} and customer_id = ${id} limit 1
    `;
    if (used.length > 0) throw new Error("This bike is on a request, so it stays.");
    const removed = await sql<{ id: string }>`
      delete from vehicles where id = ${data} and customer_id = ${id} returning id
    `;
    if (!removed[0]) throw new Error("That vehicle is not on your account.");
    return loadBoard(context.userId);
  });

export const createBooking = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: BookingInput) => cleanBooking(input))
  .handler(async ({ context, data }) => {
    const id = await customerId(context.userId);
    if (!id) return { ok: false as const, reason: "role" as const, reference: null };
    const sql = await getSql();
    await ensureServiceCatalog(sql);
    const vehicle = await sql<{ id: string; type: string }>`
      select id, type from vehicles where id = ${data.vehicleId} and customer_id = ${id}
    `;
    if (!vehicle[0]) throw new Error("Choose one of your vehicles.");
    const kind = vehicle[0].type === "FOUR_WHEELER" ? "FOUR_WHEELER" : "TWO_WHEELER";
    const service = await sql<{ id: string }>`
      select id from service_categories where id = ${data.serviceId} and active = true and kind = ${kind}
    `;
    if (!service[0]) throw new Error("That repair does not match this vehicle.");
    const created = await sql<{ reference: string }>`
      insert into bookings (
        public_ref, customer_id, vehicle_id, service_id, problem_text, photo_url, lat, lng, address, expires_at
      ) values (
        'RR-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6)),
        ${id}, ${data.vehicleId}, ${data.serviceId}, ${data.problem}, ${data.photo},
        ${data.lat}, ${data.lng}, ${data.address}, now() + interval '15 minutes'
      )
      returning public_ref as reference
    `;
    const board = await loadBoard(context.userId);
    if (!board.ok) return { ok: false as const, reason: "role" as const, reference: null };
    return { ...board, reference: created[0]?.reference ?? "" };
  });
