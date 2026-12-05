const EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp"] as const;

export function recipePhotoSources(slug: string, photoUrl: string | null): string[] {
  const list: string[] = [];
  if (photoUrl) list.push(photoUrl);
  for (const ext of EXTENSIONS) {
    const path = `/recipes/${slug}${ext}`;
    if (!list.includes(path)) list.push(path);
  }
  return list;
}