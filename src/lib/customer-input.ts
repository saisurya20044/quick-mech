export const FUELS = ["PETROL", "ELECTRIC"] as const;
export const VEHICLE_TYPES = ["TWO_WHEELER", "FOUR_WHEELER"] as const;

export type Fuel = (typeof FUELS)[number];
export type VehicleType = (typeof VEHICLE_TYPES)[number];

export function normalizeRegistration(value: string): string {
  const next = value.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (next.length < 6 || next.length > 13) {
    throw new Error("Enter the registration, like MH12AB1234.");
  }
  return next;
}

export function assertCoords(lat: number, lng: number) {
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    throw new Error("Latitude must be between -90 and 90.");
  }
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
    throw new Error("Longitude must be between -180 and 180.");
  }
}

export function cleanPhoto(value: string | null | undefined): string | null {
  if (!value) return null;
  if (!value.startsWith("data:image/")) throw new Error("Use a JPEG or PNG photo.");
  if (value.length > 120_000) throw new Error("That photo is too large. Use one under 80 KB.");
  return value;
}
