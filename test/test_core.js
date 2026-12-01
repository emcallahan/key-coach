const C = require('../src/core.js');
let seed = 12345; Math.random = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

function synth(notes, sr, bpm, opts){
  opts = opts || {};
  const spb = 60 / bpm; let t = 0.4; const onsets = [];
  for (const n of notes){ onsets.push({t, midi: n.midi, vel: 0.6 + 0.4 * Math.random(), dur: n.b * spb}); t += n.b * spb; }
  const len = Math.ceil((t + 1.5) * sr), y = new Float32Array(len);
  const ring = opts.ring || 1.4;
  for (const o of onsets){
    const f0 = 440 * Math.pow(2, (o.midi - 69) / 12), start = Math.floor(o.t * sr), n = Math.floor(ring * sr);
    for (let h = 1; h <= 10; h++){
      const fh = h * f0 * Math.sqrt(1 + 0.0004 * h * h);
      if (fh > sr / 2.2) break;
      let amp = 1 / Math.pow(h, 1.1);
      if (h === 1) amp *= opts.weakFund || 1;
      const tau = 0.7 / (1 + 0.35 * h), ph = Math.random() * 6.28;
      const off = opts.damp ? o.dur * 0.92 : 99;
      for (let i = 0; i < n && start + i < len; i++){
        const tt = i / sr; let env = Math.min(1, tt / 0.004) * Math.exp(-tt / tau);
        if (tt > off) env *= Math.exp(-(tt - off) / 0.03);
        y[start + i] += o.vel * 0.15 * amp * env * Math.sin(2 * Math.PI * fh * tt + ph);
      }
    }
  }
  const noise = opts.noise || 0.002;
  for (let i = 0; i < len; i++) y[i] += noise * (Math.random() * 2 - 1);
  if (opts.hum) for (let i = 0; i < len; i++) y[i] += opts.hum * Math.sin(2 * Math.PI * 60 * i / sr);
  return {y, onsets};
}

function liveSim(y, sr, gate){
  const events = [], tr = C.makeTracker((m, t) => events.push({midi: m, t}));
  const hop = Math.round(sr / 60);
  for (let end = 4096; end <= y.length; end += hop){
    const w = C.analyzeWindow(y.subarray(end - 4096, end), sr);
    const est = w.rms > gate ? C.yin(w.x, w.srd) : null;
    tr.frame(end / sr, w.rms, est, gate, w.hf, w.spec, w.srd);
  }
  return events;
}

const songs = {
  mary: 'E4 D4 C4 D4 E4 E4 E4:2 D4 D4 D4:2 E4 G4 G4:2 E4 D4 C4 D4 E4 E4 E4 E4 D4 D4 E4 D4 C4:4',
  bday: 'G3:0.75 G3:0.25 A3 G3 C4 B3:2 G3:0.75 G3:0.25 A3 G3 D4 C4:2 G3:0.75 G3:0.25 G4 E4 C4 B3 A3:2 F4:0.75 F4:0.25 E4 C4 D4 C4:2',
  elise: 'E5:0.5 D#5:0.5 E5:0.5 D#5:0.5 E5:0.5 B4:0.5 D5:0.5 C5:0.5 A4:1.5 C4:0.5 E4:0.5 A4:0.5 B4:1.5 E4:0.5 G#4:0.5 B4:0.5 C5:1.5',
  silent: 'G4:1.5 A4:0.5 G4 E4:3 G4:1.5 A4:0.5 G4 E4:3 D5:2 D5 B4:3 C5:2 C5 G4:3',
  jingle: 'E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4:1.5 D4:0.5 E4:4 F4 F4 F4:1.5 F4:0.5 F4 E4 E4 E4:0.5 E4:0.5',
};

let totalOk = 0, totalN = 0;
(async () => {
  for (const sr of [48000, 44100]){
    for (const [name, txt] of Object.entries(songs)){
      for (const cfg of [{bpm: 90, damp: 1}, {bpm: 140, damp: 1}, {bpm: 90, damp: 1, weakFund: 0.25, noise: 0.006, hum: 0.01}, {bpm: 90}, {bpm: 130}, {bpm: 90, weakFund: 0.25, noise: 0.006, hum: 0.01}]){
        const notes = C.parseNotes(txt).notes;
        const {y} = synth(notes, sr, cfg.bpm, cfg);
        const ev = await C.analyzeRecording(y, sr);
        const exp = notes.map(n => n.midi);
        const al = C.alignNotes(exp, ev.map(e => e.midi), false);
        const ok = al.res.filter(r => r.s === 'ok').length;
        const live = liveSim(y, sr, +(process.env.G || 0.006));
        const al2 = C.alignNotes(exp, live.map(e => e.midi), false);
        const ok2 = al2.res.filter(r => r.s === 'ok').length;
        totalOk += ok + ok2; totalN += 2 * exp.length;
        const flag = (ok < exp.length || ok2 < exp.length || al.extra || al2.extra) ? '  <--' : '';
        console.log(`${sr} ${name.padEnd(7)} bpm${cfg.bpm}${cfg.damp ? ' lift ' : ' pedal'}${cfg.weakFund ? ' weak' : '     '} offline ${ok}/${exp.length} extra ${al.extra} | live ${ok2}/${exp.length} extra ${al2.extra}${flag}`);
        if (flag && process.env.V && (!process.env.F || (name+(cfg.damp?'lift':'pedal')+cfg.bpm).includes(process.env.F))){
          console.log(' exp ', exp.map(m => C.midiName(m)).join(' '));
          console.log(' off ', ev.map(e => C.midiName(e.midi)).join(' '));
          console.log(' live', live.map(e => C.midiName(e.midi)).join(' '));
        }
      }
    }
  }
  console.log('overall', totalOk, '/', totalN);

  // timing
  const notes = C.parseNotes(songs.mary + ' ' + songs.mary + ' ' + songs.mary).notes;
  const {y} = synth(notes, 48000, 90);
  const t0 = Date.now(); await C.analyzeRecording(y, 48000);
  console.log('offline analysis of', (y.length / 48000).toFixed(1), 's took', Date.now() - t0, 'ms');
  const w = new Float32Array(4096).map(() => Math.random() * 0.1);
  const t1 = Date.now(); for (let i = 0; i < 600; i++){ const a = C.analyzeWindow(w, 48000); C.yin(a.x, a.srd); }
  console.log('live frame avg', ((Date.now() - t1) / 600).toFixed(3), 'ms');

  // alignment sanity
  const e = [64, 62, 60, 62, 64, 64, 64];
  console.log(JSON.stringify(C.alignNotes(e, [50, 64, 62, 61, 62, 64, 64, 70], false)));
})();
