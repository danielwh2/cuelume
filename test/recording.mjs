const audioParam = () => ({
  value: 0,
  ramps: [],
  rampTimes: [],
  setValueAtTime(value, time) {
    this.value = value;
    this.setAt = time;
  },
  exponentialRampToValueAtTime(value, time) {
    this.ramps.push(value);
    this.rampTimes.push(time);
  },
  linearRampToValueAtTime(value, time) {
    this.swell = value;
    this.swellAt = time;
  },
  setTargetAtTime(target, time, constant) {
    this.target = target;
    this.fallAt = time;
    this.fall = constant;
  },
  cancelScheduledValues() {
    this.ramps.length = 0;
    this.rampTimes.length = 0;
  },
});

function waveShaper(node) {
  return Object.assign(node, { curve: null, oversample: "none" });
}

// A Web Audio stand-in that records when each source starts and stops, and every pitch that glides.
function recordingContext() {
  const log = { sources: [], pitched: [], delays: [] };
  class Node {
    connect(destination) {
      return destination;
    }
    disconnect() {}
  }
  const source = (extra) => {
    const node = Object.assign(new Node(), extra, {
      start(at) {
        node.at = at;
      },
      stop(at) {
        node.end = at;
      },
    });
    log.sources.push(node);
    return node;
  };
  class Context {
    state = "running";
    currentTime = 0;
    sampleRate = 1;
    destination = new Node();
    createGain() {
      return Object.assign(new Node(), { gain: audioParam() });
    }
    createConvolver() {
      return Object.assign(new Node(), { buffer: null, normalize: true });
    }
    createWaveShaper() {
      return waveShaper(new Node());
    }
    createDelay() {
      return Object.assign(new Node(), { delayTime: audioParam() });
    }
    createBuffer() {
      return { getChannelData: () => new Float32Array(1) };
    }
    createOscillator() {
      const frequency = audioParam();
      log.pitched.push(frequency);
      return source({ frequency, detune: audioParam() });
    }
    createBufferSource() {
      return source({ buffer: null });
    }
    createBiquadFilter() {
      const frequency = audioParam();
      log.pitched.push(frequency);
      return Object.assign(new Node(), { frequency, Q: audioParam() });
    }
  }
  return { Context, log };
}

export { audioParam, recordingContext, waveShaper };
