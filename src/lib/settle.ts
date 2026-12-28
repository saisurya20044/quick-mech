import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";
import { assertCoords } from "@/lib/customer-input";
import { getSql } from "@/lib/db";
import { distanceKm } from "@/lib/dispatch-rules";
import { notifyParties, notifyUser } from "@/lib/notify";
import { canReview, canStartPayment, cleanBill, cleanStars, cleanUpi } from "@/lib/settle-rules";

const LIVE = ["ACCEPTED", "ON_THE_WAY", "ARRIVED", "IN_PROGRESS"];

export type FollowUp = {
  reference: string;
  status: string;
  bill: number | null;
  payment: "NONE" | "PENDING" | "SUCCESS";
  paymentMethod: string | null;
  paymentAmount: number | null;
  review: { stars: number; comment: string } | null;
  complaint: { body: string; status: string } | null;
  place: { lat: number; lng: number; line: string };
  pin: { lat: number; lng: number; when: string; distanceKm: number } | null;
  track: { lat: number; lng: number; when: string; distanceKm: number } | null;
  helper: { name: string; workshop: string; mobile: string; distanceKm: number } | null;
  role: "customer" | "mechanic";
};

export type InboxNote = {
  id: string;
  kind: string;
  body: string;
  when: string;
  unread: boolean;
};

type Owned = {
  bookingId: string;
  status: string;
  role: "customer" | "mechanic";
  mechanicId: string | null;
  jobLat: number;
  jobLng: number;
  bill: number | null;
};

function referenceOf(value: string): string {
  const next = value.trim().toUpperCase();
  if (!/^RR-[A-F0-9]{6}$/.test(next)) throw new Error("That request reference is not valid.");
  return next;
}

async function owned(userId: string, reference: string): Promise<Owned | null> {
  const sql = await getSql();
  const rows = await sql<{
    booking_id: string;
    status: string;
    mechanic_id: string | null;
    lat: number;
    lng: number;
    estimate_amount: number | null;
    customer_user: string;
    mechanic_user: string | null;
  }>`
    select b.id as booking_id, b.status, b.mechanic_id, b.lat, b.lng, b.estimate_amount,
           c.user_id as customer_user, m.user_id as mechanic_user
    from bookings b
    join customers c on c.id = b.customer_id
    left join mechanics m on m.id = b.mechanic_id
    where b.public_ref = ${reference}
  `;
  const row = rows[0];
  if (!row) return null;
  if (row.customer_user === userId) {
    return {
      bookingId: row.booking_id,
      status: row.status,
      role: "customer",
      mechanicId: row.mechanic_id,
      jobLat: Number(row.lat),
      jobLng: Number(row.lng),
      bill: row.estimate_amount == null ? null : Number(row.estimate_amount),
    };
  }
  if (row.mechanic_user === userId) {
    return {
      bookingId: row.booking_id,
      status: row.status,
      role: "mechanic",
      mechanicId: row.mechanic_id,
      jobLat: Number(row.lat),
      jobLng: Number(row.lng),
      bill: row.estimate_amount == null ? null : Number(row.estimate_amount),
    };
  }
  return null;
}

async function loadFollowUp(userId: string, reference: string): Promise<FollowUp | null> {
  const job = await owned(userId, reference);
  if (!job) return null;
  const sql = await getSql();
  const pays = await sql<{ status: string; method: string; amount: number }>`
    select status, method, amount from payments where booking_id = ${job.bookingId} order by created_at desc limit 1
  `;
  const reviews = await sql<{ stars: number; comment: string | null }>`
    select stars, comment from reviews where booking_id = ${job.bookingId}
  `;
  const complaints = await sql<{ body: string; status: string }>`
    select body, status from complaints where booking_id = ${job.bookingId} order by created_at desc limit 1
  `;
  const places = job.mechanicId
    ? await sql<{ lat: number; lng: number; when: string }>`
        select lat, lng, to_char(recorded_at at time zone 'UTC', 'DD Mon HH24:MI') || ' UTC' as when
        from mechanic_locations
        where mechanic_id = ${job.mechanicId}
        order by recorded_at desc
        limit 1
      `
    : [];
  const details = await sql<{ address: string; name: string | null; workshop: string | null; mobile: string | null }>`
    select b.address, bu.name, m.workshop_name as workshop, u.mobile
    from bookings b
    left join mechanics m on m.id = b.mechanic_id
    left join users u on u.id = m.user_id
    left join "user" bu on bu.id = m.user_id
    where b.id = ${job.bookingId}
  `;
  const detail = details[0];
  const pay = pays[0];
  const review = reviews[0];
  const complaint = complaints[0];
  const place = places[0];
  const payment = pay?.status === "SUCCESS" ? "SUCCESS" : pay?.status === "PENDING" ? "PENDING" : "NONE";
  const pin = place
    ? {
        lat: Number(place.lat),
        lng: Number(place.lng),
        when: place.when,
        distanceKm: Math.round(distanceKm(job.jobLat, job.jobLng, Number(place.lat), Number(place.lng)) * 10) / 10,
      }
    : null;
  return {
    reference,
    status: job.status,
    bill: job.bill,
    payment,
    paymentMethod: pay?.method ?? null,
    paymentAmount: pay ? Number(pay.amount) : null,
    review: review ? { stars: Number(review.stars), comment: review.comment ?? "" } : null,
    complaint: complaint ? { body: complaint.body, status: complaint.status } : null,
    place: { lat: job.jobLat, lng: job.jobLng, line: detail?.address ?? "" },
    pin,
    track: pin && LIVE.includes(job.status) ? pin : null,
    helper:
      pin && detail?.name
        ? {
            name: detail.name,
            workshop: detail.workshop ?? "",
            mobile: detail.mobile ?? "",
            distanceKm: pin.distanceKm,
          }
        : null,
    role: job.role,
  };
}

