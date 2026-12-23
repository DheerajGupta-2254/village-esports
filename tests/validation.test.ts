import test from "node:test";
import assert from "node:assert/strict";
import {
  registrationSchema,
  registrationError,
  requireAdmin,
  credentialsSchema,
  tournamentSchema,
  entryFeeRupeesSchema,
  paymentStatusSchema,
} from "../lib/validation";
import {
  hashPassword,
  verifyPassword,
  demoRegister,
  setDemoPaymentStatus,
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
  entry_fee_paise: 0,
};
const entry = (id: string, owner: string, uid: string): Registration => ({
  id,
  owner_id: owner,
  tournament_id: "a",
  team_name: "Village",
  members: [{ ...player, uid }],
  status: "pending",
  entry_fee_paise: 0,
  payment_status: "pending",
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

import {
  formatFee,
  whatsappRegistrationUrl,
  whatsappMessage,
} from "../lib/fees";

test("fee validation converts rupees to exact paise and rejects invalid values", () => {
  assert.equal(entryFeeRupeesSchema.parse("0"), 0);
  assert.equal(entryFeeRupeesSchema.parse("25.50"), 2550);
  assert.equal(entryFeeRupeesSchema.parse("0.1"), 10);
  for (const invalid of ["-1", "", "2.001", "NaN", "1e3", "100000.01"]) {
    assert.equal(entryFeeRupeesSchema.safeParse(invalid).success, false);
  }
  assert.equal(formatFee(12550), "₹125.50");
  assert.equal(formatFee(0), "₹0");
});

test("registration snapshots fee, rejects stale prices, and starts pending", () => {
  const state: DemoState = {
    users: [],
    tournaments: [{ ...event, entry_fee_paise: 2500 }],
    registrations: [],
    results: [],
    rooms: [],
  };
  demoRegister(state, entry("1", "one", "123456789"), 2500);
  state.tournaments[0].entry_fee_paise = 5000;
  assert.equal(state.registrations[0].entry_fee_paise, 2500);
  assert.equal(state.registrations[0].payment_status, "pending");
  assert.throws(
    () => demoRegister(state, entry("2", "two", "123456788"), 2500),
    /entry fee changed/,
  );
  demoRegister(state, entry("2", "two", "123456788"), 5000);
  assert.equal(state.registrations[1].entry_fee_paise, 5000);
});

test("only admins can manually change payment status independently of registration", () => {
  const state: DemoState = {
    users: [],
    tournaments: [event],
    registrations: [entry("1", "one", "123456789")],
    results: [],
    rooms: [],
  };
  assert.throws(
    () => setDemoPaymentStatus(state, "player", "1", "paid"),
    /Administrator access required/,
  );
  setDemoPaymentStatus(state, "admin", "1", "paid");
  assert.equal(state.registrations[0].payment_status, "paid");
  assert.equal(state.registrations[0].status, "pending");
  setDemoPaymentStatus(state, "admin", "1", "rejected");
  assert.equal(state.registrations[0].payment_status, "rejected");
  assert.equal(paymentStatusSchema.safeParse("approved").success, false);
});

test("WhatsApp links contain URL-encoded registration snapshots for every format", () => {
  const registration = {
    ...entry("receipt-123", "one", "123456789"),
    entry_fee_paise: 2550,
    members: [{ ...player, name: "QA & Player", ign: "Hero+#" }],
  };
  for (const category of ["solo", "duo", "squad"] as const) {
    const tournament = { title: "Village & Cup", category };
    const url = new URL(whatsappRegistrationUrl(registration, tournament));
    assert.equal(url.origin, "https://wa.me");
    assert.equal(url.pathname, "/917007312254");
    const decoded = url.searchParams.get("text");
    assert.equal(decoded, whatsappMessage(registration, tournament));
    assert.ok(decoded?.includes("Player Name: QA & Player"));
    assert.ok(decoded?.includes("Free Fire UID: 123456789"));
    assert.ok(decoded?.includes("In-game Name: Hero+#"));
    assert.ok(decoded?.includes("Tournament: Village & Cup"));
    assert.ok(decoded?.includes("Entry Fee: ₹25.50"));
    assert.ok(decoded?.includes("Registration ID: receipt-123"));
    assert.ok(
      decoded?.includes(
        "Format: " + category[0].toUpperCase() + category.slice(1),
      ),
    );
  }
});
