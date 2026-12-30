import assert from "node:assert/strict";
import test from "node:test";
import * as audio from "cuelume";

import { definePack, combinePacks } from "cuelume/authoring";
import { recordingContext } from "./recording.mjs";

const { Context, log } = recordingContext();
const gains = [];
class RecordingContext extends Context {
  createGain() {
    const node = super.createGain();
    gains.push(node.gain);
    return node;
  }
}
const tone = frequency => ({ kind: "tone", waveform: "sine", frequency, attack: 0.01, decay: 0.05, peak: 0.1 });
const cue = frequency => ({ masterGain: 1, layers: [tone(frequency)] });
const wood = definePack({ name: "wood", sounds: { tap: cue(300) } });
const glass = definePack({ name: "glass", extends: wood, sounds: { ping: { ...cue(600), release: [tone(700)] } } });
const mySpecialTheme = combinePacks("mySpecialTheme", [wood, glass]);
const base = definePack({ name: "base", sounds: { tap: cue(200), success: cue(400) } });

test("a scoped player can use built-ins without registering a pack", async () => {
  const player = audio.createPlayer([]);
  player.setTheme("mech");
  player.play("tap");
  assert.equal(await player.unlock(), false);
});

function startAudio() {
  globalThis.window = { AudioContext: RecordingContext };
  log.sources.length = 0;
  gains.length = 0;
}

test("nested packs carry explicit changes only, with the first pack as base", () => {
  startAudio();
  const overlay = combinePacks("overlay", [base, glass]);
  const nested = combinePacks("nested", [base, mySpecialTheme]);
  const player = audio.createPlayer([overlay, nested, glass]);
  player.setTheme("overlay");
  player.play("tap");
  player.play("tap", { theme: "nested" });
  player.play("success", { theme: "nested" });
  player.play("tap", { theme: "glass" });
  player.press("ping");
  player.setTheme("default");
  player.release("ping");
  assert.deepEqual(log.sources.map(p => p.frequency.value), [200, 300, 400, 300, 600, 700]);
});

test("registration is idempotent, reserves names and never changes a scoped catalog", t => {
  startAudio();
  const isolated = audio.createPlayer([]);
  audio.registerPack(glass);
  audio.registerPack(glass);
  assert.throws(() => audio.registerPack(definePack({ name: "glass", sounds: {} })), /glass/);
  assert.throws(() => audio.registerPack("default"), TypeError);
  audio.setTheme("glass");
  const before = log.sources.length;
  isolated.play("ping", { theme: "glass" });
  audio.press("ping");
  assert.equal(log.sources.length, before + 1);
  audio.setTheme("default");
  const warn = t.mock.method(console, "warn", () => {});
  const old = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = "development";
    audio.play("ping");
    assert.match(warn.mock.calls[0].arguments[0], /default.*ping/);
    process.env.NODE_ENV = "production";
    audio.play("ping");
    assert.equal(warn.mock.callCount(), 1);
    assert.equal(log.sources.length, before + 1);
  } finally {
    if (old === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = old;
  }
});

test("local mute fades only that player and master mute cancels all held releases", () => {
  startAudio();
  const a = audio.createPlayer([glass]);
  const b = audio.createPlayer([glass]);
  a.setTheme("glass");
  b.setTheme("glass");
  a.setVolume(0.5);
  audio.setVolume(0.5);
  a.press("ping", { volume: 0.5 });
  b.press("ping");
  const [first, second] = gains.filter(g => g.value === 0.125 || g.value === 0.5).slice(-2);
  assert.equal(first.value, 0.125);
  assert.equal(second.value, 0.5);
  a.setEnabled(false);
  assert.equal(first.swell, 0);
  assert.equal(second.swell, undefined);
  const before = log.sources.length;
  a.setEnabled(true);
  a.release("ping");
  audio.setEnabled(false);
  assert.equal(second.swell, 0);
  b.play("ping");
  audio.setEnabled(true);
  b.release("ping");
  assert.equal(log.sources.length, before);
  audio.setVolume(1);
});
