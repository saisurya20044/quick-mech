import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";
import { getSql } from "@/lib/db";
import { assertCoords } from "@/lib/customer-input";
import { canCancel, distanceKm, nextStatus } from "@/lib/dispatch-rules";
import { notifyParties } from "@/lib/notify";

export type NearbyMechanic = {
  name: string;
  workshop: string;
  distanceKm: number;
  visitCharge: number;
};

export type CustomerJob = {
  reference: string;
  status: string;
  service: string;
  problem: string;
  address: string;
  when: string;
  expired: boolean;
  canCancel: boolean;
  assignee: { name: string; workshop: string; mobile: string } | null;
  nearby: NearbyMechanic[];
  estimate: AverageBill | null;
};

export type MechanicOffer = {
  reference: string;
  status: string;
  service: string;
  problem: string;
  address: string;
  distanceKm: number;
  mine: boolean;
  next: string | null;
  customer: { name: string; mobile: string } | null;
};

const TRAVEL_PER_KM = 20;

export type AverageBill = {
  repair: number;
  km: number | null;
  travel: number;
  perKm: number;
  total: number;
};

export function averageBill(priceMin: number, priceMax: number, distancesKm: number[]): AverageBill {
  const repair = Math.min(299, Math.round((priceMin + priceMax) / 2));
  const km = distancesKm.length
    ? Math.round((distancesKm.reduce((sum, value) => sum + value, 0) / distancesKm.length) * 10) / 10
    : null;
  const fullTravel = km == null ? 0 : Math.round(km * TRAVEL_PER_KM);
  const travel = Math.min(fullTravel, 299 - repair);
  return { repair, km, travel, perKm: TRAVEL_PER_KM, total: repair + travel };
}

function referenceOf(value: string): string {
  const next = value.trim().toUpperCase();
  if (!/^RR-[A-F0-9]{6}$/.test(next)) throw new Error("That request reference is not valid.");
  return next;
}

type MechanicRow = {
  id: string;
  verification_status: string;
  online: boolean;
  coverage_radius_km: number;
  visit_charge: number;
  lat: number | null;
  lng: number | null;
};

async function mechanicOf(userId: string): Promise<MechanicRow | null> {
  const sql = await getSql();
  const rows = await sql<MechanicRow>`
    select m.id, m.verification_status, m.online, m.coverage_radius_km, m.visit_charge,
           loc.lat, loc.lng
    from mechanics m
    join users u on u.id = m.user_id
    left join lateral (
      select lat, lng from mechanic_locations
      where mechanic_id = m.id
      order by recorded_at desc
      limit 1
    ) loc on true
    where m.user_id = ${userId} and u.role = 'MECHANIC'
  `;
  return rows[0] ?? null;
}

async function nearbyFor(booking: {
  service_id: string;
  lat: number;
  lng: number;
  status: string;
}): Promise<NearbyMechanic[]> {
  if (booking.status !== "PENDING") return [];
  const sql = await getSql();
  const rows = await sql<{
    name: string;
    workshop_name: string | null;
    visit_charge: number;
    coverage_radius_km: number;
    lat: number;
    lng: number;
  }>`
    select bu.name, m.workshop_name, m.visit_charge, m.coverage_radius_km, loc.lat, loc.lng
    from mechanics m
    join users u on u.id = m.user_id
    join "user" bu on bu.id = m.user_id
    join mechanic_services ms on ms.mechanic_id = m.id and ms.service_id = ${booking.service_id}
    join lateral (
      select lat, lng from mechanic_locations
      where mechanic_id = m.id
      order by recorded_at desc
      limit 1
    ) loc on true
    where m.verification_status = 'APPROVED'
      and m.online = true
      and not exists (
        select 1 from bookings active
        where active.mechanic_id = m.id
          and active.status in ('ACCEPTED', 'ON_THE_WAY', 'ARRIVED', 'IN_PROGRESS')
      )
  `;
  return rows
    .map((row) => ({
      name: row.name,
      workshop: row.workshop_name ?? "Independent",
      visitCharge: Number(row.visit_charge),
      distanceKm: distanceKm(booking.lat, booking.lng, Number(row.lat), Number(row.lng)),
      radius: Number(row.coverage_radius_km),
    }))
    .filter((row) => row.distanceKm <= row.radius)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .map(({ name, workshop, visitCharge, distanceKm: km }) => ({
      name,
      workshop,
      visitCharge,
      distanceKm: Math.round(km * 10) / 10,
    }));
}

