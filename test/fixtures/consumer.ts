import {
  createPlayer, play, press, release, registerPack, setTheme,
  type PlayOptions, type SoundName, type ThemeName,
} from "cuelume";
import { combinePacks, definePack, knock, type SoundRecipe } from "cuelume/authoring";

const cue: SoundRecipe = { masterGain: 0.5, layers: [knock(300, 0.05, 0.2)] };
const wood = definePack({ name: "wood", sounds: { messageSent: cue } });

declare module "cuelume" {
  interface PackRegistry {
    wood: typeof wood;
  }
}

registerPack(wood);
const theme: ThemeName = "wood";
const sound: SoundName = "messageSent";
const options: PlayOptions = { theme };
setTheme(theme);
play(sound, options);
press(sound);
release(sound);
play("chime");
// @ts-expect-error A declaration adds exact names only.
play("messageSend");
// @ts-expect-error The theme name is checked on per-play overrides too.
play("tap", { theme: "woods" });

const glass = definePack({ name: "glass", extends: wood, sounds: { ping: cue } });
const bell = definePack({ name: "bell", sounds: { ring: cue } });
const widget = createPlayer([glass, bell]);
widget.play("messageSent", { theme: "glass" });
widget.press("ring");
widget.release("ring");
widget.setTheme("mech");
// @ts-expect-error Inheritance does not register the parent as a selectable theme.
widget.setTheme("wood");
// @ts-expect-error Scoped cue names do not leak to global playback.
play("ping");
// @ts-expect-error Scoped players do not see global declarations.
createPlayer([]).play("messageSent");

const mySpecialTheme = combinePacks("mySpecialTheme", ["default", glass]);
const local = createPlayer([mySpecialTheme]);
local.play("ping");
// @ts-expect-error Only explicit overrides from glass apply when it is an overlay.
local.play("messageSent");
// @ts-expect-error An overlay name is not the name of the combination.
local.play("tap", { theme: "glass" });
