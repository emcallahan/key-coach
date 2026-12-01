const fs = require('fs');
const C = require('../src/core.js');
let seed = 99; const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function synth(notes, sr, bpm, lead, opts){
  opts = opts || {};
  const spb = 60 / bpm; let t = lead; const on = [];
  for (const n of notes){ on.push({t, midi: n.midi, vel: 0.65 + 0.35 * rnd(), dur: n.b * spb}); t += n.b * spb; }
  const len = Math.ceil((t + 2) * sr), y = new Float32Array(len);
  for (const o of on){
    const f0 = 440 * Math.pow(2, (o.midi - 69) / 12), st = Math.floor(o.t * sr);
    for (let h = 1; h <= 10; h++){
      const fh = h * f0 * Math.sqrt(1 + 0.0004 * h * h); if (fh > sr / 2.2) break;
      const amp = 1 / Math.pow(h, 1.1), tau = 0.7 / (1 + 0.35 * h), off = o.dur * 0.9, ph = rnd() * 6.28;
      for (let i = 0; i < 1.5 * sr && st + i < len; i++){ const tt = i / sr; let env = Math.min(1, tt / 0.004) * Math.exp(-tt / tau); if (tt > off) env *= Math.exp(-(tt - off) / 0.04); y[st + i] += o.vel * 0.2 * amp * env * Math.sin(2 * Math.PI * fh * tt + ph); }
    }
  }
  for (let i = 0; i < len; i++) y[i] += 0.002 * (rnd() * 2 - 1);
  // stray noise burst (a cough-like thing) before the song in the "recording"
  if (opts.junk) for (let i = Math.floor(0.6 * sr); i < 0.75 * sr; i++) y[i] += 0.05 * (rnd() * 2 - 1);
  return y;
}
function wav(y, sr, path){
  const b = Buffer.alloc(44 + y.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + y.length * 2, 4); b.write('WAVE', 8); b.write('fmt ', 12);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(y.length * 2, 40);
  for (let i = 0; i < y.length; i++) b.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(y[i] * 32767))), 44 + i * 2);
  fs.writeFileSync(path, b);
}
const mary = C.parseNotes('E4 D4 C4 D4 E4 E4 E4:2 D4 D4 D4:2 E4 G4 G4:2 E4 D4 C4 D4 E4 E4 E4 E4 D4 D4 E4 D4 C4:4').notes;
wav(synth(mary, 48000, 80, 2.5), 48000, 'test/mic_mary.wav');
// recording with 2 mistakes: note 5 (E->F) and drop note 12 (G)
const bad = mary.map(n => Object.assign({}, n)); bad[4].midi = 65; bad.splice(11, 1);
wav(synth(bad, 44100, 100, 1.0, {junk: 1}), 44100, 'test/rec_mary_mistakes.wav');
// a small MIDI file: track 1 melody (Ode to Joy start), track 2 chords, + drums on ch 10
function vlq(n){ const b = [n & 0x7f]; while (n >>= 7) b.unshift((n & 0x7f) | 0x80); return b; }
function track(evts, name){ const d = []; if (name){ d.push(0, 0xFF, 3, name.length, ...Buffer.from(name)); } let last = 0; for (const e of evts){ d.push(...vlq(e.t - last), ...e.b); last = e.t; } d.push(0, 0xFF, 0x2F, 0); return Buffer.concat([Buffer.from('MTrk'), Buffer.from([d.length >>> 24, (d.length >> 16) & 255, (d.length >> 8) & 255, d.length & 255]), Buffer.from(d)]); }
const ode = [64,64,65,67,67,65,64,62,60,60,62,64,64,62,62]; const evm = []; ode.forEach((m, i) => { evm.push({t: i * 480, b: [0x90, m, 90]}); evm.push({t: i * 480 + 400, b: [0x80, m, 0]}); });
const evc = []; for (let i = 0; i < 4; i++){ for (const m of [48, 52, 55]) evc.push({t: i * 1920, b: [0x91, m, 70]}); for (const m of [48, 52, 55]) evc.push({t: i * 1920 + 1800, b: [0x81, m, 0]}); evc.push({t: i*1920+10, b:[0x99, 36, 100]}); evc.push({t: i*1920+100, b:[0x89, 36, 0]}); }
evc.sort((a, b) => a.t - b.t);
const hdr = Buffer.from([0x4d,0x54,0x68,0x64,0,0,0,6,0,1,0,2,0x01,0xE0]);
fs.writeFileSync('test/ode.mid', Buffer.concat([hdr, track(evm, 'Melody'), track(evc, 'Chords')]));
const p = (b => C.parseMidi(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)))(fs.readFileSync('test/ode.mid'));
console.log('midi tracks', p.tracks.map(t => t.name + ':' + t.notes.length), 'melody', C.notesToText(C.melodyFromMidi(p.tracks[0].notes, p.div)));
console.log('top line all', C.notesToText(C.melodyFromMidi(p.tracks.flatMap(t => t.notes), p.div)).slice(0, 80));
