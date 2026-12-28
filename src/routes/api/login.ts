import { createFileRoute } from "@tanstack/react-router";
import { auth } from "@/lib/auth/server";
import { getSql } from "@/lib/db";

const denied = () =>
  Response.json({ message: "Wrong email, mobile, or password." }, { status: 401 });

export const Route = createFileRoute("/api/login")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: { identifier?: string; password?: string };
        try {
          body = (await request.json()) as { identifier?: string; password?: string };
        } catch {
          return Response.json({ message: "Enter your email or mobile and a password." }, { status: 400 });
        }
        const identifier = (body.identifier ?? "").trim();
        const password = body.password ?? "";
        if (!identifier || password.length < 8) return denied();

        let email = identifier.toLowerCase();
        if (!identifier.includes("@")) {
          const mobile = identifier.replace(/[\s-]/g, "");
          const sql = await getSql();
          const rows = await sql<{ email: string }>`
            select email from users where mobile = ${mobile} limit 1
          `;
          email = rows[0]?.email ?? "";
        }
        if (!email) return denied();

        const sql = await getSql();
        const status = await sql<{ status: string }>`
          select status from users where email = ${email} limit 1
        `;
        if (status[0]?.status === "SUSPENDED") {
          return Response.json({ message: "This account is suspended." }, { status: 403 });
        }

        try {
          const res = await auth.api.signInEmail({
            body: { email, password },
            headers: request.headers,
            asResponse: true,
          });
          if (!res.ok) return denied();
          return res;
        } catch {
          return denied();
        }
      },
    },
  },
});
