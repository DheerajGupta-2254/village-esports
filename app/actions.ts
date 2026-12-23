"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  currentUser,
  requireAdminUser,
  setDemoSession,
  clearDemoSession,
} from "@/lib/auth";
import { isDemo, supabase } from "@/lib/supabase";
import {
  withDemo,
  hashPassword,
  verifyPassword,
  demoRegister,
  setDemoPaymentStatus,
} from "@/lib/demo";
import { tournaments } from "@/lib/data";
import {
  credentialsSchema,
  entryFeePaiseSchema,
  entryFeeRupeesSchema,
  paymentStatusSchema,
  registrationSchema,
  tournamentSchema,
  resultSchema,
} from "@/lib/validation";
import {
  CATEGORY_SIZE,
  type Registration,
  type RegistrationStatus,
} from "@/lib/types";

export type ActionState = { error?: string; success?: string };
const message = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong.";
const values = (form: FormData) => Object.fromEntries(form.entries());
const text = (form: FormData, name: string) =>
  String(form.get(name) || "").trim();
function fail(error: unknown): ActionState {
  if (error instanceof z.ZodError)
    return {
      error: error.issues
        .map((issue) => issue.path.join(".") + ": " + issue.message)
        .join(" Â· "),
    };
  return { error: message(error) };
}
export async function loginAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  try {
    const { email, password } = credentialsSchema.parse(values(form));
    if (isDemo) {
      const user = await withDemo((s) =>
        s.users.find((u) => u.email === email),
      );
      if (!user || !verifyPassword(password, user.password_hash))
        return { error: "Invalid email or password." };
      await setDemoSession(user.id);
    } else {
      const { error } = await (
        await supabase()
      ).auth.signInWithPassword({ email, password });
      if (error) return { error: error.message };
    }
  } catch (error) {
    return fail(error);
  }
  redirect("/dashboard");
}
export async function signupAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  try {
    const { email, password } = credentialsSchema.parse(values(form));
    const name = z.string().trim().min(2).max(80).parse(form.get("name"));
    if (isDemo) {
      const id = randomUUID();
      await withDemo((s) => {
        if (s.users.some((u) => u.email === email))
          throw new Error("This email is already registered.");
        s.users.push({
          id,
          email,
          name,
          role: "player",
          password_hash: hashPassword(password),
        });
      }, true);
      await setDemoSession(id);
    } else {
      const { data, error } = await (
        await supabase()
      ).auth.signUp({ email, password, options: { data: { name } } });
      if (error) return { error: error.message };
      if (!data.session)
        return {
          success: "Check your email to confirm your account, then sign in.",
        };
    }
  } catch (error) {
    return fail(error);
  }
  redirect("/dashboard");
}
export async function logoutAction() {
  if (isDemo) await clearDemoSession();
  else await (await supabase()).auth.signOut();
  redirect("/");
}
export async function registerAction(
  tournamentId: string,
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const user = await currentUser();
  if (!user) return { error: "Sign in to register." };
  let registrationId: string;
  try {
    const expectedFee = entryFeePaiseSchema.parse(
      Number(text(form, "entry_fee_paise")),
    );
    if (
      form.get("entry_fee_paise") === null ||
      text(form, "entry_fee_paise") === ""
    )
      throw new Error("Refresh the tournament page to review the entry fee.");
    const tournament = (await tournaments()).find((t) => t.id === tournamentId);
    if (!tournament) throw new Error("Tournament not found.");
    const members = Array.from(
      { length: CATEGORY_SIZE[tournament.category] },
      (_, i) => ({
        name: text(form, "name" + i),
        mobile: text(form, "mobile" + i),
        uid: text(form, "uid" + i),
        ign: text(form, "ign" + i),
      }),
    );
    const data = registrationSchema(tournament.category).parse({
      team_name:
        tournament.category === "solo"
          ? members[0].ign
          : text(form, "team_name"),
      members,
    });
    if (isDemo) {
      const record: Omit<Registration, "entry_fee_paise" | "payment_status"> = {
        id: randomUUID(),
        owner_id: user.id,
        tournament_id: tournamentId,
        status: "pending",
        created_at: new Date().toISOString(),
        ...data,
      };
      await withDemo((s) => demoRegister(s, record, expectedFee), true);
      registrationId = record.id;
    } else {
      const { data: id, error } = await (
        await supabase()
      ).rpc("register_tournament", {
        p_tournament_id: tournamentId,
        p_team_name: data.team_name,
        p_members: data.members,
        p_expected_fee_paise: expectedFee,
      });
      if (error) throw new Error(error.message);
      if (typeof id !== "string")
        throw new Error("Registration ID was not returned.");
      registrationId = id;
    }
    revalidatePath("/");
    revalidatePath("/tournaments");
    revalidatePath("/dashboard");
    revalidatePath("/tournaments/" + tournamentId);
    revalidatePath("/admin");
  } catch (error) {
    return fail(error);
  }
  redirect("/registrations/" + registrationId);
}
export async function tournamentAction(
  id: string | null,
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  await requireAdminUser();
  try {
    const data = tournamentSchema.parse({
      ...values(form),
      entry_fee_paise: entryFeeRupeesSchema.parse(form.get("entry_fee_rupees")),
    });
    const normalized = {
      ...data,
      starts_at: new Date(
        data.starts_at +
          (/Z$|[+-]\d\d:\d\d$/.test(data.starts_at) ? "" : "+05:30"),
      ).toISOString(),
    };
    if (isDemo)
      await withDemo((s) => {
        if (id) {
          const t = s.tournaments.find((t) => t.id === id);
          if (!t) throw new Error("Tournament not found.");
          const active = s.registrations.filter(
            (r) => r.tournament_id === id && r.status !== "rejected",
          );
          if (active.length > normalized.max_slots)
            throw new Error("Slot count is below active registrations.");
          if (active.length && t.category !== normalized.category)
            throw new Error(
              "Cannot change a category with active registrations.",
            );
          Object.assign(t, normalized);
        } else
          s.tournaments.push({
            id: randomUUID(),
            ...normalized,
            registered: 0,
          });
      }, true);
    else {
      const client = await supabase();
      const query = id
        ? client.from("tournaments").update(normalized).eq("id", id)
        : client.from("tournaments").insert(normalized);
      const { error } = await query;
      if (error) throw new Error(error.message);
    }
    revalidatePath("/", "layout");
  } catch (error) {
    return fail(error);
  }
  redirect("/admin");
}
export async function deleteTournamentAction(id: string) {
  await requireAdminUser();
  if (isDemo)
    await withDemo((s) => {
      s.tournaments = s.tournaments.filter((t) => t.id !== id);
      s.registrations = s.registrations.filter((r) => r.tournament_id !== id);
      s.results = s.results.filter((r) => r.tournament_id !== id);
      s.rooms = s.rooms.filter((r) => r.tournament_id !== id);
    }, true);
  else {
    const { error } = await (
      await supabase()
    )
      .from("tournaments")
      .delete()
      .eq("id", id);
    if (error) throw new Error(error.message);
  }
  revalidatePath("/", "layout");
  redirect("/admin");
}
export async function statusAction(
  id: string,
  status: RegistrationStatus,
): Promise<ActionState> {
  await requireAdminUser();
  try {
    if (!["approved", "rejected", "pending"].includes(status))
      throw new Error("Invalid status.");
    if (isDemo)
      await withDemo((s) => {
        const r = s.registrations.find((r) => r.id === id);
        if (!r) throw new Error("Registration not found.");
        if (r.status === "rejected" && status !== "rejected")
          throw new Error("Rejected registrations must be resubmitted.");
        r.status = status;
        if (status !== "approved")
          s.results = s.results.filter(
            (result) => result.registration_id !== id,
          );
      }, true);
    else {
      const { error } = await (
        await supabase()
      ).rpc("set_registration_status", { p_id: id, p_status: status });
      if (error) throw new Error(error.message);
    }
    revalidatePath("/", "layout");
    return { success: "Registration updated." };
  } catch (error) {
    return fail(error);
  }
}
export async function roomAction(
  id: string,
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  await requireAdminUser();
  try {
    const data = z
      .object({
        room_id: z.string().trim().min(1).max(80),
        password: z.string().trim().min(1).max(80),
      })
      .parse(values(form));
    if (isDemo)
      await withDemo((s) => {
        s.rooms = s.rooms.filter((r) => r.tournament_id !== id);
        s.rooms.push({ tournament_id: id, ...data });
      }, true);
    else {
      const { error } = await (
        await supabase()
      )
        .from("tournament_rooms")
        .upsert({ tournament_id: id, ...data });
      if (error) throw new Error(error.message);
    }
    revalidatePath("/", "layout");
    return { success: "Room details published to approved players." };
  } catch (error) {
    return fail(error);
  }
}
export async function resultAction(
  id: string,
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const admin = await requireAdminUser();
  try {
    const data = resultSchema.parse(values(form));
    if (isDemo)
      await withDemo((s) => {
        const r = s.registrations.find(
          (r) => r.id === id && r.status === "approved",
        );
        if (!r)
          throw new Error("Only approved registrations can have results.");
        if (
          s.results.some(
            (result) =>
              result.tournament_id === r.tournament_id &&
              result.place === data.place &&
              result.registration_id !== id,
          )
        )
          throw new Error("This rank is already assigned.");
        const old = s.results.find((result) => result.registration_id === id);
        s.results = s.results.filter((result) => result.registration_id !== id);
        s.results.push({
          id: old?.id || randomUUID(),
          tournament_id: r.tournament_id,
          registration_id: id,
          team_name: r.team_name,
          ...data,
        });
      }, true);
    else {
      const { error } = await (
        await supabase()
      ).rpc("upsert_result", {
        p_registration_id: id,
        p_place: data.place,
        p_kills: data.kills,
        p_points: data.points,
      });
      if (error) throw new Error(error.message);
    }
    void admin;
    revalidatePath("/", "layout");
    return { success: "Score published." };
  } catch (error) {
    return fail(error);
  }
}

