import type { SoundLayer, SoundRecipe } from "./layers.js";

function invalid(path: string, expected: string): never {
  throw new TypeError(`${path}: expected ${expected}`);
}

function checkNumber(path: string, value: number, minimum = -Infinity, maximum = Infinity): void {
  if (!Number.isFinite(value) || !Number.isFinite(Math.fround(value)) || Math.fround(value) < minimum || value < minimum || value > maximum)
    invalid(path, `a finite number in [${minimum}, ${maximum}]`);
}

function layers(path: string, input: SoundLayer[]): SoundLayer[] {
  if (!Array.isArray(input) || !input.length) invalid(path, "a non-empty layer array");
  return Array.from(input, (source, index) => {
    const at = `${path}[${index}]`;
    const layer = { ...source };
    if (layer.kind === "tone") {
      if (!["sine", "triangle", "square", "sawtooth"].includes(layer.waveform))
        invalid(`${at}.waveform`, "a supported oscillator waveform");
      checkNumber(`${at}.frequency`, layer.frequency, Number.MIN_VALUE);
      if (layer.detune !== undefined) checkNumber(`${at}.detune`, layer.detune);
    } else if (layer.kind === "noise") {
      if (!["lowpass", "highpass", "bandpass"].includes(layer.filterType))
        invalid(`${at}.filterType`, "lowpass, highpass or bandpass");
      checkNumber(`${at}.filterFrequency`, layer.filterFrequency, Number.MIN_VALUE);
      if (layer.filterQ !== undefined) checkNumber(`${at}.filterQ`, layer.filterQ);
    } else invalid(`${at}.kind`, "tone or noise");

    checkNumber(`${at}.attack`, layer.attack, 0);
    checkNumber(`${at}.decay`, layer.decay, Number.MIN_VALUE);
    checkNumber(`${at}.peak`, layer.peak, 0);
    if (layer.offset !== undefined) checkNumber(`${at}.offset`, layer.offset, 0);
    if (layer.glideTime !== undefined) checkNumber(`${at}.glideTime`, layer.glideTime, 0);
    if (layer.glideTo !== undefined) checkNumber(`${at}.glideTo`, layer.glideTo, Number.MIN_VALUE);
    if (layer.from !== undefined && layer.from !== "normal" && layer.from !== "strong")
      invalid(`${at}.from`, "normal or strong");
    for (const flag of ["note", "stretch"] as const)
      if (layer[flag] !== undefined && layer[flag] !== true) invalid(`${at}.${flag}`, "true or omitted");
    return layer;
  });
}

/** Snapshot mutable author input while checking it, so playback can trust the result. */
export function validatedRecipe(path: string, source: SoundRecipe): SoundRecipe {
  const recipe = { ...source };
  checkNumber(`${path}.masterGain`, recipe.masterGain, 0);
  recipe.layers = layers(`${path}.layers`, recipe.layers);
  if (recipe.release !== undefined) recipe.release = layers(`${path}.release`, recipe.release);
  if (recipe.room !== undefined) checkNumber(`${path}.room`, recipe.room, 0);
  if (recipe.vary !== undefined) {
    recipe.vary = { ...recipe.vary };
    checkNumber(`${path}.vary.pitch`, recipe.vary.pitch, 0, 1);
    checkNumber(`${path}.vary.level`, recipe.vary.level, 0, 1);
  }
  if (recipe.walk !== undefined) {
    if (!Array.isArray(recipe.walk)) invalid(`${path}.walk`, "an array of semitone offsets");
    recipe.walk = [...recipe.walk];
    const notes = [...recipe.layers, ...(recipe.release ?? [])].filter(layer => layer.note);
    recipe.walk.forEach((step, i) => {
      const field = `${path}.walk[${i}]`;
      checkNumber(field, step);
      const ratio = 2 ** (step / 12);
      for (const layer of notes) {
        const frequency = layer.kind === "tone" ? layer.frequency : layer.filterFrequency;
        // Web Audio stores frequency parameters as single-precision floats.
        for (const hz of [frequency, layer.glideTo ?? frequency]) {
          checkNumber(field, Math.fround(hz * ratio), Number.MIN_VALUE);
        }
      }
    });
  }
  return recipe;
}
