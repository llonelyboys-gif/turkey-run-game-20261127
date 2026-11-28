// All sound is synthesised with WebAudio oscillators — no audio files, no network.
// The synth stays silent until the first user gesture (browsers demand that), and
// screenshot staging never wakes it at all.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    } catch {
      context = null;
    }
    return context;
  }

  function tone({ frequency, endFrequency, duration, type = 'sine', volume = 0.12, delay = 0 }) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx || ctx.state === 'suspended') return;
    const start = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.05);
  }

  return {
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    jump() {
      tone({ frequency: 300, endFrequency: 620, duration: 0.16, type: 'triangle', volume: 0.1 });
    },
    corn() {
      tone({ frequency: 880, duration: 0.09, type: 'sine', volume: 0.11 });
      tone({ frequency: 1318, duration: 0.12, type: 'sine', volume: 0.09, delay: 0.07 });
    },
    feather() {
      tone({ frequency: 523, endFrequency: 1568, duration: 0.28, type: 'triangle', volume: 0.11 });
    },
    hit() {
      tone({ frequency: 220, endFrequency: 55, duration: 0.3, type: 'sawtooth', volume: 0.16 });
      tone({ frequency: 110, endFrequency: 40, duration: 0.35, type: 'square', volume: 0.08, delay: 0.02 });
    },
    caught() {
      tone({ frequency: 392, duration: 0.18, type: 'sawtooth', volume: 0.13 });
      tone({ frequency: 311, duration: 0.18, type: 'sawtooth', volume: 0.13, delay: 0.18 });
      tone({ frequency: 233, duration: 0.45, type: 'sawtooth', volume: 0.14, delay: 0.36 });
    },
    escape() {
      [523, 659, 784, 1046].forEach((frequency, index) => {
        tone({ frequency, duration: 0.22, type: 'triangle', volume: 0.12, delay: index * 0.13 });
      });
    },
    click() {
      tone({ frequency: 660, duration: 0.06, type: 'square', volume: 0.06 });
    },
  };
}
