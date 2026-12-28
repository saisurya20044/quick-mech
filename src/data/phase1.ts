export type SectionId =
  | "foundation"
  | "brief"
  | "requirements"
  | "architecture"
  | "data"
  | "actors"
  | "lifecycle"
  | "api"
  | "structure"
  | "roadmap";

export const sections: { id: SectionId; label: string; kicker: string }[] = [
  { id: "foundation", label: "Foundation", kicker: "Phase 2" },
  { id: "brief", label: "Brief", kicker: "Approved plan" },
  { id: "requirements", label: "Requirements", kicker: "Functional and non-functional" },
  { id: "architecture", label: "Architecture", kicker: "System shape" },
  { id: "data", label: "Data model", kicker: "Entities and rules" },
  { id: "actors", label: "Use cases", kicker: "Who does what" },
  { id: "lifecycle", label: "Booking", kicker: "Status lifecycle" },
  { id: "api", label: "API", kicker: "REST contracts" },
  { id: "structure", label: "Structure", kicker: "Folders" },
  { id: "roadmap", label: "Roadmap", kicker: "Phases 1–10" },
];

export const scenario = [
  "The app reads the rider’s location.",
  "They pick the vehicle and the fault.",
  "Nearby verified mechanics are ranked.",
  "They request one mechanic.",
  "The mechanic accepts before the request expires.",
  "The rider tracks the journey.",
  "The mechanic repairs and completes the job.",
  "The rider pays and leaves one review.",
];

export const customerNeeds = [
  "Create an account and sign in",
  "Update personal information",
  "Register multiple vehicles",
  "Detect GPS or adjust the pin and address",
  "Choose a repair category and describe the fault",
  "Attach an optional photo",
  "Compare nearby mechanics, ratings, and arrival times",
  "Request a mechanic and see the confirmation",
  "Track arrival and contact the mechanic when allowed",
  "Cancel only while the booking is still eligible",
  "Review history, pay, and open a receipt",
  "Rate the job once, raise a complaint, save addresses",
];

export const mechanicNeeds = [
  "Register a professional profile",
  "Submit identity documents for admin review",
  "Add workshop details when they have one",
  "Choose categories, visit charge, and coverage radius",
  "Go online and share location only while online",
  "See nearby requests with the problem, distance, and estimate",
  "Accept or reject before the request expires",
  "Open navigation, call, and move the job through valid statuses",
  "See customer contact only on an assigned booking",
  "Review completed jobs, earnings, and ratings",
];

export const adminNeeds = [
  "Sign in to a separate administrator surface",
  "Read platform counts, payment volume, and revenue",
  "Manage customers and mechanics",
  "Approve or reject verification; suspend accounts",
  "Watch every booking, including jobs in progress",
  "Manage service categories and platform commission",
  "Handle complaints, reviews, and reports",
  "Inspect payments and export analytics",
  "Keep an audit log of administrative actions",
];

export const services = [
  "Bike not starting",
  "Battery failure",
  "Tyre puncture",
  "Chain loose or broken",
  "Brake problems",
  "Clutch problems",
  "Engine-related problems",
  "Fuel delivery",
  "Electrical problems",
  "General roadside repair",
];

export const nonFunctional = [
  {
    title: "Security",
    body: "JWT with Spring Security, BCrypt passwords, role checks on every protected route, validation, parameterized queries, CORS, rate limits, and secrets only in the environment.",
  },
  {
    title: "Assignment integrity",
    body: "Accepting a job is atomic. One mechanic cannot hold conflicting active jobs, and two riders cannot reserve the same mechanic.",
  },
  {
    title: "Location privacy",
    body: "Search returns distance, rating, services, and visit charge — not documents or private contact details. Location is collected only for the job.",
  },
  {
    title: "Realtime with a fallback",
    body: "Booking status and position updates travel over an authenticated WebSocket. Polling covers a dropped connection.",
  },
  {
    title: "Payments",
    body: "Cash, UPI simulation, and Razorpay test mode. The server verifies success. Early builds label simulated payment clearly.",
  },
  {
    title: "Fit for an emergency",
    body: "The booking path is mobile-first, readable in a few seconds, with skeletons, empty states, and errors that say what failed.",
  },
];

export const layers = [
  {
    name: "React client",
    detail: "Public, customer, mechanic, and admin pages. Protected routes by role. API calls live in a client, not in the view.",
  },
  {
    name: "Edge",
    detail: "REST under /api and a STOMP WebSocket for status and location. SockJS only if a browser needs it.",
  },
  {
    name: "Controllers",
    detail: "HTTP, bean validation, and response mapping. No business rules here.",
  },
  {
    name: "Services",
    detail: "Auth, nearby search, booking assignment, payments, reviews, and notifications. Transactions live here.",
  },
  {
    name: "Persistence",
    detail: "Spring Data JPA repositories over PostgreSQL. Schema changes ship as Flyway migrations, not Hibernate auto-ddl.",
  },
];

