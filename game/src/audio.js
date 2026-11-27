// Tiny synthesized sounds (Web Audio, no files, no network). Created lazily on the first
// user gesture, so autoplay rules never block the game; every call is guarded, so a
// browser without audio just plays silent. In screenshot (?shot=) mode the game never
// creates an audio context at all.
export function createAudio(enabled) {
  let context = null;

  function ensure() {
    if (!enabled || context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, duration, type, volume, slideTo) {
    const ctx = ensure();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  return {
    unlock() {
      ensure();
    },
    jump() {
      tone(320, 0.16, 'sine', 0.12, 640);
    },
    corn() {
      tone(880, 0.09, 'triangle', 0.12, 1320);
    },
    feather() {
      tone(660, 0.12, 'triangle', 0.12, 990);
      setTimeout(() => tone(990, 0.14, 'triangle', 0.1, 1320), 90);
    },
    stumble() {
      tone(180, 0.22, 'sawtooth', 0.14, 70);
    },
    caught() {
      tone(392, 0.18, 'triangle', 0.14, 370);
      setTimeout(() => tone(311, 0.2, 'triangle', 0.14, 294), 170);
      setTimeout(() => tone(233, 0.4, 'triangle', 0.14, 220), 360);
    },
    escaped() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((freq, index) => {
        setTimeout(() => tone(freq, 0.22, 'triangle', 0.13), index * 130);
      });
    },
  };
}