export const getFollowUp = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((reference: string) => referenceOf(reference))
  .handler(async ({ context, data }) => loadFollowUp(context.userId, data));

async function loadInbox(userId: string): Promise<InboxNote[]> {
  const sql = await getSql();
  const rows = await sql<{ id: string; kind: string; body: string; when: string; unread: boolean }>`
    select id, kind, body,
           to_char(created_at at time zone 'UTC', 'DD Mon HH24:MI') || ' UTC' as when,
           read_at is null as unread
    from notifications
    where user_id = ${userId}
    order by created_at desc
    limit 20
  `;
  return rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    body: row.body,
    when: row.when,
    unread: Boolean(row.unread),
  }));
}

export const getInbox = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => loadInbox(context.userId));

export const markInboxRead = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const sql = await getSql();
    await sql`
      update notifications set read_at = now()
      where user_id = ${context.userId} and read_at is null
    `;
    return loadInbox(context.userId);
  });

export const sendPosition = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { reference: string; lat: number; lng: number }) => {
    assertCoords(input.lat, input.lng);
    return { reference: referenceOf(input.reference), lat: input.lat, lng: input.lng };
  })
  .handler(async ({ context, data }) => {
    const job = await owned(context.userId, data.reference);
    if (!job || job.role !== "mechanic" || !job.mechanicId) throw new Error("Only the assigned mechanic can send a position.");
    if (!LIVE.includes(job.status)) throw new Error("Position updates stop when the job is finished.");
    const sql = await getSql();
    await sql`
      insert into mechanic_locations (mechanic_id, lat, lng) values (${job.mechanicId}, ${data.lat}, ${data.lng})
    `;
    return loadFollowUp(context.userId, data.reference);
  });

export const setBill = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { reference: string; amount: number }) => ({
    reference: referenceOf(input.reference),
    amount: cleanBill(input.amount),
  }))
  .handler(async ({ context, data }) => {
    const job = await owned(context.userId, data.reference);
    if (!job || job.role !== "mechanic") throw new Error("Only the mechanic can set the bill.");
    if (job.status !== "COMPLETED") throw new Error("Set the bill after the repair is finished.");
    const current = await loadFollowUp(context.userId, data.reference);
    if (current?.payment === "SUCCESS") throw new Error("This bill is already paid.");
    const sql = await getSql();
    await sql`
      update bookings set estimate_amount = ${data.amount}, updated_at = now()
      where id = ${job.bookingId} and mechanic_id = ${job.mechanicId}
    `;
    await notifyParties(data.reference, "customer", "BILL", `${data.reference} bill is ₹${data.amount}.`);
    return loadFollowUp(context.userId, data.reference);
  });

