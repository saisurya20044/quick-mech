import { getSql } from "@/lib/db";

export async function notifyUser(userId: string, kind: string, body: string) {
  const sql = await getSql();
  await sql`
    insert into notifications (user_id, kind, body) values (${userId}, ${kind}, ${body})
  `;
}

export async function notifyParties(
  reference: string,
  who: "customer" | "mechanic",
  kind: string,
  body: string,
) {
  const sql = await getSql();
  const rows = await sql<{ customer_user: string; mechanic_user: string | null }>`
    select c.user_id as customer_user, m.user_id as mechanic_user
    from bookings b
    join customers c on c.id = b.customer_id
    left join mechanics m on m.id = b.mechanic_id
    where b.public_ref = ${reference}
  `;
  const row = rows[0];
  if (!row) return;
  const userId = who === "customer" ? row.customer_user : row.mechanic_user;
  if (userId) await notifyUser(userId, kind, body);
}
