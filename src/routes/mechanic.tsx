import { createFileRoute } from "@tanstack/react-router";
import { MechanicDesk } from "@/components/mechanic-desk";

export const Route = createFileRoute("/mechanic")({ component: MechanicDesk });