export const getCustomerDispatch = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => loadCustomerJobs(context.userId));

export const quoteAverage = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { serviceId: string; lat: number; lng: number }) => {
    const serviceId = input.serviceId.trim();
    if (!/^[a-z0-9-]{2,40}$/.test(serviceId)) throw new Error("Choose a repair.");
    assertCoords(input.lat, input.lng);
    return { serviceId, lat: input.lat, lng: input.lng };
  })
  .handler(async ({ data }) => {
    const sql = await getSql();
    const rows = await sql<{ price_min: number; price_max: number }>`
      select price_min, price_max from service_categories where id = ${data.serviceId} and active = true
    `;
    if (!rows[0]) throw new Error("That repair is not available.");
    const nearby = await nearbyFor({
      service_id: data.serviceId,
      lat: data.lat,
      lng: data.lng,
      status: "PENDING",
    });
    return averageBill(
      Number(rows[0].price_min),
      Number(rows[0].price_max),
      nearby.map((person) => person.distanceKm),
    );
  });

async function loadCustomerJobs(userId: string): Promise<CustomerJob[] | null> {
  const sql = await getSql();
  const customer = await sql<{ id: string }>`
    select c.id from customers c
    join users u on u.id = c.user_id
    where c.user_id = ${userId} and u.role = 'CUSTOMER'
  `;
  if (!customer[0]) return null;
    const rows = await sql<{
      reference: string;
      status: string;
      service: string;
      service_id: string;
      problem: string;
      address: string;
      when: string;
      price_min: number;
      price_max: number;
      lat: number;
      lng: number;
      expires_at: string | null;
      assignee_name: string | null;
      assignee_workshop: string | null;
      assignee_mobile: string | null;
    }>`
      select b.public_ref as reference, b.status, s.name as service, b.service_id,
             b.problem_text as problem, b.address, b.lat, b.lng, b.expires_at::text as expires_at,
             s.price_min, s.price_max,
             to_char(b.created_at at time zone 'UTC', 'DD Mon HH24:MI') || ' UTC' as when,
             case when b.status in ('PENDING', 'CANCELLED', 'REJECTED') then null else bu.name end as assignee_name,
             case when b.status in ('PENDING', 'CANCELLED', 'REJECTED') then null else m.workshop_name end as assignee_workshop,
             case when b.status in ('PENDING', 'CANCELLED', 'REJECTED') then null else mu.mobile end as assignee_mobile
      from bookings b
      join service_categories s on s.id = b.service_id
      left join mechanics m on m.id = b.mechanic_id
      left join "user" bu on bu.id = m.user_id
      left join users mu on mu.id = m.user_id
      where b.customer_id = ${customer[0].id}
      order by b.created_at desc
    `;
    const jobs: CustomerJob[] = [];
    for (const row of rows) {
      const expired = row.status === "PENDING" && !!row.expires_at && new Date(row.expires_at).getTime() < Date.now();
      const nearby = expired
        ? []
        : await nearbyFor({
            service_id: row.service_id,
            lat: Number(row.lat),
            lng: Number(row.lng),
            status: row.status,
          });
      jobs.push({
        reference: row.reference,
        status: expired ? "EXPIRED" : row.status,
        service: row.service,
        problem: row.problem,
        address: row.address,
        when: row.when,
        expired,
        canCancel: !expired && canCancel(row.status),
        assignee: row.assignee_name
          ? {
              name: row.assignee_name,
              workshop: row.assignee_workshop ?? "Independent",
              mobile: row.assignee_mobile ?? "",
            }
          : null,
        nearby,
        estimate:
          row.status === "PENDING" && !expired
            ? averageBill(
                Number(row.price_min),
                Number(row.price_max),
                nearby.map((person) => person.distanceKm),
              )
            : null,
      });
    }
    return jobs;
}

