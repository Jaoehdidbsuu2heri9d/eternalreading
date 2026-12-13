/** Only the fields necessary for displaying a verified, existing Pix charge. */
export type PixCharge = {
  paymentId: string;
  amountCents: number;
  dueDate: string;
  expiresAt: string;
  encodedImage: string;
  payload: string;
};
export type PixCheckout = { kind: "ready"; charge: PixCharge } | { kind: "empty" };
export type PixWatchState = "awaiting" | "confirmed" | "closed";
