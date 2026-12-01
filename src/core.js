/* ---- Key Coach core: notes, pitch detection, note tracking, alignment, MIDI ---- */
const LETTERS = ['C','D','E','F','G','A','B'];
const PC_OF = {C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const SHARP_SPELL = [[0,0],[0,1],[1,0],[1,1],[2,0],[3,0],[3,1],[4,0],[4,1],[5,0],[5,1],[6,0]];

function noteFromMidi(m, beats){
  const pc = ((m % 12) + 12) % 12, sp = SHARP_SPELL[pc];
  return {midi:m, l:sp[0], a:sp[1], o:Math.floor(m/12)-1, b:beats||1};
}
function noteName(n, withOct){
  return LETTERS[n.l] + (n.a>0?'♯':n.a<0?'♭':'') + (withOct===false?'':n.o);
}
function midiName(m, withOct){ return noteName(noteFromMidi(m), withOct); }
function isBlack(m){ return [1,3,6,8,10].includes(((m%12)+12)%12); }

/* Text notation: "C4 D4 E4:2 | F#4 Bb3:0.5". Octave optional (defaults to 4). R = rest (skipped). */
function parseNotes(text){
  const notes = [], bad = [];
  for (const tok of String(text).split(/[\s,]+/)){
    if (!tok || tok === '|') continue;
    if (/^[Rr](:\d*\.?\d+)?$/.test(tok)) continue;
    const m = /^([A-Ga-g])([#b♯♭]?)(\d)?(?::(\d*\.?\d+))?$/.exec(tok);
    if (!m){ bad.push(tok); continue; }
    const L = m[1].toUpperCase(), a = (m[2]==='#'||m[2]==='♯') ? 1 : (m[2]==='b'||m[2]==='♭') ? -1 : 0;
    const o = m[3] ? +m[3] : 4, b = m[4] ? Math.max(0.125, Math.min(8, +m[4])) : 1;
    notes.push({midi: 12*(o+1) + PC_OF[L] + a, l: LETTERS.indexOf(L), a, o, b});
  }
  return {notes, bad};
}
function notesToText(notes){
  return notes.map(n => LETTERS[n.l] + (n.a>0?'#':n.a<0?'b':'') + n.o + (n.b!==1 ? ':' + (+n.b.toFixed(3)) : '')).join(' ');
}

/* Boxcar decimation: cheap low-pass + downsample so YIN runs fast on phones. */
function decimate(x, k, from){
  from = from || 0;
  if (k <= 1) return from ? x.subarray(from) : x;
  const n = Math.floor((x.length - from) / k), y = new Float32Array(n);
  for (let i = 0, p = from; i < n; i++){ let s = 0; for (let j = 0; j < k; j++) s += x[p++]; y[i] = s / k; }
  return y;
}

/* YIN pitch estimate on x (sample rate sr). Returns {midi, freq, clarity} or null. */
const MIN_F = 70, MAX_F = 1400;
function yin(x, sr){
  const tauMin = Math.max(2, Math.floor(sr / MAX_F)), tauMax = Math.floor(sr / MIN_F);
  const W = x.length - tauMax - 1;
  if (W < tauMax) return null;
  const d = new Float32Array(tauMax + 2);
  for (let tau = 1; tau <= tauMax + 1; tau++){
    let s = 0;
    for (let j = 0; j < W; j++){ const v = x[j] - x[j + tau]; s += v * v; }
    d[tau] = s;
  }
  let run = 0; d[0] = 1;
  for (let tau = 1; tau <= tauMax + 1; tau++){ run += d[tau]; d[tau] = run > 0 ? d[tau] * tau / run : 1; }
  // Local minima of the normalized difference. With two notes sounding (new note + previous one still
  // ringing) the deepest dip is often their shared sub-harmonic, so take the shortest period whose dip
  // is close to the best one instead of the deepest dip.
  let dmin = 1e9;
  const mins = [];
  for (let t = tauMin; t <= tauMax; t++){
    if (d[t] < 0.5 && d[t] <= d[t - 1] && d[t] <= d[t + 1]){ mins.push(t); if (d[t] < dmin) dmin = d[t]; }
  }
  if (!mins.length || dmin > 0.35) return null;
  const lim = Math.max(0.15, Math.min(0.3, dmin + 0.2));
  let tau = mins[0];
  for (const t of mins) if (d[t] <= lim){ tau = t; break; }
  const a = d[tau - 1], b = d[tau], c = d[tau + 1], den = a - 2 * b + c;
  const shift = den !== 0 ? Math.max(-1, Math.min(1, 0.5 * (a - c) / den)) : 0;
  const freq = sr / (tau + shift);
  return {freq, midi: 69 + 12 * Math.log2(freq / 440), clarity: 1 - b};
}

/* One analysis frame from a window of raw samples (most recent at the end). */
const TARGET_SR = 16000;
function analyzeWindow(raw, sr){
  const k = Math.max(1, Math.round(sr / TARGET_SR)), srd = sr / k;
  const need = Math.round(srd * 0.04) + Math.floor(srd / MIN_F) + 2;   // 40 ms window + max lag
  const from = Math.max(0, raw.length - need * k);
  const x = decimate(raw, k, from);
  const rn = Math.min(x.length - 1, Math.round(srd * 0.021));
  let s = 0, h = 0;
  for (let i = x.length - rn; i < x.length; i++){ s += x[i] * x[i]; const v = x[i] - x[i - 1]; h += v * v; }
  return {rms: Math.sqrt(s / rn), hf: Math.sqrt(h / rn), x, srd};
}

/* Turns a stream of frames into note events (onset- and pitch-change-based). */
function makeTracker(onNote){
  let hold = 0, hfHold = 0, lastT = 0;
  let lastOnset = -1, pending = null, lastMidi = null, lastNoteT = -1, peak = 0, quiet = 0, stable = {m: null, n: 0};
  function emit(m, t){ lastMidi = m; lastNoteT = t; stable = {m, n: 3}; onNote(m, t); }
  function settle(force){
    if (!pending) return;
    const v = pending.votes, n = v.length;
    if (n >= 3 && v[n-1] === v[n-2] && v[n-2] === v[n-3]){ emit(v[n-1], pending.t0); pending = null; return; }
    if (n >= 6 || force){
      const c = {}; let best = null;
      for (const m of v){ c[m] = (c[m] || 0) + 1; if (best === null || c[m] > c[best]) best = m; }
      if (best !== null && c[best] >= 2) emit(best, pending.t0);
      pending = null;
    }
  }
  return {
    frame(t, rms, est, gate, hf){
      // peak-hold envelope that decays like a piano note; a new key strike jumps above it,
      // while beating between two ringing notes stays under it
      const dt = Math.max(0, Math.min(0.1, t - lastT)); lastT = t;
      const prevHold = hold * Math.exp(-dt / 0.45);
      hold = Math.max(rms, prevHold);
      // upper harmonics die away fast, so a fresh hammer strike shows up as a burst of high-frequency energy
      hf = hf || 0;
      const prevHf = hfHold * Math.exp(-dt / 0.2);
      hfHold = Math.max(hf, prevHf);
      const loud = rms > gate;
      if (!loud){
        if (pending) settle(true);
        if (++quiet >= 3){ lastMidi = null; peak = 0; stable = {m: null, n: 0}; }
        return;
      }
      quiet = 0;
      const jump = rms > 1.3 * Math.max(prevHold, gate * 0.6);
      const burst = hf > 1.6 * prevHf && rms > 0.4 * prevHold;
      if ((jump || burst) && t - lastOnset > 0.09){
        if (pending) settle(true);
        lastOnset = t; peak = rms; pending = {t0: t, votes: [], start: t};
        return;                                   // onset frame still holds the previous sound
      }
      if (rms > peak) peak = rms;
      const good = est && est.clarity > 0.7;
      const m = good ? Math.round(est.midi) : null;
      if (pending){
        if (m !== null && t - pending.t0 >= 0.03) pending.votes.push(m);
        if (t - pending.start > 0.3) settle(true); else settle(false);
        return;
      }
      if (m === null) return;
      if (m === stable.m) stable.n++; else stable = {m, n: 1};
      if (stable.n >= 5 && lastMidi !== null && m !== lastMidi && t - lastNoteT > 0.15 && rms > 0.3 * peak){
        const up = m - lastMidi;
        if (![12, 19, 24, 28, 31, 36].includes(up)) emit(m, t);
      }
    }
  };
}

/* Analyze a whole decoded recording -> [{midi, t}] */
async function analyzeRecording(samples, sr, onProgress){
  const k = Math.max(1, Math.round(sr / TARGET_SR)), srd = sr / k;
  const x = decimate(samples, k, 0);
  const hop = Math.round(srd * 0.016), win = Math.round(srd * 0.04) + Math.floor(srd / MIN_F) + 2;
  const rn = Math.round(srd * 0.021);
  const frames = [];
  for (let end = win; end <= x.length; end += hop){
    let s = 0, h = 0;
    for (let i = end - rn; i < end; i++){ s += x[i] * x[i]; const v = x[i] - x[i - 1]; h += v * v; }
    frames.push({end, rms: Math.sqrt(s / rn), hf: Math.sqrt(h / rn)});
  }
  if (!frames.length) return [];
  const sorted = frames.map(f => f.rms).sort((a, b) => a - b);
  const floor = sorted[Math.floor(sorted.length * 0.1)], top = sorted[Math.floor(sorted.length * 0.98)];
  // a recording with no quiet gaps has no true noise floor, so cap the gate relative to the loudest notes
  const gate = Math.max(0.0015, Math.min(floor * 4, top * 0.15), top * 0.04);
  const events = [], tr = makeTracker((midi, t) => events.push({midi, t}));
  for (let i = 0; i < frames.length; i++){
    const f = frames[i];
    const est = f.rms > gate ? yin(x.subarray(f.end - win, f.end), srd) : null;
    tr.frame(f.end / srd, f.rms, est, gate, f.hf);
    if (onProgress && i % 200 === 0){ onProgress(i / frames.length); await new Promise(r => setTimeout(r, 0)); }
  }
  tr.frame(frames.length * hop / srd + 1, 0, null, gate, 0);
  return events;
}

/* Semi-global alignment of expected notes vs played notes. Leading/trailing extra playing is free. */
function alignNotes(expected, played, anyOctave){
  const same = (a, b) => anyOctave ? ((a - b) % 12 + 12) % 12 === 0 : a === b;
  const n = expected.length, m = played.length;
  const D = Array.from({length: n + 1}, () => new Float32Array(m + 1));
  for (let i = 1; i <= n; i++) D[i][0] = i;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++){
    D[i][j] = Math.min(D[i-1][j-1] + (same(expected[i-1], played[j-1]) ? 0 : 1), D[i-1][j] + 1, D[i][j-1] + 1);
  }
  let j = 0; for (let jj = 0; jj <= m; jj++) if (D[n][jj] < D[n][j]) j = jj;
  const res = new Array(n); let extra = 0, i = n;
  const endJ = j;
  while (i > 0){
    if (j > 0 && D[i][j] === D[i-1][j-1] + (same(expected[i-1], played[j-1]) ? 0 : 1)){
      res[i-1] = same(expected[i-1], played[j-1]) ? {s: 'ok', p: played[j-1]} : {s: 'wrong', p: played[j-1]}; i--; j--;
    } else if (D[i][j] === D[i-1][j] + 1){ res[i-1] = {s: 'missed'}; i--; }
    else { extra++; j--; }
  }
  return {res, extra, startJ: j, endJ};
}

/* Minimal Standard MIDI File reader -> tracks of note-ons */
function parseMidi(buf){
  const d = new DataView(buf); let p = 0;
  const str = n => { let s = ''; for (let i = 0; i < n; i++) s += String.fromCharCode(d.getUint8(p + i)); return s; };
  if (d.byteLength < 14 || str(4) !== 'MThd') throw new Error('That file is not a MIDI file.');
  const hlen = d.getUint32(4), ntr = d.getUint16(10), div = d.getUint16(12);
  if (div & 0x8000) throw new Error('This MIDI file uses SMPTE timing, which is not supported.');
  p = 8 + hlen;
  const tracks = [];
  for (let t = 0; t < ntr && p + 8 <= d.byteLength; t++){
    const id = str(4), len = d.getUint32(p + 4); p += 8;
    const end = Math.min(d.byteLength, p + len);
    if (id !== 'MTrk'){ p = end; continue; }
    let tick = 0, rs = 0, name = ''; const notes = [];
    const vlq = () => { let v = 0, b; do { b = d.getUint8(p++); v = (v << 7) | (b & 0x7f); } while (b & 0x80); return v; };
    try {
      while (p < end){
        tick += vlq();
        let st = d.getUint8(p);
        if (st < 0x80){ if (!rs) throw 0; st = rs; } else { p++; if (st < 0xF0) rs = st; }
        if (st === 0xFF){
          const type = d.getUint8(p++), l = vlq();
          if (type === 3 && !name){ for (let i = 0; i < l; i++) name += String.fromCharCode(d.getUint8(p + i)); }
          p += l;
        } else if (st === 0xF0 || st === 0xF7){ p += vlq(); }
        else {
          const hi = st & 0xF0, ch = st & 0x0F, a = d.getUint8(p++);
          const b = (hi === 0xC0 || hi === 0xD0) ? 0 : d.getUint8(p++);
          if (hi === 0x90 && b > 0 && ch !== 9) notes.push({tick, midi: a});
        }
      }
    } catch (e) { /* keep what was read */ }
    p = end;
    tracks.push({name: name.trim(), notes});
  }
  return {div, tracks};
}

/* Reduce a set of note-ons to a single melody line (highest note of each chord). */
function melodyFromMidi(noteOns, div, maxNotes){
  const ns = noteOns.slice().sort((a, b) => a.tick - b.tick || b.midi - a.midi);
  const tol = div / 16, line = [];
  for (const n of ns){
    const last = line[line.length - 1];
    if (last && n.tick - last.tick <= tol){ if (n.midi > last.midi) last.midi = n.midi; continue; }
    line.push({tick: n.tick, midi: n.midi});
  }
  const out = line.slice(0, maxNotes || 400).map((n, i, arr) => {
    const nx = arr[i + 1], beats = nx ? (nx.tick - n.tick) / div : 1;
    return noteFromMidi(n.midi, Math.max(0.25, Math.min(4, Math.round(beats * 4) / 4)));
  });
  return out;
}

if (typeof module !== 'undefined') module.exports = {noteFromMidi, noteName, midiName, isBlack, parseNotes, notesToText, decimate, yin, analyzeWindow, makeTracker, analyzeRecording, alignNotes, parseMidi, melodyFromMidi, LETTERS};