export const cancelRequest = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((reference: string) => referenceOf(reference))
  .handler(async ({ context, data }) => {
    const sql = await getSql();
    const customer = await sql<{ id: string }>`
      select c.id from customers c
      join users u on u.id = c.user_id
      where c.user_id = ${context.userId} and u.role = 'CUSTOMER'
    `;
    if (!customer[0]) throw new Error("Only a rider can cancel.");
    const updated = await sql<{ id: string }>`
      update bookings
      set status = 'CANCELLED', updated_at = now()
      where public_ref = ${data}
        and customer_id = ${customer[0].id}
        and status in ('PENDING', 'ACCEPTED')
      returning id
    `;
    if (!updated[0]) throw new Error("This request can no longer be cancelled.");
    await notifyParties(data, "mechanic", "CANCELLED", `${data} was cancelled.`);
    return loadCustomerJobs(context.userId);
  });

async function mechanicOffers(userId: string): Promise<MechanicOffer[] | null> {
  const mechanic = await mechanicOf(userId);
  if (!mechanic) return null;
  if (mechanic.verification_status !== "APPROVED" || !mechanic.online || mechanic.lat == null || mechanic.lng == null) {
    return [];
  }
  const sql = await getSql();
  const rows = await sql<{
    reference: string;
    status: string;
    service: string;
    problem: string;
    address: string;
    lat: number;
    lng: number;
    mechanic_id: string | null;
    customer_name: string;
    customer_mobile: string;
  }>`
    select b.public_ref as reference, b.status, s.name as service, b.problem_text as problem,
           b.address, b.lat, b.lng, b.mechanic_id, c.full_name as customer_name, u.mobile as customer_mobile
    from bookings b
    join service_categories s on s.id = b.service_id
    join customers c on c.id = b.customer_id
    join users u on u.id = c.user_id
    where (
      b.status = 'PENDING'
      and b.mechanic_id is null
      and (b.expires_at is null or b.expires_at > now())
      and exists (
        select 1 from mechanic_services ms
        where ms.mechanic_id = ${mechanic.id} and ms.service_id = b.service_id
      )
      and not exists (
        select 1 from booking_declines d
        where d.booking_id = b.id and d.mechanic_id = ${mechanic.id}
      )
    ) or (
      b.mechanic_id = ${mechanic.id}
      and b.status in ('ACCEPTED', 'ON_THE_WAY', 'ARRIVED', 'IN_PROGRESS', 'COMPLETED')
    )
    order by b.created_at desc
  `;
  return rows
    .map((row) => {
      const mine = row.mechanic_id === mechanic.id;
      const km = distanceKm(mechanic.lat as number, mechanic.lng as number, Number(row.lat), Number(row.lng));
      return { row, mine, km };
    })
    .filter((item) => item.mine || item.km <= Number(mechanic.coverage_radius_km))
    .filter((item) => item.mine || item.row.status === "PENDING")
    .slice(0, 20)
    .map(({ row, mine, km }) => ({
      reference: row.reference,
      status: row.status,
      service: row.service,
      problem: row.problem,
      address: row.address,
      distanceKm: Math.round(km * 10) / 10,
      mine,
      next: mine ? nextStatus(row.status) : null,
      customer: mine && row.status !== "PENDING" ? { name: row.customer_name, mobile: row.customer_mobile } : null,
    }));
}