export const searchSteps = [
  "Input: latitude, longitude, repair category, and a radius of 3, 5, or 10 km.",
  "Keep mechanics who are approved, online, cover that category, and have a fresh location inside their own radius.",
  "Rank them with the Haversine distance. PostGIS can replace it later without changing the contract.",
  "Return id, name, rating, distance, ETA, services, and visit charge. Say clearly when nobody is available.",
];

export type Entity = {
  id: string;
  name: string;
  purpose: string;
  fields: [string, string][];
  relates: string[];
};

export const entities: Entity[] = [
  {
    id: "users",
    name: "users",
    purpose: "One login record for every customer, mechanic, and administrator.",
    fields: [
      ["id", "primary key"],
      ["role", "CUSTOMER, MECHANIC, or ADMIN"],
      ["email", "unique"],
      ["mobile", "unique"],
      ["password_hash", "never stored in plain text"],
      ["status", "active or suspended"],
      ["created_at / updated_at", "timestamps"],
    ],
    relates: ["customers", "mechanics", "notifications", "audit_logs"],
  },
  {
    id: "customers",
    name: "customers",
    purpose: "Profile for the person requesting help.",
    fields: [
      ["id", "primary key"],
      ["user_id", "unique, foreign key"],
      ["full_name", "required"],
    ],
    relates: ["users", "vehicles", "bookings", "addresses", "complaints", "reviews"],
  },
  {
    id: "mechanics",
    name: "mechanics",
    purpose: "A technician who can go online only after approval.",
    fields: [
      ["id", "primary key"],
      ["user_id", "unique, foreign key"],
      ["verification_status", "NOT_SUBMITTED, PENDING, APPROVED, REJECTED"],
      ["online", "boolean"],
      ["coverage_radius_km", "service area"],
      ["visit_charge", "shown before booking"],
      ["experience_years", "profile"],
      ["workshop_name", "optional"],
      ["rating_avg", "derived from reviews"],
    ],
    relates: ["users", "mechanic_services", "mechanic_locations", "bookings", "reviews"],
  },
  {
    id: "vehicles",
    name: "vehicles",
    purpose: "Motorcycles and scooters owned by a customer.",
    fields: [
      ["id", "primary key"],
      ["customer_id", "foreign key"],
      ["type", "motorcycle or scooter"],
      ["manufacturer / model", "required"],
      ["registration_number", "unique"],
      ["fuel_type", "required"],
    ],
    relates: ["customers", "bookings"],
  },
  {
    id: "service_categories",
    name: "service_categories",
    purpose: "The ten repair types, managed by an administrator.",
    fields: [
      ["id", "primary key"],
      ["name", "unique"],
      ["description", "shown on the card"],
      ["duration_min", "estimate, not a promise"],
      ["price_min / price_max", "indicative only"],
      ["active", "availability"],
    ],
    relates: ["mechanic_services", "bookings"],
  },
  {
    id: "mechanic_services",
    name: "mechanic_services",
    purpose: "Which approved categories a mechanic actually offers.",
    fields: [
      ["mechanic_id", "foreign key, composite key"],
      ["service_id", "foreign key, composite key"],
    ],
    relates: ["mechanics", "service_categories"],
  },
  {
    id: "bookings",
    name: "bookings",
    purpose: "One request from one customer. A mechanic is attached only after accept.",
    fields: [
      ["id", "primary key"],
      ["public_ref", "UUID, unique, shown to people"],
      ["customer_id", "foreign key, required"],
      ["vehicle_id", "foreign key"],
      ["service_id", "foreign key"],
      ["mechanic_id", "nullable until accepted"],
      ["status", "see booking lifecycle"],
      ["problem_text", "rider’s description"],
      ["photo_url", "optional"],
      ["lat / lng / address", "job location"],
      ["estimate_amount", "not a guaranteed bill"],
      ["expires_at", "pending requests time out"],
    ],
    relates: ["customers", "vehicles", "service_categories", "mechanics", "payments", "reviews", "complaints"],
  },
  {
    id: "mechanic_locations",
    name: "mechanic_locations",
    purpose: "Recent positions used for search and live tracking.",
    fields: [
      ["id", "primary key"],
      ["mechanic_id", "foreign key, indexed"],
      ["lat / lng", "required"],
      ["recorded_at", "stale points are ignored"],
    ],
    relates: ["mechanics"],
  },
  {
    id: "payments",
    name: "payments",
    purpose: "Money for a booking. The server, not the browser, marks success.",
    fields: [
      ["id", "primary key"],
      ["booking_id", "foreign key"],
      ["method", "CASH, UPI, or RAZORPAY"],
      ["amount", "agreed total"],
      ["status", "CREATED, PENDING, SUCCESS, FAILED, REFUNDED"],
      ["provider_order_id", "idempotency key"],
    ],
    relates: ["bookings"],
  },
  {
    id: "reviews",
    name: "reviews",
    purpose: "One review per completed booking.",
    fields: [
      ["id", "primary key"],
      ["booking_id", "unique"],
      ["customer_id / mechanic_id", "foreign keys"],
      ["stars", "1 to 5"],
      ["comment", "optional"],
    ],
    relates: ["bookings", "customers", "mechanics"],
  },
  {
    id: "notifications",
    name: "notifications",
    purpose: "Request, accept, journey, arrival, repair, and cancel events.",
    fields: [
      ["id", "primary key"],
      ["user_id", "foreign key"],
      ["kind", "event name"],
      ["read_at", "nullable"],
    ],
    relates: ["users"],
  },
  {
    id: "complaints",
    name: "complaints",
    purpose: "A customer issue an administrator can review.",
    fields: [
      ["id", "primary key"],
      ["customer_id", "foreign key"],
      ["booking_id", "optional"],
      ["body", "required"],
      ["status", "open or resolved"],
    ],
    relates: ["customers", "bookings"],
  },
  {
    id: "addresses",
    name: "addresses",
    purpose: "Saved places so a repeat rider can skip the map.",
    fields: [
      ["id", "primary key"],
      ["customer_id", "foreign key"],
      ["label", "home, work, other"],
      ["line / lat / lng", "required"],
    ],
    relates: ["customers"],
  },
  {
    id: "audit_logs",
    name: "audit_logs",
    purpose: "Who changed verification, suspension, commission, or a category.",
    fields: [
      ["id", "primary key"],
      ["actor_id", "administrator user"],
      ["action", "what changed"],
      ["entity / entity_id", "target"],
      ["created_at", "immutable"],
    ],
    relates: ["users"],
  },
];

