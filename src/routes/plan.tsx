import { createFileRoute } from "@tanstack/react-router";
import { PhaseOne } from "@/components/phase-one";

export const Route = createFileRoute("/plan")({ component: PhaseOne });