export async function rosterAction(
  id: string,
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const admin = await requireAdminUser();
  try {
    const { registrations } = await import("@/lib/data");
    const r = (await registrations(admin)).find(
      (registration) => registration.id === id,
    );
    if (!r || r.status === "rejected")
      throw new Error("Only active rosters can be edited.");
    const event = (await tournaments(true)).find(
      (t) => t.id === r.tournament_id,
    );
    if (!event) throw new Error("Tournament not found.");
    const members = Array.from(
      { length: CATEGORY_SIZE[event.category] },
      (_, i) => ({
        name: text(form, "name" + i),
        mobile: text(form, "mobile" + i),
        uid: text(form, "uid" + i),
        ign: text(form, "ign" + i),
      }),
    );
    const data = registrationSchema(event.category).parse({
      team_name:
        event.category === "solo" ? members[0].ign : text(form, "team_name"),
      members,
    });
    if (isDemo)
      await withDemo((s) => {
        const record = s.registrations.find(
          (item) => item.id === id && item.status !== "rejected",
        );
        if (!record) throw new Error("Only active rosters can be edited.");
        const uids = data.members.map((m) => m.uid);
        if (
          s.registrations.some(
            (item) =>
              item.id !== id &&
              item.tournament_id === record.tournament_id &&
              item.status !== "rejected" &&
              item.members.some((m) => uids.includes(m.uid)),
          )
        )
          throw new Error("A player UID is already registered.");
        Object.assign(record, data);
        const result = s.results.find(
          (result) => result.registration_id === id,
        );
        if (result) result.team_name = data.team_name;
      }, true);
    else {
      const { error } = await (
        await supabase()
      ).rpc("update_team_roster", {
        p_registration_id: id,
        p_team_name: data.team_name,
        p_members: data.members,
      });
      if (error) throw new Error(error.message);
    }
    revalidatePath("/", "layout");
    return { success: "Team roster updated." };
  } catch (error) {
    return fail(error);
  }
}

export async function paymentStatusAction(
  id: string,
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const admin = await requireAdminUser();
  try {
    const status = paymentStatusSchema.parse(form.get("payment_status"));
    if (isDemo) {
      await withDemo(
        (s) => setDemoPaymentStatus(s, admin.role, id, status),
        true,
      );
    } else {
      const { error } = await (
        await supabase()
      ).rpc("set_payment_status", {
        p_id: id,
        p_status: status,
      });
      if (error) throw new Error(error.message);
    }
    revalidatePath("/dashboard");
    revalidatePath("/admin");
    revalidatePath("/registrations/" + id);
    return { success: "Payment status updated." };
  } catch (error) {
    return fail(error);
  }
}
