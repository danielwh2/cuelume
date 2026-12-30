import { validatedRecipe } from "./validate.js";
import type { SoundRecipe } from "./layers.js";
import { resolveSound, type SoundName } from "./recipes.js";
import { THEMES, isThemeName, type ThemeName } from "./themes.js";

type Recipes = Readonly<Record<string, SoundRecipe>>;
declare const cues: unique symbol;

/** A named, opaque theme. Cue includes inherited names, Own only explicit overrides. */
export type Pack<Name extends string = string, Cue extends string = string, Own extends string = string> = {
  readonly name: Name;
  readonly [cues]: { all: Cue; own: Own };
};

type Source = ThemeName | Pack;
type Keys<S extends Source, K extends "all" | "own"> = S extends Pack ? S[typeof cues][K] : SoundName;

const contents = new WeakMap<Pack, { all: Recipes; own: Recipes }>();

function read(source: Source) {
  if (isThemeName(source)) return { all: THEMES[source], own: THEMES[source] };
  return packData(source);
}

function packData(pack: Pack) {
  const data = contents.get(pack);
  if (!data) throw new TypeError("Expected a theme pack created by cuelume");
  return data;
}

export function getRecipes(pack: Pack): Recipes {
  return packData(pack).all;
}

function validName(name: string): boolean {
  return typeof name === "string" && name.length > 0 && name.trim() === name && name !== "__proto__";
}

function build<Name extends string, Cue extends string, Own extends string>(
  name: Name, all: Recipes, own: Recipes,
): Pack<Name, Cue, Own> {
  if (!validName(name) || isThemeName(name)) throw new TypeError(`Invalid or reserved pack name "${name}"`);
  const pack = Object.freeze({ name }) as Pack<Name, Cue, Own>;
  contents.set(pack, { all, own });
  return pack;
}

/** Inherit every cue of a single parent, or the default palette if omitted. */
export function definePack<Name extends string, S extends Recipes, Parent extends Source = "default">(
  definition: { name: Name; extends?: Parent; sounds: S },
): Pack<Name, Keys<Parent, "all"> | (keyof S & string), keyof S & string> {
  const { name, sounds } = definition;
  const parent = read(definition.extends === undefined ? "default" : definition.extends);
  if (!sounds || typeof sounds !== "object" || Array.isArray(sounds))
    throw new TypeError(`Pack "${name}" requires a sounds object`);
  const own: Record<string, SoundRecipe> = {};
  for (const cue of Object.keys(sounds)) {
    const canonical = resolveSound(cue);
    if (!validName(cue) || (canonical && canonical !== cue))
      throw new TypeError(`Pack "${name}" has invalid or reserved cue name "${cue}"`);
    own[cue] = validatedRecipe(`Pack "${name}" cue "${cue}"`, sounds[cue]);
  }
  return build(name, { ...parent.all, ...own }, own);
}

/** Resolve the first source fully. Later sources contribute only explicit definitions. */
export function combinePacks<Name extends string, Base extends Source, Rest extends Source[]>(
  name: Name, sources: readonly [Base, ...Rest],
): Pack<Name, Keys<Base, "all"> | Keys<Rest[number], "own">, Keys<Base | Rest[number], "own">> {
  if (!Array.isArray(sources) || sources.length === 0)
    throw new TypeError(`Pack "${name}" requires at least one source`);
  const [first, ...rest] = sources;
  const base = read(first);
  const own = { ...base.own };
  for (const source of rest) Object.assign(own, read(source).own);
  return build(name, { ...base.all, ...own }, own);
}
