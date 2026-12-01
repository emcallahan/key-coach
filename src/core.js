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

/* Log-magnitude spectrum of the last N samples (Hann window, radix-2 FFT). Used for onset detection. */
function makeSpectrum(N){
  const win = new Float32Array(N), re = new Float32Array(N), im = new Float32Array(N), rev = new Uint32Array(N);
  const cos = new Float32Array(N / 2), sin = new Float32Array(N / 2), bits = Math.log2(N);
  for (let i = 0; i < N; i++){ win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N); let r = 0; for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b); rev[i] = r; }
  for (let i = 0; i < N / 2; i++){ cos[i] = Math.cos(-2 * Math.PI * i / N); sin[i] = Math.sin(-2 * Math.PI * i / N); }
  return x => {
    const off = x.length - N;
    for (let i = 0; i < N; i++){ const j = rev[i]; re[j] = (off + i >= 0 ? x[off + i] : 0) * win[i]; im[j] = 0; }
    for (let size = 2; size <= N; size <<= 1){
      const half = size >> 1, stride = N / size;
      for (let i = 0; i < N; i += size) for (let j = 0; j < half; j++){
        const wr = cos[j * stride], wi = sin[j * stride], k = i + j, l = k + half;
        const tr = wr * re[l] - wi * im[l], ti = wr * im[l] + wi * re[l];
        re[l] = re[k] - tr; im[l] = im[k] - ti; re[k] += tr; im[k] += ti;
      }
    }
    const out = new Float32Array(N / 2);
    for (let i = 0; i < N / 2; i++) out[i] = Math.log(1 + 200 * Math.sqrt(re[i] * re[i] + im[i] * im[i]));
    return out;
  };
}
const spectrum512 = makeSpectrum(512);

/* Which note's harmonics best explain a magnitude spectrum (linear, length N/2, bin width srd/N).
   Run on the energy that appeared since a key strike, it picks out the new note even while
   earlier notes are still ringing. */
function spectralPitch(lin, srd){
  const half = lin.length, binHz = srd / (half * 2);
  let best = 0, bestM = null, total = 0;
  for (let m = 43; m <= 100; m++){
    const f0 = 440 * Math.pow(2, (m - 69) / 12);
    let sc = 0, w = 1;
    for (let h = 1; h <= 12; h++, w *= 0.88){
      const b = f0 * h / binHz; if (b >= half - 2) break;
      const i = Math.floor(b), fr = b - i;
      sc += w * (lin[i] * (1 - fr) + lin[i + 1] * fr);
    }
    total += sc;
    if (sc > best){ best = sc; bestM = m; }
  }
  return bestM === null || best <= 0 ? null : {midi: bestM, strength: best, share: best / (total || 1)};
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
  return {rms: Math.sqrt(s / rn), hf: Math.sqrt(h / rn), spec: spectrum512(x), x, srd};
}

function toLin(L){ const o = new Float32Array(L.length); for (let i = 0; i < L.length; i++) o[i] = (Math.exp(L[i]) - 1) / 200; return o; }

/* Turns a stream of frames into note events.
   A note starts at an onset: a jump in loudness from quiet, or a spike in spectral flux (new energy
   appearing across the spectrum, which catches fast and overlapping playing). Its pitch is then
   read from the sound that is new since the strike, checked against YIN. */