export const rules = [
  "A customer has many vehicles and many bookings.",
  "A booking has one customer. The mechanic is null until someone accepts.",
  "A mechanic offers many categories and, over time, many bookings.",
  "A completed booking has at most one review and one or more payment rows.",
  "Public booking references are UUIDs. Internal keys stay internal.",
  "Indexes cover email, public reference, booking status, and the latest mechanic location.",
];

export const actors: { name: string; cases: string[] }[] = [
  {
    name: "Customer",
    cases: [
      "Register and sign in",
      "Save a vehicle and an address",
      "Request help at a location",
      "Track, contact, or cancel",
      "Pay, review, or complain",
    ],
  },
  {
    name: "Mechanic",
    cases: [
      "Submit a profile and documents",
      "Go online inside a radius",
      "Accept or reject a request",
      "Advance a legal status",
      "Read earnings and reviews",
    ],
  },
  {
    name: "Administrator",
    cases: [
      "Approve or reject a mechanic",
      "Suspend an account",
      "Edit categories and commission",
      "Watch bookings and payments",
      "Close a complaint and export a report",
    ],
  },
  {
    name: "System",
    cases: [
      "Expire an unanswered request",
      "Rank mechanics by distance",
      "Push a status notification",
      "Verify a payment with the provider",
    ],
  },
];

export const statuses: { name: string; note: string; tone: "wait" | "live" | "end" | "stop" }[] = [
  { name: "PENDING", note: "Waiting for a mechanic. Can expire or be cancelled.", tone: "wait" },
  { name: "ACCEPTED", note: "One mechanic owns the job. Tracking starts.", tone: "live" },
  { name: "ON_THE_WAY", note: "Position updates while they travel.", tone: "live" },
  { name: "ARRIVED", note: "They are at the pin.", tone: "live" },
  { name: "IN_PROGRESS", note: "Repair has started.", tone: "live" },
  { name: "COMPLETED", note: "Ready for payment and a single review.", tone: "end" },
  { name: "REJECTED", note: "The mechanic declined. Terminal.", tone: "stop" },
  { name: "CANCELLED", note: "The rider cancelled while it was still allowed. Terminal.", tone: "stop" },
];

