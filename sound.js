(() => {
  "use strict";

  const outputLevel = 0.65;
  let enabled = false;
  let context;
  let master;
  let noise;
  let resuming = false;
  let lastCreak = -Infinity;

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

  function grip() {
    if (!ready()) return;
    const at = context.currentTime;
    grit(at, 0.065, 3400, 1150, 1.25, 0.115);
    tone(at, 0.065, 760, 610, 0.032, "triangle");
    grit(at + 0.021, 0.08, 980, 510, 1.2, 0.075);
  }

  function creak(intensity) {
    if (!ready()) return;
    const at = context.currentTime;
    if (at - lastCreak < 0.085) return;
    const force = Math.min(1, Math.max(0, Number(intensity) || 0));
    if (force === 0) return;
    lastCreak = at;
    const pitch = 510 + force * 1050 + Math.random() * 320;
    grit(at, 0.09 + force * 0.06, pitch, pitch * 0.54, 2 + force * 4, 0.027 + force * 0.095, 0.012);
    tone(at, 0.085, pitch * 0.58, pitch * 0.43, 0.008 + force * 0.021, "triangle");
  }

  function slip() {
    if (!ready()) return;
    const at = context.currentTime;
    grit(at, 0.155, 2320, 280, 1.8, 0.15, 0.009);
    tone(at + 0.019, 0.104, 210, 89, 0.071, "triangle");
  }

  function release() {
    if (!ready()) return;
    const at = context.currentTime;
    tone(at, 0.13, 167, 53, 0.26);
    grit(at, 0.185, 1800, 380, 0.8, 0.27);
    tone(at + 0.066, 0.19, 1190, 1050, 0.04, "triangle");
    grit(at + 0.086, 0.095, 2800, 1450, 2.2, 0.082);
  }

  function win() {
    if (!ready()) return;
    const at = context.currentTime + 0.27;
    [523.25, 659.25, 783.99].forEach((note, i) => {
      tone(at + i * 0.084, 0.32, note, note, 0.052);
    });
  }

  window.NailSound = { setEnabled, unlock, grip, creak, slip, release, win };
})();
