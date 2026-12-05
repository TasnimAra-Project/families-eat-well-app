"use server";

import { recipeFromRow } from "@/lib/recipes/own";
import { createServerSupabase } from "@/lib/supabase/server";
import { friendlyDbError } from "@/lib/supabase/schema-hint";

export type RecipeInboxRow = {
  id: string;
  createdAt: string;
  readAt: string | null;
  senderId: string;
  senderLabel: string;
  recipeTitle: string;
};

export async function sendRecipeInApp(recipeSlug: string, recipientEmail: string): Promise<{ ok: true } | { error: string }> {
  const email = recipientEmail.trim();
  if (!email.includes("@")) return { error: "Enter the email they use to log in." };
  const supabase = await createServerSupabase();
  if (!supabase) return { error: "The database is not connected." };
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { error: "Log in again to share." };

  const recipeId = recipeSlug.replace(/^mine-/, "");
  const { data: owned } = await supabase
    .from("user_recipes")
    .select("id")
    .eq("user_id", userData.user.id)
    .eq("id", recipeId)
    .maybeSingle();
  if (!owned) return { error: "That recipe was not found in your library." };

  const { data: recipientId, error: lookupError } = await supabase.rpc("lookup_user_for_share", { target_email: email });
  if (lookupError) return { error: friendlyDbError(lookupError.message) };
  if (!recipientId) return { error: "No one on Families Eat Well uses that email yet." };
  if (recipientId === userData.user.id) return { error: "That is your own email." };

  const { error } = await supabase.from("recipe_inbox").insert({
    sender_id: userData.user.id,
    recipient_id: recipientId as string,
    recipe_id: recipeId,
  });
  if (error) return { error: friendlyDbError(error.message) };
  return { ok: true };
}

export async function loadRecipeInbox(): Promise<RecipeInboxRow[]> {
  const supabase = await createServerSupabase();
  if (!supabase) return [];
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return [];

  const { data: rows, error } = await supabase
    .from("recipe_inbox")
    .select("id, created_at, read_at, sender_id, recipe_id, user_recipes(title)")
    .eq("recipient_id", userData.user.id)
    .order("created_at", { ascending: false });
  if (error || !rows) return [];

  const senderIds = [...new Set(rows.map((row) => String(row.sender_id)))];
  const { data: profiles } = await supabase.from("profiles").select("id, display_name").in("id", senderIds);
  const names = new Map((profiles ?? []).map((row) => [String(row.id), String(row.display_name ?? "").trim()]));

  return rows.map((row) => {
    const joined = row.user_recipes as { title?: string } | { title?: string }[] | null;
    const titleFromJoin = Array.isArray(joined) ? joined[0]?.title : joined?.title;
    return {
      id: String(row.id),
      createdAt: String(row.created_at),
      readAt: row.read_at ? String(row.read_at) : null,
      senderId: String(row.sender_id),
      senderLabel: names.get(String(row.sender_id)) || "Someone on Families Eat Well",
      recipeTitle: titleFromJoin ?? "Shared recipe",
    };
  });
}

export async function loadInboxRecipe(inboxId: string) {
  const supabase = await createServerSupabase();
  if (!supabase) return { error: "Not connected." } as const;
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { error: "Log in again." } as const;

  const { data: row, error } = await supabase
    .from("recipe_inbox")
    .select("id, sender_id, recipe_id, user_recipes(id, title, source_url, ingredients, steps, servings, total_min, meals, nutrition)")
    .eq("id", inboxId)
    .eq("recipient_id", userData.user.id)
    .maybeSingle();
  if (error || !row) return { error: "This share could not be opened." } as const;

  const joined = row.user_recipes as
    | {
        id: string;
        title: string;
        source_url: string | null;
        ingredients: unknown;
        steps: unknown;
        servings: number | null;
        total_min: number | null;
        meals: string[] | null;
        nutrition: import("@/lib/recipes/own").OwnNutrition | null;
      }
    | {
        id: string;
        title: string;
        source_url: string | null;
        ingredients: unknown;
        steps: unknown;
        servings: number | null;
        total_min: number | null;
        meals: string[] | null;
        nutrition: import("@/lib/recipes/own").OwnNutrition | null;
      }[]
    | null;
  const raw = Array.isArray(joined) ? joined[0] : joined;
  if (!raw) return { error: "The recipe was removed." } as const;

  await supabase
    .from("recipe_inbox")
    .update({ read_at: new Date().toISOString() })
    .eq("id", inboxId)
    .eq("recipient_id", userData.user.id);

  const { data: senderProfile } = await supabase.from("profiles").select("display_name").eq("id", row.sender_id).maybeSingle();
  const mapped = recipeFromRow({
    id: raw.id,
    title: raw.title,
    source_url: raw.source_url,
    ingredients: raw.ingredients,
    steps: raw.steps,
    servings: raw.servings,
    total_min: raw.total_min,
    meals: raw.meals,
    nutrition: raw.nutrition,
  });

  return {
    recipe: mapped.recipe,
    nutrition: mapped.nutrition,
    senderLabel: String(senderProfile?.display_name ?? "").trim() || "Someone on Families Eat Well",
  } as const;
}