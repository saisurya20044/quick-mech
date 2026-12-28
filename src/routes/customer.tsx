import { createFileRoute } from "@tanstack/react-router";
import { CustomerDesk } from "@/components/customer-desk";

export const Route = createFileRoute("/customer")({ component: CustomerDesk });
