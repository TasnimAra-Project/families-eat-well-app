"use server";

import { geminiGenerateUrl } from "@/lib/gemini";

export async function parseRecipePicture(
  base64: string,
  mimeType: string,
): Promise<{ error: string } | { title: string; ingredients: string[] }> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return { error: "Picture reading is not set up on this server (Gemini key missing)." };
  if (!base64 || base64.length > 4_500_000) return { error: "That picture is too large. Try a closer crop or a smaller photo." };

  const safeMime = mimeType.startsWith("image/") ? mimeType : "image/jpeg";
  const prompt = `Read this recipe image. Return JSON only with shape {"title":string,"ingredients":string[]}.
Each ingredient is one line with amount when visible (example: "2 cups spinach").
Include only foods used in the recipe. Skip page numbers, ads, and nutrition facts unless they list a food amount.
If this is not a recipe, return {"title":"","ingredients":[]}.`;

  try {
    const response = await fetch(geminiGenerateUrl(), {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ inlineData: { mimeType: safeMime, data: base64 } }, { text: prompt }],
          },
        ],
        generationConfig: { temperature: 0.1, responseMimeType: "application/json" },
      }),
      signal: AbortSignal.timeout(48_000),
    });
    if (!response.ok) return { error: "Gemini could not read that picture. Try brighter light and a straight angle." };

    const payload = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = payload.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start < 0 || end <= start) return { error: "No recipe text came back from the picture." };

    const parsed = JSON.parse(text.slice(start, end + 1)) as { title?: unknown; ingredients?: unknown };
    const title = typeof parsed.title === "string" ? parsed.title.trim().slice(0, 120) : "Recipe from a picture";
    const ingredients = Array.isArray(parsed.ingredients)
      ? parsed.ingredients
          .map((line) => (typeof line === "string" ? line.trim() : ""))
          .filter((line) => line.length > 1)
          .slice(0, 40)
      : [];

    if (ingredients.length === 0) return { error: "No ingredients could be read. Try a photo of the ingredient list only." };
    return { title: title || "Recipe from a picture", ingredients };
  } catch {
    return { error: "The picture check timed out. Try again with a smaller photo." };
  }
}