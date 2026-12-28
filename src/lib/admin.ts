import { createServerFn } from "@tanstack/react-start";
import { writeAudit } from "@/lib/audit";
import { authMiddleware } from "@/lib/auth/middleware";
import { getSql } from "@/lib/db";
import { notifyUser } from "@/lib/notify";

export type AdminBoard = {
  ok: true;
  counts: { customers: number; mechanics: number; openJobs: number; paidRupees: number };
  pending: { id: string; name: string; workshop: string; mobile: string; licence: string }[];
  jobs: { reference: string; status: string; service: string; when: string }[];
  payments: { reference: string; method: string; amount: number; status: string }[];
  people: { id: string; name: string; role: string; status: string; mobile: string }[];
  complaints: { id: string; reference: string; body: string; status: string }[];
  categories: { id: string; name: string; active: boolean }[];
  audit: { action: string; entity: string; when: string }[];
};

function mechanicIdOf(value: string): string {
  const next = value.trim();
  if (!/^[A-Za-z0-9-]{8,80}$/.test(next)) throw new Error("That mechanic is not valid.");
  return next;
}

async function isAdmin(userId: string): Promise<boolean> {
  const sql = await getSql();
  const rows = await sql<{ id: string }>`
    select id from users where id = ${userId} and role = 'ADMIN' and status = 'ACTIVE'
  `;
  return !!rows[0];
}

async function loadBoard(): Promise<AdminBoard> {
  const sql = await getSql();
  const counts = await sql<{ customers: number; mechanics: number; open_jobs: number; paid: number }>`
    select
      (select count(*)::int from customers) as customers,
      (select count(*)::int from mechanics) as mechanics,
      (select count(*)::int from bookings where status in ('PENDING', 'ACCEPTED', 'ON_THE_WAY', 'ARRIVED', 'IN_PROGRESS')) as open_jobs,
      (select coalesce(sum(amount), 0)::int from payments where status = 'SUCCESS') as paid
  `;
  const pending = await sql<{ id: string; name: string; workshop: string | null; mobile: string; licence: string | null }>`
    select m.id, coalesce(bu.name, 'Mechanic') as name, m.workshop_name as workshop, u.mobile, m.licence_number as licence
    from mechanics m
    join users u on u.id = m.user_id
    join "user" bu on bu.id = u.id
    where m.verification_status = 'PENDING'
    order by m.updated_at desc
    limit 20
  `;
  const jobs = await sql<{ reference: string; status: string; service: string; when: string }>`
    select b.public_ref as reference, b.status, s.name as service,
           to_char(b.created_at at time zone 'UTC', 'DD Mon HH24:MI') || ' UTC' as when
    from bookings b
    join service_categories s on s.id = b.service_id
    order by b.created_at desc
    limit 8
  `;
  const payments = await sql<{ reference: string; method: string; amount: number; status: string }>`
    select b.public_ref as reference, p.method, p.amount, p.status
    from payments p
    join bookings b on b.id = p.booking_id
    order by p.created_at desc
    limit 8
  `;
  const people = await sql<{ id: string; name: string; role: string; status: string; mobile: string }>`
    select u.id, coalesce(c.full_name, bu.name, u.email) as name, u.role, u.status, u.mobile
    from users u
    join "user" bu on bu.id = u.id
    left join customers c on c.user_id = u.id
    where u.role <> 'ADMIN'
    order by u.created_at desc
    limit 20
  `;
  const complaints = await sql<{ id: string; reference: string | null; body: string; status: string }>`
    select c.id, b.public_ref as reference, c.body, c.status
    from complaints c
    left join bookings b on b.id = c.booking_id
    order by c.created_at desc
    limit 12
  `;
  const categories = await sql<{ id: string; name: string; active: boolean }>`
    select id, name, active from service_categories order by sort_order
  `;
  const audit = await sql<{ action: string; entity: string; when: string }>`
    select action, entity, to_char(created_at at time zone 'UTC', 'DD Mon HH24:MI') || ' UTC' as when
    from audit_logs
    order by created_at desc
    limit 8
  `;
  const count = counts[0];
  return {
    ok: true,
    counts: {
      customers: Number(count?.customers ?? 0),
      mechanics: Number(count?.mechanics ?? 0),
      openJobs: Number(count?.open_jobs ?? 0),
      paidRupees: Number(count?.paid ?? 0),
    },
    pending: pending.map((row) => ({
      id: row.id,
      name: row.name,
      workshop: row.workshop || "No workshop name",
      mobile: row.mobile,
      licence: row.licence || "No licence number",
    })),
    jobs: jobs.map((row) => ({
      reference: row.reference,
      status: row.status,
      service: row.service,
      when: row.when,
    })),
    payments: payments.map((row) => ({
      reference: row.reference,
      method: row.method,
      amount: Number(row.amount),
      status: row.status,
    })),
    people: people.map((row) => ({
      id: row.id,
      name: row.name,
      role: row.role,
      status: row.status,
      mobile: row.mobile,
    })),
    complaints: complaints.map((row) => ({
      id: row.id,
      reference: row.reference || "No job",
      body: row.body,
      status: row.status,
    })),
    categories: categories.map((row) => ({ id: row.id, name: row.name, active: Boolean(row.active) })),
    audit: audit.map((row) => ({ action: row.action, entity: row.entity, when: row.when })),
  };
}

