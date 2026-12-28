import { createServerFn } from "@tanstack/react-start";
import { getSql } from "@/lib/db";

export type FoundationTable = { name: string; rows: number };

export type FoundationService = {
  id: string;
  name: string;
  description: string;
  durationMin: number;
  priceMin: number;
  priceMax: number;
};

export type FoundationReport = {
  ok: true;
  tables: FoundationTable[];
  services: FoundationService[];
};

const TABLE_ORDER = [
  "users",
  "customers",
  "mechanics",
  "vehicles",
  "service_categories",
  "mechanic_services",
  "bookings",
  "mechanic_locations",
  "payments",
  "reviews",
  "notifications",
  "complaints",
  "addresses",
  "audit_logs",
] as const;

export const getFoundation = createServerFn({ method: "GET" }).handler(
  async (): Promise<FoundationReport> => {
    const sql = await getSql();
    await sql`select 1 as ok`;

    const counts = await sql<{ name: string; rows: number }>`
      select 'users' as name, count(*)::int as rows from users
      union all select 'customers', count(*)::int from customers
      union all select 'mechanics', count(*)::int from mechanics
      union all select 'vehicles', count(*)::int from vehicles
      union all select 'service_categories', count(*)::int from service_categories
      union all select 'mechanic_services', count(*)::int from mechanic_services
      union all select 'bookings', count(*)::int from bookings
      union all select 'mechanic_locations', count(*)::int from mechanic_locations
      union all select 'payments', count(*)::int from payments
      union all select 'reviews', count(*)::int from reviews
      union all select 'notifications', count(*)::int from notifications
      union all select 'complaints', count(*)::int from complaints
      union all select 'addresses', count(*)::int from addresses
      union all select 'audit_logs', count(*)::int from audit_logs
    `;
    const byName = new Map(counts.map((row) => [row.name, Number(row.rows)]));

    const services = await sql<{
      id: string;
      name: string;
      description: string;
      duration_min: number;
      price_min: number;
      price_max: number;
    }>`
      select id, name, description, duration_min, price_min, price_max
      from service_categories
      where active = true
      order by sort_order
    `;

    return {
      ok: true,
      tables: TABLE_ORDER.map((name) => ({ name, rows: byName.get(name) ?? 0 })),
      services: services.map((row) => ({
        id: row.id,
        name: row.name,
        description: row.description,
        durationMin: Number(row.duration_min),
        priceMin: Number(row.price_min),
        priceMax: Number(row.price_max),
      })),
    };
  },
);
