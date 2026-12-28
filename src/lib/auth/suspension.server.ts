import { getSql } from "@/lib/db";

export async function assertActiveAccount(userId: string) {
  if (!userId || userId === "dev-user") return;
  const sql = await getSql();
  const rows = await sql<{ status: string }>`select status from users where id = ${userId}`;
  if (rows[0]?.status === "SUSPENDED") throw new Error("This account is suspended.");
}