export const getAdminBoard = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<AdminBoard | { ok: false }> => {
    if (!(await isAdmin(context.userId))) return { ok: false };
    return loadBoard();
  });

export const decideVerification = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { mechanicId: string; decision: "APPROVED" | "REJECTED" }) => {
    if (input.decision !== "APPROVED" && input.decision !== "REJECTED") {
      throw new Error("Choose approve or reject.");
    }
    return { mechanicId: mechanicIdOf(input.mechanicId), decision: input.decision };
  })
  .handler(async ({ context, data }): Promise<AdminBoard | { ok: false }> => {
    if (!(await isAdmin(context.userId))) return { ok: false };
    const sql = await getSql();
    const updated = await sql<{ user_id: string }>`
      update mechanics
      set verification_status = ${data.decision}, updated_at = now()
      where id = ${data.mechanicId} and verification_status = 'PENDING'
      returning user_id
    `;
    if (!updated[0]) throw new Error("That profile is no longer waiting.");
    await writeAudit(context.userId, data.decision, "mechanic", data.mechanicId);
    await notifyUser(
      updated[0].user_id,
      "VERIFICATION",
      data.decision === "APPROVED" ? "Your workshop was approved." : "Your workshop was not approved.",
    );
    return loadBoard();
  });

function userIdOf(value: string): string {
  const next = value.trim();
  if (!/^[A-Za-z0-9-]{8,80}$/.test(next)) throw new Error("That account is not valid.");
  return next;
}

export const setAccountStatus = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { userId: string; status: "ACTIVE" | "SUSPENDED" }) => {
    if (input.status !== "ACTIVE" && input.status !== "SUSPENDED") throw new Error("Choose suspend or restore.");
    return { userId: userIdOf(input.userId), status: input.status };
  })
  .handler(async ({ context, data }): Promise<AdminBoard | { ok: false }> => {
    if (!(await isAdmin(context.userId))) return { ok: false };
    if (data.userId === context.userId) throw new Error("You cannot change your own account.");
    const sql = await getSql();
    const updated = await sql<{ id: string }>`
      update users
      set status = ${data.status}, updated_at = now()
      where id = ${data.userId} and role <> 'ADMIN'
      returning id
    `;
    if (!updated[0]) throw new Error("That account cannot be changed.");
    await writeAudit(context.userId, data.status === "SUSPENDED" ? "SUSPEND" : "RESTORE", "user", data.userId);
    await notifyUser(
      data.userId,
      "ACCOUNT",
      data.status === "SUSPENDED" ? "Your account is suspended." : "Your account is active again.",
    );
    return loadBoard();
  });

export const resolveComplaint = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((id: string) => userIdOf(id))
  .handler(async ({ context, data }): Promise<AdminBoard | { ok: false }> => {
    if (!(await isAdmin(context.userId))) return { ok: false };
    const sql = await getSql();
    const updated = await sql<{ id: string }>`
      update complaints set status = 'RESOLVED', updated_at = now()
      where id = ${data} and status = 'OPEN'
      returning id
    `;
    if (!updated[0]) throw new Error("That complaint is already closed.");
    await writeAudit(context.userId, "RESOLVE", "complaint", data);
    return loadBoard();
  });

export const setCategoryActive = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { id: string; active: boolean }) => {
    const id = input.id.trim();
    if (!/^[a-z0-9-]{3,40}$/.test(id)) throw new Error("That category is not valid.");
    return { id, active: input.active === true };
  })
  .handler(async ({ context, data }): Promise<AdminBoard | { ok: false }> => {
    if (!(await isAdmin(context.userId))) return { ok: false };
    const sql = await getSql();
    const updated = await sql<{ id: string }>`
      update service_categories set active = ${data.active} where id = ${data.id} returning id
    `;
    if (!updated[0]) throw new Error("That category was not found.");
    await writeAudit(context.userId, data.active ? "CATEGORY_ON" : "CATEGORY_OFF", "service", data.id);
    return loadBoard();
  });

