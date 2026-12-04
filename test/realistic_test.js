// More realistic piano + room: detuned unison strings (beating), two-stage decay, early reflections,
// quiet-room noise, plus clicks/thumps/breaths in silences. Counts correct notes and extras.
const C = require(process.env.CORE || require('path').join(__dirname, '../src/core.js'));
let seed = +(process.env.SEED || 21);
const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const SR = 48000;
function render(events, total, opt){
  const len = Math.ceil(total * SR), y = new Float32Array(len);
  for (const o of events){
    const f0 = 440 * Math.pow(2, (o.m - 69) / 12), st = Math.floor(o.t * SR);
    const strings = o.m < 40 ? 1 : o.m < 52 ? 2 : 3;
    for (let h = 1; h <= 12; h++){
      const fh = h * f0 * Math.sqrt(1 + 0.0004 * h * h); if (fh > SR / 2.2) break;
      let amp = 1 / Math.pow(h, 1.05); if (h === 1) amp *= (o.m < 55 ? 0.35 : 0.8);   // phone mic: weak low fundamentals
      const tau1 = 0.35 / (1 + 0.3 * h), tau2 = 2.5 / (1 + 0.25 * h);
      for (let s = 0; s < strings; s++){
        const det = (s - (strings - 1) / 2) * (0.6 + 1.2 * rnd()) * (1 + h * 0.15);   // Hz of mistuning -> beating
        const f = fh + det, ph = rnd() * 6.28, w = 2 * Math.PI * f / SR;
        const n = Math.min(len - st, Math.floor((o.off + 0.6) * SR));
        for (let i = 0; i < n; i++){
          const tt = i / SR;
          let env = Math.min(1, tt / 0.003) * (0.7 * Math.exp(-tt / tau1) + 0.3 * Math.exp(-tt / tau2));
          if (tt > o.off) env *= Math.exp(-(tt - o.off) / (opt.release || 0.12));
          y[st + i] += o.vel * 0.12 * amp / strings * env * Math.sin(w * i + ph);
        }
      }
    }
    // hammer/key thump
    for (let i = 0; i < 0.012 * SR && st + i < len; i++) y[st + i] += o.vel * 0.01 * (rnd() * 2 - 1) * Math.exp(-i / (0.003 * SR));
  }
  // early reflections
  const out = new Float32Array(len);
  const taps = [[0, 1], [0.019, 0.35], [0.031, 0.25], [0.047, 0.18], [0.071, 0.12], [0.097, 0.08]];
  for (const [d, g] of taps){ const k = Math.floor(d * SR); for (let i = k; i < len; i++) out[i] += g * y[i - k]; }
  // room noise: pinkish + hum
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < len; i++){
    const wn = rnd() * 2 - 1; b0 = 0.997 * b0 + 0.029 * wn; b1 = 0.985 * b1 + 0.032 * wn; b2 = 0.95 * b2 + 0.048 * wn;
    out[i] += opt.noise * (b0 + b1 + b2 + 0.2 * wn) + opt.noise * 0.4 * Math.sin(2 * Math.PI * 60 * i / SR);
  }
  // stray non-note sounds in the silences
  for (const s of opt.junk || []){
    const st = Math.floor(s.t * SR);
    if (s.type === 'click') for (let i = 0; i < 0.004 * SR; i++) out[st + i] += s.a * (rnd() * 2 - 1) * Math.exp(-i / (0.0008 * SR));
    if (s.type === 'thump') for (let i = 0; i < 0.15 * SR; i++) out[st + i] += s.a * Math.sin(2 * Math.PI * 55 * i / SR) * Math.exp(-i / (0.03 * SR));
    if (s.type === 'breath') { let lp = 0; for (let i = 0; i < 0.6 * SR; i++){ lp = 0.9 * lp + 0.1 * (rnd() * 2 - 1); out[st + i] += s.a * lp * Math.sin(Math.PI * i / (0.6 * SR)); } }
  }
  return out;
}
function live(y, fps){
  // mimic the app: calibrate on the first 0.7 s, gate = floor * (12 - sens) with sens 7
  const ev = [], hop = Math.round(SR / fps); const cal = [];
  for (let end = 4096; end <= 0.7 * SR; end += hop) cal.push(C.analyzeWindow(y.subarray(end - 4096, end), SR).rms);
  cal.sort((a, b) => a - b); const floor = Math.max(0.0006, cal[cal.length >> 1]); const gate = Math.max(0.0025, floor * 5);
  const tr = C.makeTracker((m, t) => ev.push({m, t}));
  for (let end = Math.round(0.7 * SR); end <= y.length; end += hop){
    const w = C.analyzeWindow(y.subarray(end - 4096, end), SR);
    tr.frame(end / SR, w.rms, w.rms > gate ? C.yin(w.x, w.srd) : null, gate, w.hf, w.spec, w.srd);
  }
  return ev;
}
const LOW = +(process.env.LOW || 0);   // LOW=1 plays every song an octave down (bass clef range)
const P = s => C.parseNotes(s).notes.map(n => LOW ? Object.assign({}, n, {midi: n.midi - 12 * LOW}) : n);
function scenario(name, notesTxt, bpm, style, opt){
  const notes = P(notesTxt), spb = 60 / bpm; let t = 1.5; const evs = [];
  notes.forEach((n, i) => {
    const dur = n.b * spb * (0.92 + 0.16 * rnd());
    const off = style === 'lift' ? dur * 0.8 : style === 'hold' ? dur + 0.05 : 6;
    evs.push({t, m: n.midi, vel: 0.45 + 0.55 * rnd(), off}); t += dur;
  });
  const total = t + 4;
  const junk = [];
  if (opt.junk) for (let k = 0; k < 6; k++) junk.push({t: total - 3.5 + k * 0.5, type: ['click', 'thump', 'breath'][k % 3], a: opt.junk});
  const y = render(evs, total + 0.2, {noise: opt.noise, junk, release: opt.release});
  const ev = live(y, 60);
  const al = C.alignNotes(notes.map(n => n.midi), ev.map(e => e.m), !!process.env.ANYOCT);
  const ok = al.res.filter(r => r.s === 'ok').length;
  // extras: include junk-time detections (alignment treats trailing as free, so count them separately)
  const tail = ev.filter(e => e.t > t + 0.8).length;
  return {name, ok, n: notes.length, extra: al.extra, tail, ev, notes};
}
const songs = {
  mary: 'E4 D4 C4 D4 E4 E4 E4:2 D4 D4 D4:2 E4 G4 G4:2 E4 D4 C4 D4 E4 E4 E4 E4 D4 D4 E4 D4 C4:4',
  ode: 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4:1.5 D4:0.5 D4:2',
  silent: 'G4:1.5 A4:0.5 G4 E4:3 G4:1.5 A4:0.5 G4 E4:3 D5:2 D5 B4:3 C5:2 C5 G4:3',
  bday: 'G3:0.75 G3:0.25 A3 G3 C4 B3:2 G3:0.75 G3:0.25 A3 G3 D4 C4:2',
  elise: 'E5:0.5 D#5:0.5 E5:0.5 D#5:0.5 E5:0.5 B4:0.5 D5:0.5 C5:0.5 A4:1.5 C4:0.5 E4:0.5 A4:0.5 B4:1.5',
  prelude: 'C4:0.5 E4:0.5 G4:0.5 C5:0.5 E5:0.5 G4:0.5 C5:0.5 E5:0.5 C4:0.5 D4:0.5 A4:0.5 D5:0.5 F5:0.5 A4:0.5 D5:0.5 F5:0.5',
};
const tot = {ok: 0, n: 0, extra: 0, tail: 0};
const bpms = (process.env.BPMS || '60,100,150').split(',').map(Number);
for (const style of ['lift', 'hold', 'pedal']) for (const bpm of bpms){
  const parts = [];
  for (const [nm, txt] of Object.entries(songs)){
    const r = scenario(nm, txt, bpm, style, {noise: +(process.env.NOISE || 0.0008), junk: 0.03});
    tot.ok += r.ok; tot.n += r.n; tot.extra += r.extra; tot.tail += r.tail;
    if (r.ok < r.n || r.extra || r.tail) parts.push(`${nm} ${r.ok}/${r.n}+${r.extra}${r.tail ? ' junk' + r.tail : ''}`);
    if (process.env.SHOW === `${style}:${bpm}:${nm}`){ console.log('want', r.notes.map(n => C.midiName(n.midi)).join(' ')); console.log('got ', r.ev.map(e => C.midiName(e.m) + '@' + e.t.toFixed(2)).join(' ')); }
  }
  console.log(style.padEnd(5), String(bpm).padStart(3), 'bpm', parts.join(', ') || 'all clean');
}
console.log('TOTAL', `${tot.ok}/${tot.n}`, 'extra', tot.extra, 'junk-triggered', tot.tail);