function makeTracker(onNote){
  const HARM_UP = [12, 19, 24, 28, 31, 34, 36, 38, 40];      // a note's own overtones, in semitones above it
  let lastT = 0, hold = 0, hfHold = 0, prevFlux = 0, lastOnset = -1, pending = null, quiet = 0;
  const specHist = [], fluxHist = [], recent = [];          // recent: notes emitted in the last couple of seconds
  function emit(m, t){ recent.push({m, t}); while (recent.length > 8) recent.shift(); onNote(m, t); }
  function accept(m){
    const p = pending, t0 = p.t0;
    if (p.strong) return true;
    for (const r of recent){
      if (t0 - r.t > 1.2) continue;
      // overtones of a note that's still ringing grow in and bounce around the room; they are not new notes
      // (unless most of what's sounding is new, which an echo never is)
      if (HARM_UP.includes(m - r.m) && p.newMax < 0.35) return false;
      if (m === r.m && t0 - r.t < 0.3 && p.newMax < 0.35) return false;
    }
    const last = recent[recent.length - 1];
    if (last && t0 - last.t < 0.15 && p.newMax < 0.35) return false;   // echo of the strike just before
    return true;
  }
  function settle(force, t){
    if (!pending) return;
    const v = pending.votes, n = v.length, age = t - pending.t0;
    let pick = null;
    if (n >= 2 && v[n - 1] === v[n - 2]){
      const last = recent[recent.length - 1];
      // just after the onset the window still holds the previous note, so a repeat of it needs a later vote
      if (!last || v[n - 1] !== last.m || age >= 0.05 || force) pick = v[n - 1];
    }
    if (pick === null && force && n){
      const c = {}; let best = null;
      for (const m of v){ c[m] = (c[m] || 0) + 1; if (best === null || c[m] > c[best]) best = m; }
      if (c[best] >= 2 || n === 1) pick = best;
    }
    if (pick !== null){ if (accept(pick)) emit(pick, pending.t0); pending = null; }
    else if (force) pending = null;
  }
  return {
    frame(t, rms, est, gate, hf, spec, srd){
      const dt = Math.max(0, Math.min(0.1, t - lastT)); lastT = t;
      const prevHold = hold * Math.exp(-dt / 0.45), prevHf = hfHold * Math.exp(-dt / 0.2);
      hold = Math.max(rms, prevHold); hfHold = Math.max(hf || 0, prevHf);
      // spectral flux against the loudest of the last three frames, so echoes and wobble in a
      // ringing note don't count as new sound
      let flux = 0, ref = null;
      if (spec && specHist.length){
        ref = new Float32Array(spec.length);
        for (const h of specHist) for (let i = 0; i < ref.length; i++) if (h[i] > ref[i]) ref[i] = h[i];
        for (let i = 2; i < spec.length; i++){ const d = spec[i] - ref[i]; if (d > 0) flux += d; }
      }
      if (spec){ specHist.push(spec); if (specHist.length > 3) specHist.shift(); }
      const sorted = fluxHist.slice().sort((a, b) => a - b), med = sorted.length ? sorted[sorted.length >> 1] : 0;
      fluxHist.push(flux); if (fluxHist.length > 40) fluxHist.shift();
      const rising = flux > prevFlux; prevFlux = flux;
      if (!(rms > gate)){
        if (pending) settle(true, t);
        quiet++;
        return;
      }
      quiet = 0;
      const jump = rms > 1.3 * Math.max(prevHold, gate * 0.6);
      const burst = (hf || 0) > 1.6 * prevHf && rms > 0.4 * prevHold;
      const thr = Math.max(30, 1.8 * med);
      const fluxHit = spec && fluxHist.length > 4 && rising && flux > thr;
      if ((jump || fluxHit) && t - lastOnset > 0.08){
        if (pending) settle(true, t);
        lastOnset = t;
        pending = {t0: t, votes: [], base: ref && toLin(ref), strong: jump || burst || flux > 2.5 * thr, newMax: 0};
        return;                                   // onset frame still holds the previous sound
      }
      if (!pending) return;
      if (t - pending.t0 >= 0.015 && est && est.clarity > 0.7){        // only sounds with a real pitch count
        let vm = Math.round(est.midi);
        if (pending.base && spec && srd){
          // pitch of the sound that is new since the key strike
          const lin = toLin(spec), b = pending.base; let tot = 0, nw = 0;
          for (let i = 0; i < lin.length; i++){ tot += lin[i]; const d = lin[i] - b[i]; lin[i] = d > 0 ? d : 0; nw += lin[i]; }
          const ratio = tot > 0 ? nw / tot : 0; if (ratio > pending.newMax) pending.newMax = ratio;
          const sp = ratio > 0.08 ? spectralPitch(lin, srd) : null;
          // with other notes still sounding, only trust a pitch found in the new sound itself
          vm = sp && sp.share > 0.05 ? sp.midi : null;
        }
        if (vm !== null) pending.votes.push(vm);
      }
      settle(t - pending.t0 > 0.25, t);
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
    const f = frames[i], seg = x.subarray(f.end - win, f.end);
    const est = f.rms > gate ? yin(seg, srd) : null;
    tr.frame(f.end / srd, f.rms, est, gate, f.hf, spectrum512(seg), srd);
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

if (typeof module !== 'undefined') module.exports = {makeSpectrum, spectralPitch, noteFromMidi, noteName, midiName, isBlack, parseNotes, notesToText, decimate, yin, analyzeWindow, makeTracker, analyzeRecording, alignNotes, parseMidi, melodyFromMidi, LETTERS};
