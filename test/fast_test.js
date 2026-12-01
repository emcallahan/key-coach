const C = require(process.env.CORE || require('path').join(__dirname, '../src/core.js'));
let seed = 11; const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function synth(midis, sr, step, style){
  let t = 0.6; const on = [];
  for (const m of midis){ on.push({t, m, vel: 0.5 + 0.5 * rnd()}); t += step * (0.9 + 0.2 * rnd()); }
  const len = Math.ceil((t + 1.5) * sr), y = new Float32Array(len);
  on.forEach((o, k) => {
    const next = on[k + 1] ? on[k + 1].t - o.t : 1;
    const off = style === 'lift' ? next * 0.85 : style === 'legato' ? next + 0.06 : 9;   // pedal = rings on
    const f0 = 440 * Math.pow(2, (o.m - 69) / 12), st = Math.floor(o.t * sr);
    for (let h = 1; h <= 10; h++){
      const fh = h * f0 * Math.sqrt(1 + 0.0004 * h * h); if (fh > sr / 2.2) break;
      const amp = 1 / Math.pow(h, 1.1), tau = 0.7 / (1 + 0.35 * h), ph = rnd() * 6.28;
      for (let i = 0; i < 1.5 * sr && st + i < len; i++){
        const tt = i / sr; let env = Math.min(1, tt / 0.004) * Math.exp(-tt / tau);
        if (tt > off) env *= Math.exp(-(tt - off) / 0.05);
        y[st + i] += o.vel * 0.15 * amp * env * Math.sin(2 * Math.PI * fh * tt + ph);
      }
    }
  });
  const nz = +(process.env.NOISE || 0.002); for (let i = 0; i < len; i++) y[i] += nz * (rnd() * 2 - 1);
  return y;
}
function live(y, sr, fps){
  const ev = [], tr = C.makeTracker(m => ev.push(m)), hop = Math.round(sr / fps), gate = Math.max(0.0025, +(process.env.NOISE || 0.002) * 0.58 * 5);
  for (let end = 4096; end <= y.length; end += hop){
    const w = C.analyzeWindow(y.subarray(end - 4096, end), sr);
    tr.frame(end / sr, w.rms, w.rms > gate ? C.yin(w.x, w.srd) : null, gate, w.hf, w.spec, w.srd);
  }
  return ev;
}
const P = s => C.parseNotes(s).notes.map(n => n.midi);
const seqs = {
  scale: P('C4 D4 E4 F4 G4 A4 B4 C5 D5 E5 D5 C5 B4 A4 G4 F4 E4 D4 C4'),
  arpeggio: P('C4 E4 G4 C5 E5 G4 C5 E5 C4 D4 A4 D5 F5 A4 D5 F5 B3 D4 G4 D5 F5 G4 D5 F5'),
  elise: P('E5 D#5 E5 D#5 E5 B4 D5 C5 A4 C4 E4 A4 B4 E4 G#4 B4 C5 E4 E5 D#5 E5 D#5 E5 B4 D5 C5 A4'),
  repeats: P('C4 C4 C4 C4 D4 D4 D4 D4 E4 E4 E4 E4 G4 G4 G4 G4'),
  leaps: P('E5 C4 G4 C5 A3 E5 D4 B4 G3 F5 C4 E5'),
};
let grand = [0, 0, 0];
const steps = (process.env.STEPS || '0.25,0.18,0.14,0.11').split(',').map(Number);
for (const style of ['lift', 'legato', 'pedal']){
  for (const step of steps){
    let ok = 0, n = 0, extra = 0; const bad = [];
    for (const [name, seq] of Object.entries(seqs)){
      const y = synth(seq, 48000, step, style);
      const ev = live(y, 48000, 60);
      const al = C.alignNotes(seq, ev, false);
      const k = al.res.filter(r => r.s === 'ok').length;
      ok += k; n += seq.length; extra += al.extra;
      if (k < seq.length || al.extra) bad.push(`${name} ${k}/${seq.length}+${al.extra}`);
    }
    grand[0] += ok; grand[1] += n; grand[2] += extra;
    console.log(style.padEnd(7), (1 / step).toFixed(1).padStart(4) + ' notes/s', `${ok}/${n}`, 'extra', extra, bad.length ? ' | ' + bad.join(', ') : '');
  }
}
console.log('TOTAL', grand[0] + '/' + grand[1], 'extra', grand[2]);
if (process.env.SHOW){
  const [style, step, name] = process.env.SHOW.split(':'); const seq = seqs[name];
  seed = 11; const y = synth(seq, 48000, +step, style); const ev = live(y, 48000, 60);
  console.log('want', seq.map(m => C.midiName(m)).join(' ')); console.log('got ', ev.map(m => C.midiName(m)).join(' '));
}