export const getMechanicDispatch = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => mechanicOffers(context.userId));

export const acceptRequest = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((reference: string) => referenceOf(reference))
  .handler(async ({ context, data }) => {
    const mechanic = await mechanicOf(context.userId);
    if (!mechanic) throw new Error("Only a mechanic can accept.");
    if (mechanic.verification_status !== "APPROVED" || !mechanic.online) {
      throw new Error("Go online after you are approved.");
    }
    if (mechanic.lat == null || mechanic.lng == null) throw new Error("Save a location first.");
    const sql = await getSql();
    const jobs = await sql<{
      id: string;
      lat: number;
      lng: number;
      service_id: string;
    }>`
      select b.id, b.lat, b.lng, b.service_id
      from bookings b
      where b.public_ref = ${data}
        and b.status = 'PENDING'
        and b.mechanic_id is null
        and (b.expires_at is null or b.expires_at > now())
        and exists (
          select 1 from mechanic_services ms
          where ms.mechanic_id = ${mechanic.id} and ms.service_id = b.service_id
        )
        and not exists (
          select 1 from booking_declines d
          where d.booking_id = b.id and d.mechanic_id = ${mechanic.id}
        )
    `;
    const job = jobs[0];
    if (!job) throw new Error("That request was taken, expired, or is not yours to accept.");
    const km = distanceKm(mechanic.lat, mechanic.lng, Number(job.lat), Number(job.lng));
    if (km > Number(mechanic.coverage_radius_km)) throw new Error("That request is outside your coverage.");
    const won = await sql<{ id: string }>`
      update bookings
      set status = 'ACCEPTED', mechanic_id = ${mechanic.id}, estimate_amount = ${mechanic.visit_charge},
          updated_at = now()
      where id = ${job.id}
        and status = 'PENDING'
        and mechanic_id is null
        and not exists (
          select 1 from bookings active
          where active.mechanic_id = ${mechanic.id}
            and active.status in ('ACCEPTED', 'ON_THE_WAY', 'ARRIVED', 'IN_PROGRESS')
        )
      returning id
    `;
    if (!won[0]) throw new Error("That request was just taken, or you already have a job.");
    await notifyParties(data, "customer", "ACCEPTED", `${data} was accepted.`);
    return mechanicOffers(context.userId);
  });

export const declineRequest = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((reference: string) => referenceOf(reference))
  .handler(async ({ context, data }) => {
    const mechanic = await mechanicOf(context.userId);
    if (!mechanic) throw new Error("Only a mechanic can pass.");
    const sql = await getSql();
    await sql`
      insert into booking_declines (booking_id, mechanic_id)
      select b.id, ${mechanic.id}
      from bookings b
      where b.public_ref = ${data} and b.status = 'PENDING' and b.mechanic_id is null
      on conflict do nothing
    `;
    return mechanicOffers(context.userId);
  });

export const advanceRequest = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((reference: string) => referenceOf(reference))
  .handler(async ({ context, data }) => {
    const mechanic = await mechanicOf(context.userId);
    if (!mechanic) throw new Error("Only a mechanic can update a job.");
    const sql = await getSql();
    const rows = await sql<{ status: string }>`
      select status from bookings where public_ref = ${data} and mechanic_id = ${mechanic.id}
    `;
    const step = rows[0] ? nextStatus(rows[0].status) : null;
    if (!step) throw new Error("That step is not allowed.");
    const moved = await sql<{ id: string }>`
      update bookings
      set status = ${step}, updated_at = now()
      where public_ref = ${data} and mechanic_id = ${mechanic.id} and status = ${rows[0].status}
      returning id
    `;
    if (!moved[0]) throw new Error("That step is not allowed.");
    await notifyParties(data, "customer", "STATUS", `${data} is now ${step.replaceAll("_", " ").toLowerCase()}.`);
    return mechanicOffers(context.userId);
  });
