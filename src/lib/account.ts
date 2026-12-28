import { createServerFn } from "@tanstack/react-start";
import { writeAudit } from "@/lib/audit";
import { authMiddleware } from "@/lib/auth/middleware";
import { getSql } from "@/lib/db";
import { canOpenDesk, type Role } from "@/lib/access";

export type AccountProfile = {
  role: Role;
  email: string;
  mobile: string;
  fullName: string;
  status: string;
  verificationStatus: string | null;
};

export type AccountDesk = {
  profile: AccountProfile | null;
  customer: "allowed" | "denied";
  mechanic: "allowed" | "denied";
  admin: "allowed" | "denied";
  adminOpen: boolean;
};

type ProfileInput = {
  fullName: string;
  mobile: string;
  role: "CUSTOMER" | "MECHANIC";
};

function cleanProfile(input: ProfileInput): ProfileInput {
  const fullName = input.fullName.trim().replace(/\s+/g, " ");
  const mobile = input.mobile.replace(/[\s-]/g, "");
  if (fullName.length < 2 || fullName.length > 80) {
    throw new Error("Enter your full name.");
  }
  if (!/^\+?[0-9]{10,15}$/.test(mobile)) {
    throw new Error("Enter a valid mobile number.");
  }
  if (input.role !== "CUSTOMER" && input.role !== "MECHANIC") {
    throw new Error("Choose customer or mechanic.");
  }
  return { fullName, mobile, role: input.role };
}

async function loadProfile(userId: string): Promise<AccountProfile | null> {
  const sql = await getSql();
  const rows = await sql<{
    role: Role;
    email: string;
    mobile: string;
    status: string;
    full_name: string | null;
    verification_status: string | null;
  }>`
    select u.role, u.email, u.mobile, u.status,
           coalesce(c.full_name, bu.name) as full_name,
           m.verification_status
    from users u
    join "user" bu on bu.id = u.id
    left join customers c on c.user_id = u.id
    left join mechanics m on m.user_id = u.id
    where u.id = ${userId}
  `;
  const row = rows[0];
  if (!row) return null;
  return {
    role: row.role,
    email: row.email,
    mobile: row.mobile,
    fullName: row.full_name ?? "",
    status: row.status,
    verificationStatus: row.verification_status,
  };
}

async function loadDesk(userId: string): Promise<AccountDesk> {
  const profile = await loadProfile(userId);
  const sql = await getSql();
  const rows = await sql<{ n: number }>`select count(*)::int as n from users where role = 'ADMIN'`;
  const role = profile?.role ?? null;
  return {
    profile,
    customer: canOpenDesk(role, "customer") ? "allowed" : "denied",
    mechanic: canOpenDesk(role, "mechanic") ? "allowed" : "denied",
    admin: canOpenDesk(role, "admin") ? "allowed" : "denied",
    adminOpen: Number(rows[0]?.n ?? 0) === 0,
  };
}

export const getAccount = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<AccountDesk> => {
    return loadDesk(context.userId);
  });

export const saveProfile = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: ProfileInput) => cleanProfile(input))
  .handler(async ({ context, data }): Promise<AccountDesk> => {
    const sql = await getSql();
    const existing = await loadProfile(context.userId);
    if (existing) return loadDesk(context.userId);

    const identity = await sql<{ email: string }>`
      select email from "user" where id = ${context.userId}
    `;
    const email = identity[0]?.email;
    if (!email) throw new Error("Sign in again, then finish your profile.");

    const taken = await sql<{ id: string }>`
      select id from users where mobile = ${data.mobile} limit 1
    `;
    if (taken.length > 0) throw new Error("That mobile number is already registered.");

    await sql`
      insert into users (id, role, email, mobile)
      values (${context.userId}, ${data.role}, ${email}, ${data.mobile})
    `;
    if (data.role === "CUSTOMER") {
      await sql`
        insert into customers (user_id, full_name)
        values (${context.userId}, ${data.fullName})
      `;
    } else {
      await sql`
        insert into mechanics (user_id) values (${context.userId})
      `;
    }
    return loadDesk(context.userId);
  });

export const claimFirstAdmin = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<AccountDesk> => {
    const sql = await getSql();
    const existing = await loadProfile(context.userId);
    if (!existing) throw new Error("Finish your profile before becoming the administrator.");
    if (existing.status === "SUSPENDED") throw new Error("This account is suspended.");
    const updated = await sql<{ id: string }>`
      update users
      set role = 'ADMIN', updated_at = now()
      where id = ${context.userId}
        and role <> 'ADMIN'
        and status = 'ACTIVE'
        and not exists (select 1 from users other where other.role = 'ADMIN')
      returning id
    `;
    if (!updated[0]) throw new Error("An administrator is already assigned.");
    await writeAudit(context.userId, "BOOTSTRAP", "user", context.userId);
    return loadDesk(context.userId);
  });
