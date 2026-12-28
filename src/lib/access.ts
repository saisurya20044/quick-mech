export type Role = "CUSTOMER" | "MECHANIC" | "ADMIN";
export type Desk = "customer" | "mechanic" | "admin";

export function canOpenDesk(role: Role | null, desk: Desk): boolean {
  if (role === "ADMIN") return desk === "admin";
  if (role === "CUSTOMER") return desk === "customer";
  if (role === "MECHANIC") return desk === "mechanic";
  return false;
}
