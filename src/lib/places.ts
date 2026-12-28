import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";
import { assertCoords } from "@/lib/customer-input";
import { getSql } from "@/lib/db";

export type SavedPlace = {
  id: string;
  label: "HOME" | "WORK" | "OTHER";
  line: string;
  lat: number;
  lng: number;
};

const LABELS = ["HOME", "WORK", "OTHER"] as const;

function cleanPlace(input: { label: string; line: string; lat: number; lng: number }) {
  const label = input.label.trim().toUpperCase();
  if (!LABELS.includes(label as (typeof LABELS)[number])) throw new Error("Choose home, work, or other.");
  const line = input.line.trim().replace(/\s+/g, " ");
  if (line.length < 4 || line.length > 160) throw new Error("Enter the street or landmark.");
  assertCoords(input.lat, input.lng);
  return { label: label as SavedPlace["label"], line, lat: input.lat, lng: input.lng };
}

async function customerId(userId: string): Promise<string | null> {
  const sql = await getSql();
  const rows = await sql<{ id: string }>`
    select c.id from customers c
    join users u on u.id = c.user_id
    where c.user_id = ${userId} and u.role = 'CUSTOMER' and u.status = 'ACTIVE'
  `;
  return rows[0]?.id ?? null;
}

async function loadPlaces(userId: string): Promise<SavedPlace[]> {
  const id = await customerId(userId);
  if (!id) return [];
  const sql = await getSql();
  const rows = await sql<SavedPlace>`
    select id, label, line, lat, lng
    from addresses
    where customer_id = ${id}
    order by created_at desc
    limit 5
  `;
  return rows.map((row) => ({
    id: row.id,
    label: row.label,
    line: row.line,
    lat: Number(row.lat),
    lng: Number(row.lng),
  }));
}

export const getPlaces = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => loadPlaces(context.userId));

export const savePlace = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { label: string; line: string; lat: number; lng: number }) => cleanPlace(input))
  .handler(async ({ context, data }) => {
    const id = await customerId(context.userId);
    if (!id) throw new Error("Only a rider can save a place.");
    const sql = await getSql();
    const count = await sql<{ n: number }>`select count(*)::int as n from addresses where customer_id = ${id}`;
    if (Number(count[0]?.n ?? 0) >= 5) throw new Error("You can save five places. Remove one first.");
    await sql`
      insert into addresses (customer_id, label, line, lat, lng)
      values (${id}, ${data.label}, ${data.line}, ${data.lat}, ${data.lng})
    `;
    return loadPlaces(context.userId);
  });

export const deletePlace = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((id: string) => {
    const next = id.trim();
    if (!/^[A-Za-z0-9-]{8,80}$/.test(next)) throw new Error("That place is not valid.");
    return next;
  })
  .handler(async ({ context, data }) => {
    const id = await customerId(context.userId);
    if (!id) throw new Error("Only a rider can remove a place.");
    const sql = await getSql();
    await sql`delete from addresses where id = ${data} and customer_id = ${id}`;
    return loadPlaces(context.userId);
  });

export const findPlace = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { street: string; landmark: string }) => cleanWords(input))
  .handler(async ({ data }) => {
    const found = await searchMap(`${data.street}, ${data.landmark}`);
    if (!found) throw new Error("No map result for that street and landmark. Use the place you are standing.");
    return { ...data, line: lineOf(data.street, data.landmark), lat: found.lat, lng: found.lng };
  });

export const placeFromHere = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { lat: number; lng: number }) => {
    assertCoords(input.lat, input.lng);
    return { lat: input.lat, lng: input.lng };
  })
  .handler(async ({ data }) => {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${data.lat}&lon=${data.lng}`;
    const row = await readMap<{ address?: Record<string, string> }>(url);
    const address = row?.address ?? {};
    const street = first(address, ["road", "pedestrian", "residential", "neighbourhood", "suburb"]) || "This street";
    let landmark = first(address, ["amenity", "shop", "building", "tourism", "neighbourhood", "suburb", "city", "town", "village"]) || "Nearby";
    if (landmark === street) landmark = first(address, ["city", "town", "village", "suburb"]) || "Nearby";
    return { street, landmark, line: lineOf(street, landmark), lat: data.lat, lng: data.lng };
  });

function cleanWords(input: { street: string; landmark: string }) {
  const street = input.street.trim().replace(/\s+/g, " ");
  const landmark = input.landmark.trim().replace(/\s+/g, " ");
  if (street.length < 3 || street.length > 80) throw new Error("Enter the street.");
  if (landmark.length < 2 || landmark.length > 80) throw new Error("Enter a landmark.");
  return { street, landmark };
}

function lineOf(street: string, landmark: string) {
  return `${street} · ${landmark}`;
}

function first(address: Record<string, string>, keys: string[]) {
  for (const key of keys) {
    const value = address[key]?.trim();
    if (value) return value;
  }
  return "";
}

async function searchMap(query: string) {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(query)}`;
  const rows = await readMap<{ lat: string; lon: string }[]>(url);
  const row = rows?.[0];
  if (!row) return null;
  const lat = Number(row.lat);
  const lng = Number(row.lon);
  assertCoords(lat, lng);
  return { lat, lng };
}

async function readMap<T>(url: string): Promise<T | null> {
  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": "QuickMech/1.0 (roadside assistance)",
    },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("The map lookup did not answer. Try again.");
  return (await response.json()) as T;
}
