// A tiny instrument rack. No audio files, timers or network requests.
let context, output;
const notes = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];
export function soundOn(enabled) {
  try {
    if (!context && enabled) {
      context = new (window.AudioContext || window.webkitAudioContext)();
      output = context.createGain();
      output.connect(context.destination);
    }
    if (!context) return;
    if (enabled && context.state === 'suspended') context.resume().catch(() => {});
    output.gain.value = enabled ? 0.47 : 0;
  } catch {
    /* Sound is optional on restricted browsers. */
  }
}
function tone(hz, to, len, vol = 0.2, delay = 0, wave = 'sine') {
  if (!context || !output?.gain.value) return;
  const start = context.currentTime + delay,
    osc = context.createOscillator(),
    env = context.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(hz, start);
  osc.frequency.exponentialRampToValueAtTime(to, start + len);
  env.gain.setValueAtTime(0.0001, start);
  env.gain.exponentialRampToValueAtTime(vol, start + 0.009);
  env.gain.exponentialRampToValueAtTime(0.0001, start + len);
  osc.connect(env);
  env.connect(output);
  osc.start(start);
  osc.stop(start + len + 0.02);
}
export function sound(id, n = 0) {
  switch (id) {
    case 'shoot':
      tone(260, 960, 0.28, 0.32);
      tone(96, 48, 0.24, 0.28);
      break;
    case 'pop': {
      const note = notes[Math.min(notes.length - 1, n - 1)];
      tone(note * 0.6, note, 0.07, 0.24);
      tone(note, note, 0.26, 0.17, 0.02);
      break;
    }
    case 'star':
      [784, 1047, 1319].forEach((f, i) => tone(f, f, 0.49, 0.19, i * 0.065));
      break;
    case 'split':
      [392, 523, 659, 784, 1047, 1568].forEach((f, i) =>
        tone(f, f * 1.02, 0.34, 0.24, 0.049 * i, 'triangle'),
      );
      break;
    case 'catch':
      tone(157, 62, 0.36, 0.29, 0, 'triangle');
      tone(243, 620, 0.32, 0.16, 0.14, 'triangle');
      tone(1047, 1047, 0.44, 0.16, 0.27);
      break;
    case 'cat':
      tone(470, 917, 0.19, 0.16, 0, 'triangle');
      tone(910, 388, 0.5, 0.2, 0.1, 'triangle');
      break;
    case 'duck':
      for (const t of [0, 0.19]) {
        tone(355, 205, 0.18, 0.17, t, 'square');
        tone(581, 362, 0.15, 0.11, t);
      }
      break;
    case 'cheer':
      [523, 659, 784, 1047, 880, 1047, 1319, 1568].forEach((f, i) => {
        tone(f, f, 0.49, 0.24, i * 0.112);
        tone(f * 0.5, f * 0.5, 0.46, 0.2, i * 0.112, 'triangle');
      });
      break;
    case 'click':
      tone(570, 920, 0.15, 0.24);
      break;
  }
}
