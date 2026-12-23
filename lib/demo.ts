import {
  randomUUID,
  scryptSync,
  timingSafeEqual,
  randomBytes,
} from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { Profile, Tournament, Registration, Result, Room } from "./types";
import { seedTournaments } from "./seed";
import { registrationError } from "./validation";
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
    return JSON.parse(await fs.readFile(file, "utf8")) as DemoState;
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
export function demoRegister(state: DemoState, registration: Registration) {
  const tournament = state.tournaments.find(
    (t) => t.id === registration.tournament_id,
  );
  if (!tournament) throw new Error("Tournament not found.");
  const error = registrationError(
    tournament,
    state.registrations,
    registration.owner_id,
    registration.members.map((m) => m.uid),
  );
  if (error) throw new Error(error);
  state.registrations.push(registration);
}
