"use client";

import { useState } from "react";
import { recipePhotoSources } from "@/lib/recipes/photo-sources";

export function RecipePhoto({
  slug,
  photoUrl,
  className = "",
}: {
  slug: string;
  photoUrl: string | null;
  className?: string;
}) {
  const sources = recipePhotoSources(slug, photoUrl);
  const [index, setIndex] = useState(0);

  if (index >= sources.length) {
    return (
      <div className="flex aspect-square w-full items-center justify-center rounded-[16px] bg-blush-deep text-base text-ink">
        Photo coming
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={sources[index]}
      alt=""
      className={className}
      onError={() => setIndex((current) => current + 1)}
    />
  );
}
