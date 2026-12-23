import { z } from "zod";
import { MAX_ENTRY_FEE_PAISE, PAYMENT_STATUSES } from "./fees";
import {
  CATEGORY_SIZE,
  type Category,
  type Registration,
  type Tournament,
} from "./types";
export const playerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  mobile: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
  uid: z
    .string()
    .trim()
    .regex(/^\d{6,15}$/, "Enter a 6–15 digit Free Fire UID."),
  ign: z.string().trim().min(2).max(40),
});
export function registrationSchema(category: Category) {
  return z
    .object({
      team_name: z.string().trim().min(2).max(60),
      members: z.array(playerSchema).length(CATEGORY_SIZE[category]),
    })
    .superRefine((data, ctx) => {
      if (
        new Set(data.members.map((player) => player.uid)).size !==
        data.members.length
      )
        ctx.addIssue({
          code: "custom",
          path: ["members"],
          message: "Every player must have a unique UID.",
        });
    });
}
export const entryFeePaiseSchema = z
  .number()
  .int()
  .min(0)
  .max(MAX_ENTRY_FEE_PAISE);
export const entryFeeRupeesSchema = z
  .string()
  .trim()
  .regex(
    /^\d{1,6}(?:\.\d{1,2})?$/,
    "Enter a valid fee with up to two decimal places.",
  )
  .transform((amount) => {
    const [rupees, paise = ""] = amount.split(".");
    return Number(rupees) * 100 + Number(paise.padEnd(2, "0"));
  })
  .pipe(entryFeePaiseSchema);
export const paymentStatusSchema = z.enum(PAYMENT_STATUSES);

export const tournamentSchema = z.object({
  entry_fee_paise: entryFeePaiseSchema,
  title: z.string().trim().min(3).max(100),
  category: z.enum(["solo", "duo", "squad"]),
  description: z.string().trim().min(10).max(2000),
  starts_at: z
    .string()
    .refine(
      (value) => Number.isFinite(Date.parse(value)),
      "Choose a date and time.",
    ),
  map: z.string().trim().min(2).max(50),
  max_slots: z.coerce.number().int().min(2).max(100),
  prize: z.string().trim().min(2).max(100),
  status: z.enum(["upcoming", "live", "completed", "draft"]),
});
export const credentialsSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128),
});
export const resultSchema = z.object({
  place: z.coerce.number().int().min(1).max(100),
  kills: z.coerce.number().int().min(0).max(1000),
  points: z.coerce.number().int().min(0).max(10000),
});
export function isRegistrationOpen(tournament: Tournament) {
  return (
    tournament.status === "upcoming" &&
    Date.parse(tournament.starts_at) > Date.now()
  );
}
export function registrationError(
  tournament: Tournament,
  registrations: Registration[],
  ownerId: string,
  uids: string[],
) {
  if (!isRegistrationOpen(tournament)) return "Registration is closed.";
  const active = registrations.filter(
    (r) => r.tournament_id === tournament.id && r.status !== "rejected",
  );
  if (active.some((r) => r.owner_id === ownerId))
    return "You already have an active registration.";
  if (active.some((r) => r.members.some((m) => uids.includes(m.uid))))
    return "A player UID is already registered for this tournament.";
  if (active.length >= tournament.max_slots) return "All slots are filled.";
  return null;
}
export function requireAdmin(role?: string) {
  if (role !== "admin") throw new Error("Administrator access required.");
}
