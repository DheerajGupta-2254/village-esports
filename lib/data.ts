import { isDemo, supabase } from "./supabase";
import { withDemo } from "./demo";
import type { Profile, Tournament, Registration, Result, Room } from "./types";

export async function tournaments(admin = false): Promise<Tournament[]> {
  if (isDemo)
    return withDemo((s) =>
      s.tournaments
        .filter((t) => admin || t.status !== "draft")
        .map((t) => ({
          ...t,
          registered: s.registrations.filter(
            (r) => r.tournament_id === t.id && r.status !== "rejected",
          ).length,
        }))
        .sort((a, b) => a.starts_at.localeCompare(b.starts_at)),
    );
  const client = await supabase();
  let query = client.from("tournament_catalog").select("*").order("starts_at");
  if (!admin) query = query.neq("status", "draft");
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data as Tournament[];
}
export async function registrations(user: Profile): Promise<Registration[]> {
  if (isDemo)
    return withDemo((s) =>
      s.registrations.filter(
        (r) => user.role === "admin" || r.owner_id === user.id,
      ),
    );
  const client = await supabase();
  let query = client
    .from("registrations")
    .select(
      "id,tournament_id,owner_id,status,created_at,entry_fee_paise,payment_status,teams(name,team_members(name,mobile,uid,ign,member_order))",
    )
    .order("created_at", { ascending: false });
  if (user.role !== "admin") query = query.eq("owner_id", user.id);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  type Row = Omit<Registration, "team_name" | "members"> & {
    teams: {
      name: string;
      team_members: (Registration["members"][number] & {
        member_order: number;
      })[];
    } | null;
  };
  return (data as unknown as Row[]).map(({ teams, ...row }) => ({
    ...row,
    team_name: teams?.name || "Team",
    members:
      teams?.team_members
        .sort((a, b) => a.member_order - b.member_order)
        .map(({ name, mobile, uid, ign }) => ({ name, mobile, uid, ign })) ||
      [],
  }));
}
export async function results(): Promise<Result[]> {
  if (isDemo)
    return withDemo((s) =>
      s.results
        .filter((r) =>
          s.tournaments.some(
            (t) => t.id === r.tournament_id && t.status !== "draft",
          ),
        )
        .sort((a, b) => a.place - b.place),
    );
  const { data, error } = await (
    await supabase()
  )
    .from("results")
    .select("*")
    .order("place");
  if (error) throw new Error(error.message);
  return data as Result[];
}
export async function rooms(user: Profile): Promise<Room[]> {
  if (isDemo)
    return withDemo((s) =>
      s.rooms.filter(
        (room) =>
          user.role === "admin" ||
          s.registrations.some(
            (r) =>
              r.owner_id === user.id &&
              r.tournament_id === room.tournament_id &&
              r.status === "approved",
          ),
      ),
    );
  const { data, error } = await (
    await supabase()
  )
    .from("tournament_rooms")
    .select("*");
  if (error) throw new Error(error.message);
  return data as Room[];
}
