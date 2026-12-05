import { createBrowserSupabase } from "@/lib/supabase/client";
import { friendlyDbError } from "@/lib/supabase/schema-hint";

function wrap(error: { message: string }) {
  throw new Error(friendlyDbError(error.message));
}

export async function listSavedLibrarySlugs(): Promise<string[]> {
  const supabase = createBrowserSupabase();
  if (!supabase) return [];
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return [];
  const { data, error } = await supabase
    .from("saved_library_recipes")
    .select("recipe_slug")
    .eq("user_id", userData.user.id)
    .order("created_at", { ascending: false });
  if (error) {
    if (error.message.includes("schema cache")) return [];
    wrap(error);
  }
  return (data ?? []).map((row) => String(row.recipe_slug));
}

export async function saveLibraryRecipe(slug: string) {
  const supabase = createBrowserSupabase();
  if (!supabase) throw new Error("Log in to save recipes.");
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) throw new Error("Log in to save recipes.");
  const { error } = await supabase.from("saved_library_recipes").upsert({ user_id: userData.user.id, recipe_slug: slug });
  if (error) wrap(error);
}

export async function removeLibrarySave(slug: string) {
  const supabase = createBrowserSupabase();
  if (!supabase) throw new Error("Log in to manage saves.");
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) throw new Error("Log in again.");
  const { error } = await supabase.from("saved_library_recipes").delete().eq("user_id", userData.user.id).eq("recipe_slug", slug);
  if (error) wrap(error);
}