import type { PlayOptions as Options } from "./audio/engine.js";
import type { Pack } from "./sounds/packs.js";
import type { LegacySoundName, SoundName as BuiltinSound } from "./sounds/recipes.js";
import type { ThemeName as BuiltinTheme } from "./sounds/themes.js";

/**
 * Declare a registered pack once to add its theme and cue names to the global functions.
 * This declaration only affects types. Call registerPack at runtime too.
 *
 *     declare module "cuelume" {
 *       interface PackRegistry { wood: typeof wood }
 *     }
 */
export interface PackRegistry {}

type GlobalPacks = PackRegistry[keyof PackRegistry];
type Cues<P extends Pack> = BuiltinSound | (P extends Pack<string, infer Cue> ? Cue : never);
type Themes<P extends Pack> = BuiltinTheme | P["name"];
type PlayerOptions<P extends Pack> = Omit<Options, "theme"> & { theme?: Themes<P> };

export type SoundName = Cues<GlobalPacks>;
export type ThemeName = Themes<GlobalPacks>;
export type PlayOptions = PlayerOptions<GlobalPacks>;
export type GlobalPlayer = Player<GlobalPacks>;

/** A player knows built-ins and the union of names from its own packs. */
export interface Player<P extends Pack = never> {
  /** Play the whole cue, including any release layers. */
  play(sound?: Cues<P>, options?: PlayerOptions<P>): void;
  /** @deprecated Use the canonical cue name. Legacy aliases will be removed in 1.0. */
  play(sound: LegacySoundName, options?: PlayerOptions<P>): void;
  /** Start a gesture and remember its recipe until release. */
  press(sound?: Cues<P>, options?: PlayerOptions<P>): void;
  /** Finish a pending gesture using its original theme and emphasis. */
  release(sound?: Cues<P>): void;
  /** Listen for marked interactions under this root. Returns a cleanup function. */
  bind(root?: ParentNode): () => void;
  /** Select the theme for future cues. */
  setTheme(theme: Themes<P>): void;
  /** Mute or enable playback. Global mute takes precedence over local settings. */
  setEnabled(value: boolean): void;
  /** Set a multiplier from 0 to 1, applied alongside global and per-play volume. */
  setVolume(value: number): void;
  /** Try to start the shared audio context from a user gesture. */
  unlock(): Promise<boolean>;
}
