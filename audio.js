// Звуки синтезируются WebAudio — никаких файлов не нужно.
let ctx = null;
let master = null;
let muted = false;
try { muted = typeof localStorage !== 'undefined' && localStorage.getItem('aero-muted') === '1'; } catch (e) { /* ignore */ }

function ac() {
  if (muted) return null;
  if (!ctx) {
    const A = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!A) return null;
    try {
      ctx = new A();
      master = ctx.createGain();
      master.gain.value = 0.55;
      master.connect(ctx.destination);
    } catch (e) { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(f, d, type = 'sine', v = 0.15, to = null, delay = 0) {
  const c = ac();
  if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + d + 0.05);
}

function noise(d, v = 0.1, freq = 2000, type = 'lowpass', delay = 0) {
  const c = ac();
  if (!c) return;
  const len = Math.floor(c.sampleRate * d);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = c.createBufferSource();
  s.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  const g = c.createGain();
  g.gain.value = v;
  s.connect(f);
  f.connect(g);
  g.connect(master);
  s.start(c.currentTime + delay);
}

export const sfx = {
  click() { tone(660, 0.07, 'sine', 0.1, 990); },
  tab() { tone(440, 0.06, 'triangle', 0.1, 660); },
  pop() { tone(520, 0.09, 'sine', 0.13, 1100); },
  ding() { tone(1318, 0.4, 'sine', 0.13); tone(1760, 0.55, 'sine', 0.09, null, 0.09); },
  coin() { tone(988, 0.1, 'square', 0.06); tone(1319, 0.35, 'square', 0.06, null, 0.09); },
  thud() { tone(140, 0.12, 'sine', 0.2, 60); noise(0.06, 0.05, 600); },
  soft() { tone(200, 0.08, 'sine', 0.1, 120); },
  sizzle() { noise(0.35, 0.05, 5000, 'highpass'); },
  splash() { noise(0.2, 0.08, 1800, 'bandpass'); },
  pour() { noise(0.12, 0.04, 3200, 'bandpass'); },
  whoosh() { noise(0.25, 0.06, 900, 'bandpass'); },
  flip() { tone(300, 0.2, 'triangle', 0.1, 700); },
  bad() { tone(220, 0.25, 'sawtooth', 0.07, 110); },
  fizz() { noise(0.15, 0.035, 6000, 'highpass'); },
};

export function setMuted(m) {
  muted = m;
  try { localStorage.setItem('aero-muted', m ? '1' : '0'); } catch (e) { /* ignore */ }
}
export function isMuted() { return muted; }
