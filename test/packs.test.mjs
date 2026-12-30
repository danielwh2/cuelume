import assert from "node:assert/strict";
import test from "node:test";
import { definePack, combinePacks, knock, contact } from "cuelume/authoring";

const tap = { masterGain: 0.5, layers: [contact(2000, 0.1), knock(300, 0.05, 0.2)] };

test("a published pack can extend an imported parent and combine with built-ins without registration", () => {
  const wood = definePack({ name: "wood", extends: "mech", sounds: { tap } });
  const glass = definePack({ name: "glass", extends: wood, sounds: { messageSent: tap } });
  const mySpecialTheme = combinePacks("mySpecialTheme", ["bubble", wood, glass]);
  assert.equal(mySpecialTheme.name, "mySpecialTheme");
  assert.deepEqual(Object.keys(mySpecialTheme), ["name"]);
});

test("definitions reject reserved names, invalid parents and empty combinations", () => {
  for (const name of ["", "  ", "default", "bubble", "__proto__"]) {
    assert.throws(() => definePack({ name, sounds: { tap } }), /name/);
    assert.throws(() => combinePacks(name, ["default"]), /name/);
  }
  assert.throws(() => definePack({ name: "bad", sounds: { tick: tap } }), /bad.*tick/);
  assert.throws(() => definePack({ name: "bad", extends: "unknown", sounds: {} }), /theme/);
  assert.throws(() => combinePacks("empty", []), /at least one/);
});

test("invalid recipes identify the pack, cue and failing field at definition time", () => {
  const tone = tap.layers[1];
  for (const [fields, field] of [
    [{ masterGain: -1 }, "masterGain"],
    [{ layers: [] }, "layers"],
    [{ layers: [{ ...tone, waveform: "flute" }] }, "layers[0].waveform"],
    [{ layers: [{ ...tone, frequency: NaN }] }, "layers[0].frequency"],
    [{ layers: [{ ...tone, frequency: 1e100 }] }, "layers[0].frequency"],
    [{ layers: [{ ...tone, glideTo: 0 }] }, "layers[0].glideTo"],
    [{ layers: [{ ...tone, from: "soft" }] }, "layers[0].from"],
    [{ release: [{ ...tap.layers[0], decay: Infinity }] }, "release[0].decay"],
    [{ vary: { pitch: 2, level: 0 } }, "vary.pitch"],
    [{ walk: [1, null] }, "walk[1]"],
    [{ layers: [{ ...tone, note: true }], walk: [20000] }, "walk[0]"],
    [{ room: "loud" }, "room"],
  ]) {
    assert.throws(() => definePack({ name: "wood", sounds: { knock: { ...tap, ...fields } } }),
      (error) => error instanceof TypeError && /wood.*knock/.test(error.message) && error.message.includes(field), field);
  }
});
