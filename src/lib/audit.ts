import { getSql } from "@/lib/db";

export async function writeAudit(actorId: string, action: string, entity: string, entityId: string) {
  const sql = await getSql();
  await sql`
    insert into audit_logs (actor_id, action, entity, entity_id)
    values (${actorId}, ${action}, ${entity}, ${entityId})
  `;
}
