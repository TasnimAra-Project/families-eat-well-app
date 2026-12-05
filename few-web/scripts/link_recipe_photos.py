"""Copy poster_NN_* files in public/recipes to {slug}.{ext} in recipe list order."""

from __future__ import annotations

import re
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from recipes_data import RECIPES
from recipes_rest import MORE_RECIPES

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public" / "recipes"
ALL = RECIPES + MORE_RECIPES
EXTS = (".jpg", ".jpeg", ".png", ".webp")


def main() -> None:
    if len(ALL) != 25:
        raise SystemExit(f"Expected 25 recipes, got {len(ALL)}")
    PUBLIC.mkdir(parents=True, exist_ok=True)
    linked = 0
    for path in sorted(PUBLIC.iterdir()):
        if not path.is_file():
            continue
        match = re.match(r"poster_(\d+)_", path.name, re.IGNORECASE)
        if not match:
            continue
        index = int(match.group(1)) - 1
        if index < 0 or index >= len(ALL):
            print(f"Skip {path.name}: index {index + 1} out of range")
            continue
        slug = ALL[index]["slug"]
        dest = PUBLIC / f"{slug}{path.suffix.lower()}"
        shutil.copy2(path, dest)
        print(f"{path.name} -> {dest.name}")
        linked += 1
    for slug in [r["slug"] for r in ALL]:
        found = any((PUBLIC / f"{slug}{ext}").exists() for ext in EXTS)
        if not found:
            print(f"No photo yet for {slug}")
    print(f"Linked {linked} poster file(s).")


if __name__ == "__main__":
    main()