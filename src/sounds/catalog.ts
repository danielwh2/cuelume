import type { SoundRecipe } from "./layers.js";
import { getRecipes, type Pack } from "./packs.js";
import { resolveSound as builtin } from "./recipes.js";
import { THEMES } from "./themes.js";

/** The catalog belongs to one player. A known cue can still be absent from the selected pack. */
export function createCatalog(packs: readonly Pack[]) {
  const themes = new Map<string, Readonly<Record<string, SoundRecipe>>>(Object.entries(THEMES));
  const registered = new Set<Pack>();
  const cues = new Set<string>();

  function registerPack(pack: Pack): void {
    if (registered.has(pack)) return;
    const recipes = getRecipes(pack);
    if (themes.has(pack.name)) throw new Error(`Theme "${pack.name}" already exists`);
    registered.add(pack);
    themes.set(pack.name, recipes);
    for (const cue of Object.keys(recipes)) cues.add(cue);
  }
  packs.forEach(registerPack);

  function resolveSound(value: unknown): string | null {
    return typeof value === "string" && cues.has(value) ? value : builtin(value);
  }

  return { themes, registerPack, resolveSound };
}
