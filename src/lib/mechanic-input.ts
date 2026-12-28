export type MechanicDraft = {
  name: string;
  workshop: string;
  experience: number;
  visitCharge: number;
  radiusKm: number;
  licence: string;
  serviceCount: number;
};

export function reviewBlockers(draft: MechanicDraft): string[] {
  const blockers: string[] = [];
  if (draft.name.trim().length < 2) blockers.push("Add your name.");
  if (draft.workshop.trim().length < 2) blockers.push("Add a workshop name, or Independent.");
  if (!Number.isInteger(draft.experience) || draft.experience < 0 || draft.experience > 60) {
    blockers.push("Experience must be 0 to 60 years.");
  }
  if (!Number.isInteger(draft.visitCharge) || draft.visitCharge < 0 || draft.visitCharge > 5000) {
    blockers.push("Visit charge must be 0 to 5000 rupees.");
  }
  if (!Number.isInteger(draft.radiusKm) || draft.radiusKm < 1 || draft.radiusKm > 50) {
    blockers.push("Coverage must be 1 to 50 km.");
  }
  const licence = draft.licence.toUpperCase().replace(/[^A-Z0-9-]/g, "");
  if (licence.length < 5 || licence.length > 20) blockers.push("Enter the licence number.");
  if (draft.serviceCount < 1) blockers.push("Choose at least one repair.");
  return blockers;
}

export function canGoOnline(verification: string): boolean {
  return verification === "APPROVED";
}

export function normalizeLicence(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9-]/g, "");
}
