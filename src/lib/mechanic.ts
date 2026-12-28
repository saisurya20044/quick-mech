import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";
import { assertCoords } from "@/lib/customer-input";
import { getSql } from "@/lib/db";
import { ensureServiceCatalog } from "@/lib/customer";
import { canGoOnline, normalizeLicence, reviewBlockers } from "@/lib/mechanic-input";

export type MechanicService = {
  id: string;
  name: string;
  description: string;
  kind: "TWO_WHEELER" | "FOUR_WHEELER";
};

export type MechanicBoard = {
  ok: true;
  profile: {
    name: string;
    email: string;
    mobile: string;
    workshop: string;
    experience: number;
    visitCharge: number;
    radiusKm: number;
    licence: string;
    verification: "NOT_SUBMITTED" | "PENDING" | "APPROVED" | "REJECTED";
    online: boolean;
    serviceIds: string[];
    location: { lat: number; lng: number; when: string } | null;
  };
  services: MechanicService[];
};

export type MechanicDenied = { ok: false; reason: "role" };

type SetupInput = {
  name: string;
  mobile: string;
  workshop: string;
  experience: number;
  visitCharge: number;
  radiusKm: number;
  licence: string;
  serviceIds: string[];
};

const STATUSES = ["NOT_SUBMITTED", "PENDING", "APPROVED", "REJECTED"] as const;

function cleanSetup(input: SetupInput): SetupInput {
  const name = input.name.trim().replace(/\s+/g, " ");
  const mobile = input.mobile.replace(/[\s-]/g, "");
  const workshop = input.workshop.trim().replace(/\s+/g, " ");
  const licence = normalizeLicence(input.licence);
  const serviceIds = [...new Set(input.serviceIds.map((id) => id.trim()).filter(Boolean))];
  if (name.length < 2 || name.length > 80) throw new Error("Enter your name.");
  if (!/^\+?[0-9]{10,15}$/.test(mobile)) throw new Error("Enter a valid mobile number.");
  if (workshop.length < 2 || workshop.length > 80) throw new Error("Enter a workshop name, or Independent.");
  if (!Number.isInteger(input.experience) || input.experience < 0 || input.experience > 60) {
    throw new Error("Experience must be 0 to 60 years.");
  }
  if (!Number.isInteger(input.visitCharge) || input.visitCharge < 0 || input.visitCharge > 5000) {
    throw new Error("Visit charge must be 0 to 5000 rupees.");
  }
  if (!Number.isInteger(input.radiusKm) || input.radiusKm < 1 || input.radiusKm > 50) {
    throw new Error("Coverage must be 1 to 50 km.");
  }
  if (licence.length > 20) throw new Error("That licence number is too long.");
  if (serviceIds.length > 10) throw new Error("Choose up to ten repairs.");
  return {
    name,
    mobile,
    workshop,
    experience: input.experience,
    visitCharge: input.visitCharge,
    radiusKm: input.radiusKm,
    licence,
    serviceIds,
  };
}

async function loadBoard(userId: string): Promise<MechanicBoard | MechanicDenied> {
  const sql = await getSql();
  await ensureServiceCatalog(sql);
  const rows = await sql<{
    id: string;
    verification_status: MechanicBoard["profile"]["verification"];
    online: boolean;
    coverage_radius_km: number;
    visit_charge: number;
    experience_years: number;
    workshop_name: string | null;
    licence_number: string | null;
    email: string;
    mobile: string;
    name: string;
  }>`
    select m.id, m.verification_status, m.online, m.coverage_radius_km, m.visit_charge,
           m.experience_years, m.workshop_name, m.licence_number, u.email, u.mobile, bu.name
    from mechanics m
    join users u on u.id = m.user_id
    join "user" bu on bu.id = m.user_id
    where m.user_id = ${userId} and u.role = 'MECHANIC'
  `;
  const row = rows[0];
  if (!row || !STATUSES.includes(row.verification_status)) return { ok: false, reason: "role" };

  const services = await sql<{ id: string; name: string; description: string; kind: string }>`
    select id, name, description, kind from service_categories where active = true order by sort_order
  `;
  const chosen = await sql<{ service_id: string }>`
    select service_id from mechanic_services where mechanic_id = ${row.id}
  `;
  const places = await sql<{ lat: number; lng: number; when: string }>`
    select lat, lng, to_char(recorded_at at time zone 'UTC', 'DD Mon HH24:MI') || ' UTC' as when
    from mechanic_locations
    where mechanic_id = ${row.id}
    order by recorded_at desc
    limit 1
  `;
  const place = places[0];

  return {
    ok: true,
    profile: {
      name: row.name,
      email: row.email,
      mobile: row.mobile,
      workshop: row.workshop_name ?? "",
      experience: Number(row.experience_years),
      visitCharge: Number(row.visit_charge),
      radiusKm: Number(row.coverage_radius_km),
      licence: row.licence_number ?? "",
      verification: row.verification_status,
      online: Boolean(row.online),
      serviceIds: chosen.map((item) => item.service_id),
      location: place ? { lat: Number(place.lat), lng: Number(place.lng), when: place.when } : null,
    },
    services: services.map((item) => ({
      id: item.id,
      name: item.name,
      description: item.description,
      kind: item.kind === "FOUR_WHEELER" ? "FOUR_WHEELER" : "TWO_WHEELER",
    })),
  };
}

