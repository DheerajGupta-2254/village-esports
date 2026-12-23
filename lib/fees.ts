import type { Category, Registration } from "./types";

export const MAX_ENTRY_FEE_PAISE = 10_000_000;
export const WHATSAPP_NUMBER = "917007312254";
export const PAYMENT_STATUSES = ["pending", "paid", "rejected"] as const;

export function formatFee(paise: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: paise % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(paise / 100);
}

export function feeInputValue(paise: number): string {
  return (paise / 100).toFixed(2);
}

export function formatCategory(category: Category): string {
  return category.charAt(0).toUpperCase() + category.slice(1);
}

export function whatsappMessage(
  registration: Registration,
  tournament: { title: string; category: Category },
): string {
  const captain = registration.members[0];
  return [
    "Hello Village Esports Admin!",
    "",
    "I have registered for a tournament.",
    "",
    "Player Name: " + captain.name,
    "Free Fire UID: " + captain.uid,
    "In-game Name: " + captain.ign,
    "Tournament: " + tournament.title,
    "Format: " + formatCategory(tournament.category),
    "Entry Fee: " + formatFee(registration.entry_fee_paise),
    "Registration ID: " + registration.id,
    "",
    "Please share the payment instructions.",
    "",
    "Thank you!",
  ].join("\n");
}

export function whatsappRegistrationUrl(
  registration: Registration,
  tournament: { title: string; category: Category },
): string {
  return (
    "https://wa.me/" +
    WHATSAPP_NUMBER +
    "?text=" +
    encodeURIComponent(whatsappMessage(registration, tournament))
  );
}
