import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const isDemo = !supabaseUrl || !supabaseKey;
export async function supabase() {
  if (!supabaseUrl || !supabaseKey)
    throw new Error("Supabase is not configured.");
  const store = await cookies();
  return createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (values) => {
        try {
          values.forEach(({ name, value, options }) =>
            store.set(name, value, options),
          );
        } catch {
          /* Server components cannot write cookies. */
        }
      },
    },
  });
}