export const getMechanicBoard = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => loadBoard(context.userId));

export const saveMechanicSetup = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: SetupInput) => cleanSetup(input))
  .handler(async ({ context, data }) => {
    const current = await loadBoard(context.userId);
    if (!current.ok) return current;
    const sql = await getSql();
    const taken = await sql<{ id: string }>`
      select id from users where mobile = ${data.mobile} and id <> ${context.userId} limit 1
    `;
    if (taken.length > 0) throw new Error("That mobile number is already registered.");
    const known = new Set(current.services.map((item) => item.id));
    if (data.serviceIds.some((id) => !known.has(id))) throw new Error("One of those repairs is not offered.");

    const mechanic = await sql<{ id: string }>`
      select id from mechanics where user_id = ${context.userId}
    `;
    const mechanicId = mechanic[0]?.id;
    if (!mechanicId) return { ok: false as const, reason: "role" as const };

    await sql`
      update mechanics
      set workshop_name = ${data.workshop}, experience_years = ${data.experience},
          visit_charge = ${data.visitCharge}, coverage_radius_km = ${data.radiusKm},
          licence_number = ${data.licence || null}, updated_at = now()
      where id = ${mechanicId} and user_id = ${context.userId}
    `;
    await sql`update users set mobile = ${data.mobile}, updated_at = now() where id = ${context.userId}`;
    await sql`update "user" set name = ${data.name}, "updatedAt" = now() where id = ${context.userId}`;
    await sql`delete from mechanic_services where mechanic_id = ${mechanicId}`;
    for (const serviceId of data.serviceIds) {
      await sql`
        insert into mechanic_services (mechanic_id, service_id) values (${mechanicId}, ${serviceId})
      `;
    }
    return loadBoard(context.userId);
  });

export const submitMechanicReview = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const current = await loadBoard(context.userId);
    if (!current.ok) return current;
    if (current.profile.verification === "PENDING") throw new Error("This profile is already waiting for review.");
    if (current.profile.verification === "APPROVED") throw new Error("This profile is already approved.");
    const blockers = reviewBlockers({
      name: current.profile.name,
      workshop: current.profile.workshop,
      experience: current.profile.experience,
      visitCharge: current.profile.visitCharge,
      radiusKm: current.profile.radiusKm,
      licence: current.profile.licence,
      serviceCount: current.profile.serviceIds.length,
    });
    if (blockers.length > 0) throw new Error(blockers[0]);
    const sql = await getSql();
    await sql`
      update mechanics
      set verification_status = 'PENDING', online = false, updated_at = now()
      where user_id = ${context.userId} and verification_status in ('NOT_SUBMITTED', 'REJECTED')
    `;
    return loadBoard(context.userId);
  });

export const setMechanicOnline = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((online: boolean) => {
    if (typeof online !== "boolean") throw new Error("Choose online or offline.");
    return online;
  })
  .handler(async ({ context, data }) => {
    const current = await loadBoard(context.userId);
    if (!current.ok) return current;
    if (data && !canGoOnline(current.profile.verification)) {
      throw new Error("An administrator has to approve you before you can go online.");
    }
    const sql = await getSql();
    await sql`
      update mechanics set online = ${data}, updated_at = now()
      where user_id = ${context.userId}
    `;
    return loadBoard(context.userId);
  });

export const saveMechanicLocation = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { lat: number; lng: number }) => {
    assertCoords(input.lat, input.lng);
    return { lat: input.lat, lng: input.lng };
  })
  .handler(async ({ context, data }) => {
    const sql = await getSql();
    const rows = await sql<{ id: string }>`
      select m.id from mechanics m
      join users u on u.id = m.user_id
      where m.user_id = ${context.userId} and u.role = 'MECHANIC'
    `;
    const mechanicId = rows[0]?.id;
    if (!mechanicId) return { ok: false as const, reason: "role" as const };
    await sql`
      insert into mechanic_locations (mechanic_id, lat, lng) values (${mechanicId}, ${data.lat}, ${data.lng})
    `;
    return loadBoard(context.userId);
  });
