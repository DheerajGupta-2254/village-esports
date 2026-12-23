import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isDemo, supabase } from "./supabase";
import { withDemo } from "./demo";
import { issueSession, verifySession } from "./session";
import { requireAdmin } from "./validation";
import type { Profile } from "./types";
const cookieName = "village_demo_session";
function getDemoSecret() {
  if (process.env.DEMO_SESSION_SECRET) return process.env.DEMO_SESSION_SECRET;
  const directory =
    process.env.DEMO_DATA_DIR || path.join(process.cwd(), ".demo-data");
  const filename = path.join(directory, "session-secret");
  mkdirSync(directory, { recursive: true });
  try {
    writeFileSync(filename, randomBytes(32).toString("hex"), {
      flag: "wx",
      mode: 0o600,
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
  }
  return readFileSync(filename, "utf8");
}
export async function setDemoSession(id: string) {
  (await cookies()).set(cookieName, issueSession(id, getDemoSecret()), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.DEMO_SECURE_COOKIE === "true",
    path: "/",
    maxAge: 604800,
  });
}
export async function clearDemoSession() {
  (await cookies()).delete(cookieName);
}
export async function currentUser(): Promise<Profile | null> {
  if (isDemo) {
    const value = (await cookies()).get(cookieName)?.value;
    if (!value) return null;
    const id = verifySession(value, getDemoSecret());
    if (!id) return null;
    return withDemo((state) => {
      const user = state.users.find((u) => u.id === id);
      return user
        ? { id: user.id, email: user.email, name: user.name, role: user.role }
        : null;
    });
  }
  const client = await supabase();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) return null;
  const { data, error } = await client
    .from("profiles")
    .select("id,email,name,role")
    .eq("id", user.id)
    .single();
  if (error) return null;
  return data as Profile;
}
export async function requireUser() {
  const user = await currentUser();
  if (!user) redirect("/login");
  return user;
}
export async function requireAdminUser() {
  const user = await requireUser();
  try {
    requireAdmin(user.role);
  } catch {
    redirect("/dashboard");
  }
  return user;
}
