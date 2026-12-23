import {
  randomUUID,
  scryptSync,
  timingSafeEqual,
  randomBytes,
} from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import type {
  Profile,
  Tournament,
  Registration,
  Result,
  Room,
  PaymentStatus,
} from "./types";
import { seedTournaments } from "./seed";
import { registrationError, requireAdmin } from "./validation";
type User = Profile & { password_hash: string };
export interface DemoState {
  users: User[];
  tournaments: Tournament[];
  registrations: Registration[];
  results: Result[];
  rooms: Room[];
}
const directory =
  process.env.DEMO_DATA_DIR || path.join(process.cwd(), ".demo-data");
const file = path.join(directory, "state.json");
let queue = Promise.resolve();
export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return salt + ":" + scryptSync(password, salt, 64).toString("hex");
}
export function verifyPassword(password: string, hash: string) {
  const [salt, key] = hash.split(":");
  const expected = Buffer.from(key, "hex");
  const actual = scryptSync(password, salt, 64);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
async function read(): Promise<DemoState> {
  try {
    const state = JSON.parse(await fs.readFile(file, "utf8")) as DemoState;
    // Existing demo entries were all free and predate payment tracking.
    state.tournaments = state.tournaments.map((t) => ({
      ...t,
      entry_fee_paise: t.entry_fee_paise ?? 0,
    }));
    state.registrations = state.registrations.map((r) => ({
      ...r,
      entry_fee_paise: r.entry_fee_paise ?? 0,
      payment_status: r.payment_status ?? "pending",
    }));
    return state;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return {
      users: [
        {
          id: "demo-admin",
          email: "admin@village.demo",
          name: "Demo Admin",
          role: "admin",
          password_hash: hashPassword("VillageDemo2026!"),
        },
      ],
      tournaments: seedTournaments,
      registrations: [],
      results: [],
      rooms: [],
    };
  }
}
export function withDemo<T>(
  operation: (state: DemoState) => T | Promise<T>,
  persist = false,
): Promise<T> {
  const run = queue.then(async () => {
    const state = await read();
    const output = await operation(state);
    if (persist) {
      await fs.mkdir(directory, { recursive: true });
      const temporary = file + "." + randomUUID();
      await fs.writeFile(temporary, JSON.stringify(state, null, 2));
      await fs.rename(temporary, file);
    }
    return output;
  });
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}
export function demoRegister(
  state: DemoState,
  registration: Omit<Registration, "entry_fee_paise" | "payment_status">,
  expectedFeePaise?: number,
) {
  const tournament = state.tournaments.find(
    (t) => t.id === registration.tournament_id,
  );
  if (!tournament) throw new Error("Tournament not found.");
  if (
    expectedFeePaise !== undefined &&
    expectedFeePaise !== tournament.entry_fee_paise
  )
    throw new Error(
      "The entry fee changed. Refresh the tournament page and review the new fee.",
    );
  const error = registrationError(
    tournament,
    state.registrations,
    registration.owner_id,
    registration.members.map((m) => m.uid),
  );
  if (error) throw new Error(error);
  state.registrations.push({
    ...registration,
    entry_fee_paise: tournament.entry_fee_paise,
    payment_status: "pending",
  });
}

export function setDemoPaymentStatus(
  state: DemoState,
  role: Profile["role"],
  id: string,
  status: PaymentStatus,
) {
  requireAdmin(role);
  const registration = state.registrations.find((r) => r.id === id);
  if (!registration) throw new Error("Registration not found.");
  registration.payment_status = status;
}
