import test from "node:test";
import assert from "node:assert/strict";
import {
  registrationSchema,
  registrationError,
  requireAdmin,
  credentialsSchema,
  tournamentSchema,
} from "../lib/validation";
import {
  hashPassword,
  verifyPassword,
  demoRegister,
  type DemoState,
} from "../lib/demo";
import type { Player, Registration, Tournament } from "../lib/types";
const player: Player = {
  name: "Test Player",
  mobile: "9876543210",
  uid: "123456789",
  ign: "VillageHero",
};
const event: Tournament = {
  id: "a",
  title: "Squad event",
  category: "squad",
  description: "Competitive match",
  starts_at: new Date(Date.now() + 86400000).toISOString(),
  map: "Bermuda",
  max_slots: 2,
  prize: "Champion",
  status: "upcoming",
  registered: 0,
};
const entry = (id: string, owner: string, uid: string): Registration => ({
  id,
  owner_id: owner,
  tournament_id: "a",
  team_name: "Village",
  members: [{ ...player, uid }],
  status: "pending",
  created_at: new Date().toISOString(),
});
test("solo, duo and squad validate required member count", () => {
  assert.equal(
    registrationSchema("solo").safeParse({
      team_name: "Hero",
      members: [player],
    }).success,
    true,
  );
  assert.equal(
    registrationSchema("duo").safeParse({
      team_name: "Hero",
      members: [player, { ...player, uid: "123456780" }],
    }).success,
    true,
  );
  assert.equal(
    registrationSchema("squad").safeParse({
      team_name: "Hero",
      members: [player],
    }).success,
    false,
  );
  assert.equal(
    registrationSchema("squad").safeParse({
      team_name: "Hero",
      members: [1, 2, 3, 4].map((n) => ({ ...player, uid: "12345678" + n })),
    }).success,
    true,
  );
});
test("registration rejects malformed player data and repeated UIDs", () => {
  assert.equal(
    registrationSchema("solo").safeParse({
      team_name: "Hero",
      members: [{ ...player, mobile: "1" }],
    }).success,
    false,
  );
  assert.equal(
    registrationSchema("duo").safeParse({
      team_name: "Hero",
      members: [player, player],
    }).success,
    false,
  );
  assert.equal(
    registrationSchema("solo").safeParse({
      team_name: "Hero",
      members: [{ ...player, uid: "invalid" }],
    }).success,
    false,
  );
});
test("duplicate owners and player UIDs are blocked", () => {
  const existing = [entry("1", "owner", "123456789")];
  assert.match(
    registrationError(event, existing, "owner", ["123456788"]) || "",
    /already have/,
  );
  assert.match(
    registrationError(event, existing, "other", ["123456789"]) || "",
    /UID is already/,
  );
});
test("slot limit enforced and rejected entries release capacity", () => {
  const state: DemoState = {
    users: [],
    tournaments: [event],
    rooms: [],
    results: [],
    registrations: [],
  };
  demoRegister(state, entry("1", "one", "123456789"));
  demoRegister(state, entry("2", "two", "123456788"));
  assert.throws(
    () => demoRegister(state, entry("3", "three", "123456787")),
    /filled/,
  );
  state.registrations[0].status = "rejected";
  demoRegister(state, entry("3", "three", "123456787"));
  assert.equal(state.registrations.length, 3);
});
test("closed tournaments do not accept entries", () => {
  assert.match(
    registrationError({ ...event, status: "completed" }, [], "owner", []) || "",
    /closed/,
  );
  assert.match(
    registrationError({ ...event, starts_at: "2020-01-01" }, [], "owner", []) ||
      "",
    /closed/,
  );
});
test("demo credentials are hashed and incorrect passwords rejected", () => {
  const hash = hashPassword("VillageDemo2026!");
  assert.notEqual(hash, "VillageDemo2026!");
  assert.equal(verifyPassword("VillageDemo2026!", hash), true);
  assert.equal(verifyPassword("incorrect", hash), false);
  assert.equal(
    credentialsSchema.safeParse({ email: "bad", password: "short" }).success,
    false,
  );
});
test("admin authorization rejects unauthenticated and regular players", () => {
  assert.throws(() => requireAdmin(), /Administrator/);
  assert.throws(() => requireAdmin("player"), /Administrator/);
  assert.doesNotThrow(() => requireAdmin("admin"));
});
test("tournament validation enforces capacity", () => {
  assert.equal(
    tournamentSchema.safeParse({ ...event, max_slots: 0 }).success,
    false,
  );
  assert.equal(tournamentSchema.safeParse(event).success, true);
});

import { issueSession, verifySession } from "../lib/session";
test("signed sessions reject tampering, wrong secrets and expiration", () => {
  const secret = "test-secret";
  const token = issueSession("player-id", secret, 1000);
  assert.equal(verifySession(token, secret, 1001), "player-id");
  assert.equal(verifySession(token, "wrong", 1001), null);
  assert.equal(verifySession(token + "0", secret, 1001), null);
  assert.equal(verifySession(token, secret, 1000 + 604800000), null);
});
