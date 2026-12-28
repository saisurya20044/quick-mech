# RoadResQ

Roadside help for bikes and scooters. A rider opens one request. An approved mechanic inside their own radius accepts it. The rider watches the pin, pays cash or UPI after the mechanic confirms it, and can leave one review or one complaint.

## Roles

- **Rider** — profile, bikes, saved places, a request, tracking, payment, review, complaint.
- **Mechanic** — workshop profile, categories, online location, accept or pass, status steps, bill, confirm payment.
- **Administrator** — one account only. Approves workshops, suspends accounts, hides a repair category, resolves complaints. The first signed-in profile can take the role only while none exists.

A sign-in opens only its own desk. Suspending an account blocks sign-in and every signed-in action.

## What is not included

Card checkout is not connected, so a job cannot be marked paid that way. Cash and UPI stay pending until the mechanic confirms they received the money.

## Notes for the build

The running app keeps each person's rows behind their sign-in. The Build notes page lists the planned REST shape. The position map draws the bike and the mechanic. It does not draw streets.
