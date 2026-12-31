---
name: dungeon-run-skill-icons
description: Add or update Dungeon Run RPG skills, equipment icons, and skill-sheet visuals in the Next.js app.
metadata:
  short-description: Add Dungeon Run skills and pixel-art icons
---

# Dungeon Run skills and icons

Use this skill when adding a combat skill, changing skill metadata, assigning an icon, incorporating the supplied pixel-art item sheets, or adding animated RPG characters into the Dungeon Run UI.

## Project conventions

- Skill definitions live in `frontend/app/game/fight/page.tsx` and are mirrored by `frontend/app/equipment/skills/page.tsx`. Keep IDs identical in both places.
- A skill should define an `id`, display `name`, short `desc`, `reqLevel`, and one effect (`dmg`, `heal`, or a future status effect). Add `manaCost` only when it is not free.
- Preserve the existing `selected_skills` localStorage format: an array of skill IDs, maximum four equipped skills.
- Keep combat calculations in the fight page’s existing `useSkill` flow. Do not make an icon or animation responsible for damage.
- Prefer a real cropped icon asset over emoji when a suitable supplied sprite exists. Use nearest-neighbor rendering and avoid smoothing.

## Bundled icon sheets

The `assets/` directory contains the supplied sheets:

- `Free_Skills.png`: spell and combat-effect icons.
- `32x32_PixelWeapons_Free.png`: weapons, shields, bows, and armor.
- `ItemsGeneralA.png`: general item and wing/weapon sprites.
- `ItemsMobA.png`: monster drops and nature items.
- `ItemsPotionA.png`: potion and consumable sprites.
- `PIPOYA-FREE-RPG-Character-Sprites-32x32.zip`: 32x32 male/female character sheets and other RPG sprites. The app uses the male/female sheets as 3-frame animated walking sprites.

These are source sheets, not individual icons. When using one, identify its grid cell, crop it into a small transparent PNG under `frontend/public/icons/`, and document the source sheet/cell in `frontend/public/icons/README.md`. Keep pixel edges crisp with `image-rendering: pixelated`.

For PIPOYA characters, preserve the 96x128 sheet as a source asset: it contains three 32x32 frames across four directional rows. Use a CSS sprite with `background-size: 300% 400%` and a stepped animation so the character remains crisp and animated at larger display sizes.

## Workflow

1. Inspect the relevant sheet and choose a cell that reads clearly at the target UI size.
2. Add or update the skill in both skill registries, preserving the same ID and gameplay values.
3. Add the cropped icon and use it in skill cards/buttons; keep a text fallback for loading failures.
4. If the skill needs a combat effect, trigger it from the existing skill ID and keep it separate from the damage calculation.
5. Verify level locking, mana spending, selection persistence, and combat logging.

## Licensing

The supplied item sheet preview states that the assets may be used in personal and commercial projects, credits are appreciated, and the assets may not be resold as an asset pack. Preserve the source files in this skill and add a short attribution/source note when exporting cropped icons. Do not redistribute the sheets as a standalone product.

The PIPOYA archive is preserved in `assets/` as the source package. Keep its included attribution/license information with the archive and do not redistribute the character package as a standalone asset product.