export const startPayment = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { reference: string; method: "CASH" | "UPI"; upiRef: string }) => {
    const reference = referenceOf(input.reference);
    if (input.method !== "CASH" && input.method !== "UPI") throw new Error("Choose cash or UPI.");
    return {
      reference,
      method: input.method,
      upiRef: input.method === "UPI" ? cleanUpi(input.upiRef) : "",
    };
  })
  .handler(async ({ context, data }) => {
    const job = await owned(context.userId, data.reference);
    if (!job || job.role !== "customer") throw new Error("Only the rider can pay.");
    const current = await loadFollowUp(context.userId, data.reference);
    if (!current || !canStartPayment(current.status, current.payment)) {
      throw new Error("This request is not ready to pay.");
    }
    if (current.bill == null) throw new Error("The mechanic has not set the bill yet.");
    const sql = await getSql();
    const key = data.method === "CASH" ? `CASH-${data.reference}` : `UPI-${data.reference}-${data.upiRef}`;
    await sql`
      insert into payments (booking_id, method, amount, status, provider_order_id)
      values (${job.bookingId}, ${data.method}, ${current.bill}, 'PENDING', ${key})
    `;
    const detail = data.method === "CASH" ? "cash" : `UPI ${data.upiRef}`;
    await notifyParties(data.reference, "mechanic", "PAYMENT", `${data.reference} is waiting for you to confirm ${detail}.`);
    return loadFollowUp(context.userId, data.reference);
  });

export const confirmPayment = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((reference: string) => referenceOf(reference))
  .handler(async ({ context, data }) => {
    const job = await owned(context.userId, data);
    if (!job || job.role !== "mechanic") throw new Error("Only the mechanic can confirm payment.");
    const sql = await getSql();
    const updated = await sql<{ id: string }>`
      update payments
      set status = 'SUCCESS', updated_at = now()
      where booking_id = ${job.bookingId} and status = 'PENDING'
      returning id
    `;
    if (!updated[0]) throw new Error("There is no payment waiting to confirm.");
    await notifyParties(data, "customer", "PAYMENT", `${data} is marked paid.`);
    return loadFollowUp(context.userId, data);
  });

export const leaveReview = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { reference: string; stars: number; comment: string }) => ({
    reference: referenceOf(input.reference),
    stars: cleanStars(input.stars),
    comment: input.comment.trim().slice(0, 280),
  }))
  .handler(async ({ context, data }) => {
    const job = await owned(context.userId, data.reference);
    if (!job || job.role !== "customer" || !job.mechanicId) throw new Error("Only the rider can review this job.");
    const current = await loadFollowUp(context.userId, data.reference);
    if (!current || !canReview(current.payment, !!current.review)) {
      throw new Error("Review the job after the payment is confirmed.");
    }
    const sql = await getSql();
    const customer = await sql<{ id: string }>`
      select id from customers where user_id = ${context.userId}
    `;
    if (!customer[0]) throw new Error("Only the rider can review this job.");
    await sql`
      insert into reviews (booking_id, customer_id, mechanic_id, stars, comment)
      values (${job.bookingId}, ${customer[0].id}, ${job.mechanicId}, ${data.stars}, ${data.comment || null})
    `;
    await sql`
      update mechanics
      set rating_avg = round((rating_avg * rating_count + ${data.stars}) / (rating_count + 1), 2),
          rating_count = rating_count + 1,
          updated_at = now()
      where id = ${job.mechanicId}
    `;
    const mechanicUser = (
      await sql<{ user_id: string }>`select user_id from mechanics where id = ${job.mechanicId}`
    )[0]?.user_id;
    if (mechanicUser) {
      await notifyUser(mechanicUser, "REVIEW", `${data.reference} was rated ${data.stars} stars.`);
    }
    return loadFollowUp(context.userId, data.reference);
  });

export const fileComplaint = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { reference: string; body: string }) => {
    const body = input.body.trim().replace(/\s+/g, " ");
    if (body.length < 10 || body.length > 500) throw new Error("Describe the problem in 10 to 500 characters.");
    return { reference: referenceOf(input.reference), body };
  })
  .handler(async ({ context, data }) => {
    const job = await owned(context.userId, data.reference);
    if (!job || job.role !== "customer") throw new Error("Only the rider can complain about this job.");
    if (job.status !== "COMPLETED") throw new Error("Complain after the job is finished.");
    const current = await loadFollowUp(context.userId, data.reference);
    if (current?.complaint) throw new Error("This job already has a complaint.");
    const sql = await getSql();
    const customer = await sql<{ id: string }>`select id from customers where user_id = ${context.userId}`;
    if (!customer[0]) throw new Error("Only the rider can complain about this job.");
    await sql`
      insert into complaints (customer_id, booking_id, body)
      values (${customer[0].id}, ${job.bookingId}, ${data.body})
    `;
    const admins = await sql<{ id: string }>`select id from users where role = 'ADMIN' and status = 'ACTIVE'`;
    for (const admin of admins) {
      await notifyUser(admin.id, "COMPLAINT", `${data.reference} has a complaint.`);
    }
    return loadFollowUp(context.userId, data.reference);
  });