export const transitions = [
  "PENDING → ACCEPTED, REJECTED, or CANCELLED. Unanswered requests expire.",
  "ACCEPTED → ON_THE_WAY or CANCELLED, if cancellation is still eligible.",
  "ON_THE_WAY → ARRIVED",
  "ARRIVED → IN_PROGRESS",
  "IN_PROGRESS → COMPLETED",
  "The server rejects any other jump, including a second accept.",
];

export const concurrency = [
  "Acceptance runs in one transaction with a row lock on the booking and a lock on the mechanic’s active job.",
  "If the mechanic already has an active job, accept fails with a conflict.",
  "If another rider already won that mechanic, the second accept fails.",
  "A mechanic only reads customer contact after the booking is theirs.",
];

export type ApiGroup = { name: string; role: string; calls: { method: string; path: string; does: string }[] };

export const apis: ApiGroup[] = [
  {
    name: "Authentication",
    role: "Public, then the session",
    calls: [
      { method: "POST", path: "/api/auth/register", does: "Create a customer account" },
      { method: "POST", path: "/api/auth/login", does: "Issue a JWT; prefer an HttpOnly cookie" },
      { method: "POST", path: "/api/auth/logout", does: "End the session" },
      { method: "POST", path: "/api/auth/refresh", does: "Rotate the token" },
      { method: "GET", path: "/api/auth/me", does: "Return the signed-in identity and role" },
    ],
  },
  {
    name: "Customer",
    role: "Customer",
    calls: [
      { method: "GET", path: "/api/customers/profile", does: "Read the profile" },
      { method: "PUT", path: "/api/customers/profile", does: "Update personal information" },
      { method: "POST", path: "/api/customers/vehicles", does: "Register a vehicle" },
      { method: "GET", path: "/api/customers/vehicles", does: "List saved vehicles" },
      { method: "PUT", path: "/api/customers/vehicles/{id}", does: "Edit one vehicle" },
      { method: "DELETE", path: "/api/customers/vehicles/{id}", does: "Remove a vehicle" },
    ],
  },
  {
    name: "Services",
    role: "Signed in",
    calls: [
      { method: "GET", path: "/api/services", does: "List active repair categories" },
      { method: "GET", path: "/api/services/{id}", does: "Read one category" },
    ],
  },
  {
    name: "Mechanics",
    role: "Mechanic, plus nearby search",
    calls: [
      { method: "POST", path: "/api/mechanics/register", does: "Open a mechanic profile" },
      { method: "GET", path: "/api/mechanics/profile", does: "Read own profile" },
      { method: "PUT", path: "/api/mechanics/profile", does: "Edit profile, radius, and charge" },
      { method: "PATCH", path: "/api/mechanics/availability", does: "Go online or offline" },
      { method: "POST", path: "/api/mechanics/location", does: "Store a fresh position" },
      { method: "GET", path: "/api/mechanics/nearby", does: "Search by lat, lng, category, radius" },
      { method: "GET", path: "/api/mechanics/bookings", does: "List requests and jobs for this mechanic" },
    ],
  },
  {
    name: "Bookings",
    role: "Customer or assigned mechanic",
    calls: [
      { method: "POST", path: "/api/bookings", does: "Create a request and a public reference" },
      { method: "GET", path: "/api/bookings/{id}", does: "Read one booking the caller may see" },
      { method: "GET", path: "/api/bookings/my-bookings", does: "History for the signed-in customer" },
      { method: "POST", path: "/api/bookings/{id}/accept", does: "Atomic accept" },
      { method: "POST", path: "/api/bookings/{id}/reject", does: "Decline a pending request" },
      { method: "POST", path: "/api/bookings/{id}/cancel", does: "Cancel when the rules allow" },
      { method: "PATCH", path: "/api/bookings/{id}/status", does: "Move along the legal path only" },
    ],
  },
  {
    name: "Payments",
    role: "Customer, verified by the server",
    calls: [
      { method: "POST", path: "/api/payments/create-order", does: "Open a provider order or a cash record" },
      { method: "POST", path: "/api/payments/verify", does: "Confirm provider success" },
      { method: "GET", path: "/api/payments/{id}", does: "Receipt" },
    ],
  },
  {
    name: "Reviews",
    role: "Customer after completion",
    calls: [
      { method: "POST", path: "/api/reviews", does: "One review per booking" },
      { method: "GET", path: "/api/mechanics/{id}/reviews", does: "Public reviews for a mechanic" },
    ],
  },
  {
    name: "Admin",
    role: "Administrator only",
    calls: [
      { method: "GET", path: "/api/admin/dashboard", does: "Counts, volume, and revenue" },
      { method: "GET", path: "/api/admin/customers", does: "Searchable customer list" },
      { method: "GET", path: "/api/admin/mechanics", does: "Searchable mechanic list" },
      { method: "PATCH", path: "/api/admin/mechanics/{id}/verification", does: "Approve or reject" },
      { method: "GET", path: "/api/admin/bookings", does: "Every booking" },
      { method: "GET", path: "/api/admin/reports", does: "Analytics export" },
    ],
  },
];

