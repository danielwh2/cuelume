/**
 * Cuelume — curated interaction sounds synthesized via the Web Audio API.
 * No audio files, no dependencies, one shared `AudioContext`.
 *
 * Declarative:
 *   import { bind } from "cuelume";
 *   bind(); // wires up all data-cuelume-* attributes
 *
 * Imperative:
 *   import { play } from "cuelume";
 *   play("success");
 *   play("success", { emphasis: "strong" }); // weightier when it matters
 *
 * A custom control that presses and lets go:
 *   press("tap");   // pointerdown
 *   release("tap"); // pointerup
 */

import * as engine from "./audio/engine.js";
import { createBind } from "./interactions/bind.js";
import type { Pack } from "./sounds/packs.js";
import type { GlobalPlayer, Player } from "./types.js";

export type { Player, PackRegistry, SoundName, PlayOptions, ThemeName } from "./types.js";
export type { Emphasis } from "./sounds/context.js";
export { themes } from "./sounds/themes.js";
export { sounds } from "./sounds/recipes.js";
export { registerPack, setEnabled, setVolume, unlock } from "./audio/engine.js";

export const play: GlobalPlayer["play"] = engine.play;
export const press: GlobalPlayer["press"] = engine.press;
export const release: GlobalPlayer["release"] = engine.release;
export const setTheme: GlobalPlayer["setTheme"] = engine.setTheme;
export const bind = createBind(engine.playInContext, engine.resolveSound);

/** A local catalog and local controls sharing the page's audio context and master controls. */
export function createPlayer<const P extends readonly Pack[]>(packs: P): Player<P[number]> {
  const { play, press, release, setTheme, setEnabled, setVolume, unlock, playInContext, resolveSound } =
    engine.createPlayback(packs);
  return { play, press, release, setTheme, setEnabled, setVolume, unlock, bind: createBind(playInContext, resolveSound) };
}
