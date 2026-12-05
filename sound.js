(() => {
  "use strict";

  const outputLevel = 0.65;
  const tools = new Map([
    ["pliers", { pitch: 1, weight: 1, scrape: 1, ratchet: [] }],
    ["locking", { pitch: 1.34, weight: 1.12, scrape: 0.86, ratchet: [0.038] }],
    ["pry", { pitch: 0.65, weight: 0.83, scrape: 1.55, ratchet: [] }],
    ["jack", { pitch: 0.77, weight: 1.42, scrape: 1.23, ratchet: [0.036, 0.077] }],
    ["extractor", { pitch: 1.12, weight: 0.91, scrape: 1.26, ratchet: [0.029, 0.054] }],
    ["slide", { pitch: 0.85, weight: 1.57, scrape: 0.74, ratchet: [0.022] }],
    ["hydraulic", { pitch: 0.54, weight: 1.35, scrape: 1.83, ratchet: [] }],
  ]);
  let enabled = false;
  let context;
  let master;
  let noise;
  let resuming = false;
  let lastCreak = -Infinity;
  let lastJam = -Infinity;
  let lastAction = -Infinity;

  function unlock() {
    if (!enabled) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    if (window.navigator?.userActivation?.isActive === false && context?.state !== "running") return;

    if (!context) {
      try {
        context = new AudioContext();
      } catch {
        return;
      }

      master = context.createGain();
      master.gain.value = outputLevel;
      master.connect(context.destination);
      noise = context.createBuffer(1, Math.ceil(context.sampleRate * 0.6), context.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) {
        samples[i] = Math.random() * 2 - 1;
      }
    }

    if (context.state === "running" || resuming) return;

    // Start a silent buffer inside the gesture so WebKit can unlock playback.
    const silence = context.createBufferSource();
    silence.buffer = context.createBuffer(1, 1, context.sampleRate);
    silence.connect(master);
    silence.onended = () => silence.disconnect();
    silence.start();

    resuming = true;
    context.resume().catch(() => {}).finally(() => {
      resuming = false;
    });
  }

  function setEnabled(value) {
    enabled = Boolean(value);
    if (enabled) unlock();
    if (master) {
      const now = context.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(enabled ? outputLevel : 0, now, 0.012);
    }
  }

  function playVoice(source, input, at, duration, volume, attack) {
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0.0001, at);
    envelope.gain.exponentialRampToValueAtTime(volume, at + attack);
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    input.connect(envelope);
    envelope.connect(master);
    source.onended = () => {
      source.disconnect();
      if (input !== source) input.disconnect();
      envelope.disconnect();
    };
  }

  function grit(at, duration, frequency, sweep, resonance, volume, attack = 0.004) {
    const source = context.createBufferSource();
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = resonance;
    filter.frequency.setValueAtTime(frequency, at);
    filter.frequency.exponentialRampToValueAtTime(sweep, at + duration);
    source.connect(filter);
    playVoice(source, filter, at, duration, volume, attack);
    source.start(at, Math.random() * (noise.duration - duration), duration);
  }

  function tone(at, duration, frequency, sweep, volume, type = "sine") {
    const source = context.createOscillator();
    source.type = type;
    source.frequency.setValueAtTime(frequency, at);
    source.frequency.exponentialRampToValueAtTime(sweep, at + duration);
    playVoice(source, source, at, duration, volume, 0.005);
    source.start(at);
    source.stop(at + duration);
  }

  function ready() {
    return enabled && context && (context.state === "running" || resuming);
  }

  function grip(tool = "pliers") {
    if (!ready()) return;
    const at = context.currentTime;
    const { pitch, weight, scrape, ratchet } = tools.get(tool) ?? tools.get("pliers");
    grit(at, 0.065 * scrape, 3400 * pitch, 1150 * pitch, 1.25, 0.115);
    tone(at, 0.065, 760 * pitch, 610 * pitch, 0.032 * weight, "triangle");
    grit(at + 0.021, 0.08 * scrape, 980 * pitch, 510 * pitch, 1.2, 0.075 * weight);
    for (const delay of ratchet) {
      grit(at + delay, 0.036, 3200 * pitch, 1720 * pitch, 2.3, 0.1);
      tone(at + delay, 0.043, 1480 * pitch, 1320 * pitch, 0.032, "triangle");
    }
  }

  function creak(intensity, tool = "pliers") {
    if (!ready()) return;
    const at = context.currentTime;
    if (at - lastCreak < 0.085) return;
    const force = Math.min(1, Math.max(0, Number(intensity) || 0));
    if (force === 0) return;
    lastCreak = at;
    const { pitch, weight, scrape } = tools.get(tool) ?? tools.get("pliers");
    const frequency = (510 + force * 1050 + Math.random() * 320) * pitch;
    const duration = (0.09 + force * 0.06) * scrape;
    grit(at, duration, frequency, frequency * 0.54, 2 + force * 4, 0.027 + force * 0.095, 0.012);
    tone(at, 0.085, frequency * 0.58, frequency * 0.43, (0.008 + force * 0.021) * weight, "triangle");
  }

  function slip(tool = "pliers") {
    if (!ready()) return;
    const at = context.currentTime;
    const { pitch, weight, scrape } = tools.get(tool) ?? tools.get("pliers");
    grit(at, 0.155 * scrape, 2320 * pitch, 280 * pitch, 1.8, 0.15, 0.009);
    tone(at + 0.019, 0.104, 210 / weight, 89 / weight, 0.071 * weight, "triangle");
  }

  function jam(tool = "pliers") {
    if (!ready()) return;
    const at = context.currentTime;
    if (at - lastJam < 0.16) return;
    lastJam = at;
    const { pitch, weight, scrape } = tools.get(tool) ?? tools.get("pliers");
    tone(at, 0.115, 143 / weight, 71 / weight, 0.12 * weight, "triangle");
    grit(at, 0.055, 1100 * pitch, 530 * pitch, 1.2, 0.22);
    grit(at + 0.048, 0.108 * scrape, 1510 * pitch, 740 * pitch, 2.7, 0.1, 0.009);
  }

  function release(tool = "pliers") {
    if (!ready()) return;
    const at = context.currentTime;
    const { pitch, weight, scrape } = tools.get(tool) ?? tools.get("pliers");
    tone(at, 0.13, 167 / weight, 53 / weight, 0.26 * weight);
    grit(at, 0.185 * scrape, 1800 * pitch, 380 * pitch, 0.8, 0.27);
    tone(at + 0.066, 0.19, 1190 * pitch, 1050 * pitch, 0.04, "triangle");
    grit(at + 0.086, 0.095, 2800 * pitch, 1450 * pitch, 2.2, 0.082);
  }

  function action(tool, intensity = 0.75) {
    if (!ready()) return;
    const at = context.currentTime;
    const force = Math.min(1, Math.max(0, Number(intensity) || 0));
    if (force === 0 || at - lastAction < 0.065) return;
    lastAction = at;
    const level = 0.57 + 0.43 * force;

    if (tool === "extractor") {
      // The tool's teeth chatter as they turn into the nail.
      grit(at, 0.118, 1750 + 480 * force, 970, 3.5, 0.14 * level, 0.013);
      for (const delay of [0, 0.027, 0.056]) {
        tone(at + delay, 0.046, 1280 + 180 * force, 980, 0.039 * level, "triangle");
      }
    } else if (tool === "slide") {
      // A weight strikes the stop, followed by a short metallic ring.
      tone(at, 0.128, 164 + 28 * force, 54, 0.26 * level);
      grit(at, 0.052, 3100, 870, 1.05, 0.26 * level);
      tone(at + 0.008, 0.19, 1540, 1490, 0.046 * level, "triangle");
    } else if (tool === "hydraulic") {
      // A low pressure pulse ends in the check valve's click.
      grit(at, 0.20, 420, 1250 + 200 * force, 0.92, 0.14 * level, 0.04);
      tone(at, 0.16, 96, 137, 0.09 * level);
      grit(at + 0.115, 0.042, 1850, 910, 2.1, 0.13 * level);
    } else {
      const { pitch } = tools.get(tool) ?? tools.get("pliers");
      grit(at, 0.067, 2200 * pitch, 890 * pitch, 1.6, 0.12 * level);
      tone(at, 0.065, 710 * pitch, 560 * pitch, 0.035 * level, "triangle");
    }
  }

  function win() {
    if (!ready()) return;
    const at = context.currentTime + 0.27;
    [523.25, 659.25, 783.99].forEach((note, i) => {
      tone(at + i * 0.084, 0.32, note, note, 0.052);
    });
  }

  window.NailSound = { setEnabled, unlock, grip, creak, slip, jam, release, action, win };
})();