export const frontendTree = [
  { path: "frontend/public", note: "Static files" },
  { path: "frontend/src/assets", note: "Images and icons" },
  { path: "frontend/src/components", note: "Shared UI" },
  { path: "frontend/src/layouts", note: "Shells per role" },
  { path: "frontend/src/pages/public", note: "Landing, login, register" },
  { path: "frontend/src/pages/customer", note: "Book, track, pay" },
  { path: "frontend/src/pages/mechanic", note: "Jobs and earnings" },
  { path: "frontend/src/pages/admin", note: "Verification and reports" },
  { path: "frontend/src/services", note: "Axios client and interceptors" },
  { path: "frontend/src/hooks", note: "Location, booking, auth" },
  { path: "frontend/src/context", note: "Session" },
  { path: "frontend/src/routes", note: "Role guards" },
  { path: "frontend/src/utils", note: "Formatting" },
  { path: "frontend/src/styles", note: "Design tokens" },
  { path: "frontend/src/App.jsx", note: "Root" },
  { path: "frontend/src/main.jsx", note: "Entry" },
];

export const backendTree = [
  { path: "backend/src/main/java/com/roadresq/config", note: "Security, CORS, OpenAPI" },
  { path: "backend/.../controller", note: "HTTP adapters" },
  { path: "backend/.../service", note: "Use-case interfaces" },
  { path: "backend/.../service/impl", note: "Transactions and rules" },
  { path: "backend/.../repository", note: "Spring Data JPA" },
  { path: "backend/.../entity", note: "Tables" },
  { path: "backend/.../dto", note: "Requests and responses only" },
  { path: "backend/.../mapper", note: "Entity ↔ DTO" },
  { path: "backend/.../security", note: "JWT filter and roles" },
  { path: "backend/.../exception", note: "Global handler" },
  { path: "backend/.../validation", note: "Cross-field checks" },
  { path: "backend/.../websocket", note: "Tracking channel" },
  { path: "backend/.../util", note: "Haversine and references" },
  { path: "backend/src/main/resources/db/migration", note: "Flyway" },
];

export const phases: {
  n: number;
  title: string;
  items: string[];
  state: "done" | "now" | "later";
}[] = [
  {
    n: 1,
    title: "Architecture and planning",
    items: [
      "Requirements",
      "System architecture",
      "ER model and use cases",
      "Booking lifecycle",
      "REST contracts",
      "Folder map and roadmap",
    ],
    state: "done" as const,
  },
  {
    n: 2,
    title: "Backend foundation",
    items: [
      "PostgreSQL schema",
      "Migration",
      "Fourteen entities",
      "Read-only repository",
      "Connectivity check",
    ],
    state: "done" as const,
  },
  {
    n: 3,
    title: "Authentication",
    items: ["Register and login", "Email, mobile, Google, or X", "Customer or mechanic role", "Protected desk checks"],
    state: "done" as const,
  },
  {
    n: 4,
    title: "Customer module",
    items: ["Profile", "Vehicles", "Service list", "Location", "Create a booking"],
    state: "done" as const,
  },
  {
    n: 5,
    title: "Mechanic module",
    items: ["Registration", "Verification states", "Profile and categories", "Availability", "Location updates"],
    state: "done" as const,
  },
  {
    n: 6,
    title: "Booking engine",
    items: ["Nearby search", "Assignment", "Accept, reject, cancel", "Status rules", "Concurrency locks"],
    state: "done" as const,
  },
  {
    n: 7,
    title: "Advanced features",
    items: ["WebSocket", "Live tracking", "Notifications", "Payments", "Reviews"],
    state: "done" as const,
  },
  {
    n: 8,
    title: "Frontend",
    items: ["Landing page", "Auth screens", "Three dashboards", "Map and booking interface"],
    state: "done" as const,
  },
  {
    n: 9,
    title: "Integration",
    items: ["Wire the client to the API", "Remove stand-in data", "Walk every workflow", "Fix the seams"],
    state: "done" as const,
  },
  {
    n: 10,
    title: "Testing and deployment",
    items: ["Unit and integration tests", "Security pass", "Hosted build", "Product notes"],
    state: "done" as const,
  },
];
