export function cleanBill(amount: number): number {
  if (!Number.isInteger(amount) || amount < 1 || amount > 20000) {
    throw new Error("The bill must be between 1 and 20000 rupees.");
  }
  return amount;
}

export function cleanStars(stars: number): number {
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) throw new Error("Choose 1 to 5 stars.");
  return stars;
}

export function cleanUpi(value: string): string {
  const next = value.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (next.length < 6 || next.length > 22) throw new Error("Enter the UPI reference, 6 to 22 characters.");
  return next;
}

export function canStartPayment(status: string, payment: string): boolean {
  return status === "COMPLETED" && payment === "NONE";
}

export function canReview(payment: string, reviewed: boolean): boolean {
  return payment === "SUCCESS" && !reviewed;
}
