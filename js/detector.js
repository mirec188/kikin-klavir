/* Rozpoznávanie tónov z mikrofónu. Čistý JS bez závislostí, dá sa testovať aj v Node. */
(function (root) {
  'use strict';
  const FFT_N = 8192, SPEC_WIN = 4096, PITCH_WIN = 2560;
  const LO = 36, HI = 96;
  const midiHz = m => 440 * Math.pow(2, (m - 69) / 12);

  function makeFFT(n) {
    const rev = new Uint32Array(n), cos = new Float64Array(n / 2), sin = new Float64Array(n / 2);
    const bits = Math.log2(n);
    for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < bits; b++) if (i & (1 << b)) r |= 1 << (bits - 1 - b); rev[i] = r; }
    for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / n); sin[i] = Math.sin(2 * Math.PI * i / n); }
    return (re, im) => {
      for (let i = 0; i < n; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
      for (let size = 2; size <= n; size *= 2) {
        const h = size / 2, step = n / size;
        for (let i = 0; i < n; i += size) for (let j = 0, k = 0; j < h; j++, k += step) {
          const a = i + j, b = a + h, wr = cos[k], wi = -sin[k];
          const tr = re[b] * wr - im[b] * wi, ti = re[b] * wi + im[b] * wr;
          re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        }
      }
    };
  }

  class NoteDetector {
    constructor(sampleRate, opts = {}) {
      this.sr = sampleRate;
      this.gate = opts.gate ?? 0.004;       // najtichší zvuk, ktorý berieme vážne
      this.fft = makeFFT(FFT_N);
      this.re = new Float64Array(FFT_N); this.im = new Float64Array(FFT_N);
      this.mag = new Float64Array(FFT_N / 2);
      this.hann = Float64Array.from({ length: SPEC_WIN }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / SPEC_WIN));
      this.reset();
    }
    reset() { this.hist = []; this.cur = null; this.cand = null; this.candN = 0; this.lastOn = -1e9; this.quietSince = null; this.polyOn = {}; this.monoHist = []; }

    /** Výška tónu normalizovanou autokoreláciou (McLeod). */
    pitch(buf) {
      const { re, im, fft } = this, off = buf.length - PITCH_WIN;
      let mean = 0; for (let i = 0; i < PITCH_WIN; i++) mean += buf[off + i]; mean /= PITCH_WIN;
      re.fill(0); im.fill(0);
      for (let i = 0; i < PITCH_WIN; i++) re[i] = buf[off + i] - mean;
      const x = re.slice(0, PITCH_WIN);
      fft(re, im);
      for (let i = 0; i < FFT_N; i++) { re[i] = re[i] * re[i] + im[i] * im[i]; im[i] = 0; }
      fft(re, im);
      const minLag = Math.floor(this.sr / 2200), maxLag = Math.min(Math.ceil(this.sr / 62), PITCH_WIN >> 1);
      let m = 0; for (let i = 0; i < PITCH_WIN; i++) m += 2 * x[i] * x[i];
      if (m < 1e-9) return null;
      const n = new Float64Array(maxLag + 2);
      for (let l = 0; l <= maxLag + 1; l++) {
        if (l > 0) m -= x[l - 1] * x[l - 1] + x[PITCH_WIN - l] * x[PITCH_WIN - l];
        n[l] = m > 0 ? 2 * (re[l] / FFT_N) / m : 0;
      }
      let l = 1; while (l < maxLag && n[l] > 0) l++;
      const peaks = []; let best = 0;
      while (l < maxLag) {
        while (l < maxLag && n[l] <= 0) l++;
        let pk = -1;
        while (l < maxLag && n[l] > 0) { if (l >= minLag && n[l] > n[l - 1] && n[l] >= n[l + 1] && (pk < 0 || n[l] > n[pk])) pk = l; l++; }
        if (pk > 0) { peaks.push(pk); best = Math.max(best, n[pk]); }
      }
      const p = peaks.find(q => n[q] >= 0.88 * best);
      if (!p) return null;
      const a = n[p - 1], b = n[p], c = n[p + 1], d = a - 2 * b + c;
      const lag = p + (d ? 0.5 * (a - c) / d : 0);
      const f = 69 + 12 * Math.log2(this.sr / lag / 440), midi = Math.round(f);
      return { midi, cents: Math.round((f - midi) * 100), clarity: b };
    }

    spectrum(buf) {
      const { re, im, mag, hann } = this, off = buf.length - SPEC_WIN;
      re.fill(0); im.fill(0);
      for (let i = 0; i < SPEC_WIN; i++) re[i] = buf[off + i] * hann[i];
      this.fft(re, im);
      let max = 0;
      for (let i = 0; i < mag.length; i++) { mag[i] = Math.hypot(re[i], im[i]) / SPEC_WIN * 4; if (i > 12 && mag[i] > max) max = mag[i]; }
      this.max = max;
    }
    /** Sila vrcholu spektra blízko frekvencie f (0, ak tam vrchol nie je). */
    peak(f) {
      const bin = this.sr / FFT_N, w = Math.max(1.3, f * 0.022 / bin), c = f / bin;
      let v = 0;
      for (let i = Math.ceil(c - w); i <= c + w; i++) { const g = this.mag; if (g[i] >= g[i - 1] && g[i] >= g[i + 1] && g[i] > v) v = g[i]; }
      return v;
    }
    bandAt(f) { const c = Math.round(f * FFT_N / this.sr), g = this.mag; return Math.max(g[c - 1], g[c], g[c + 1]); }
    level(m) { const f = midiHz(m); let s = 0; for (let h = 1; h <= 4; h++) if (f * h < this.sr / 2.2) s += this.bandAt(f * h); return s; }
    present(m) {
      const f = midiHz(m), p1 = this.peak(f), p2 = this.peak(2 * f), p3 = this.peak(3 * f);
      const floor = Math.max(this.max * (m < 60 ? 0.03 : 0.1), this.gate * 0.12);
      return p1 > floor && (p2 > this.max * 0.004 || p3 > this.max * 0.004 || p1 > this.max * 0.5);
    }

    /**
     * buf: posledných aspoň 4096 vzoriek, t: čas v ms, expected: tóny, ktoré pesnička práve čaká.
     * Vráti { rms, note, onsets:[midi…] }.
     */
    process(buf, t, expected = [], poly = false) {
      let e = 0; const s0 = buf.length - 1024;
      for (let i = s0; i < buf.length; i++) e += buf[i] * buf[i];
      const rms = Math.sqrt(e / 1024), onsets = [];
      this.spectrum(buf);
      const lv = new Float64Array(HI + 1); for (let m = LO; m <= HI; m++) lv[m] = this.level(m);
      this.hist.push({ t, lv }); while (this.hist.length && this.hist[0].t < t - 260) this.hist.shift();
      const rise = (m, since) => { let mn = Infinity; for (const h of this.hist) if (h.t >= since && h.lv[m] < mn) mn = h.lv[m]; return lv[m] / Math.max(mn, 1e-6); };

      if (rms < this.gate) {
        if (this.quietSince === null) this.quietSince = t;
        if (t - this.quietSince > 50) { this.cur = null; this.cand = null; this.candN = 0; }
        this.monoHist = [];
        return { rms, note: null, onsets };
      }
      this.quietSince = null;
      const p = this.pitch(buf), ok = p && p.clarity > 0.86 && p.midi >= LO && p.midi <= HI;

      if (poly) {
        for (const m of new Set(expected)) {
          const last = this.polyOn[m] ?? -1e9;
          if (t - last > 160 && this.present(m) && rise(m, Math.max(t - 240, last + 60)) > 1.7) { this.polyOn[m] = t; onsets.push(m); }
        }
        return { rms, note: ok ? p.midi : null, onsets };
      }
      if (ok) {
        if (p.midi === this.cand) this.candN++; else { this.cand = p.midi; this.candN = 1; this.candT = t; }
        if (this.candN >= 3 && t - this.candT >= 25) {
          // rovnaký tón znova: hlasitosť tónu musí najprv klesnúť a potom výrazne stúpnuť
          if (p.midi !== this.cur) {
            // dozvuk predošlého tónu po pustení klávesu nie je nový tón
            if (rise(p.midi, t - 240) > 1.25) { this.cur = p.midi; this.lastOn = t; onsets.push(p.midi); }
          } else if (t - this.lastOn > 130 && rise(p.midi, Math.max(t - 240, this.lastOn + 70)) > 1.5) { this.lastOn = t; onsets.push(p.midi); }
        }
      } else { this.candN = 0; this.cand = null; }
      // keď sa tóny prekrývajú (prst ostal na predošlom klávese), pomôže nám, že vieme, čo čakáme
      if (!onsets.length) for (const m of new Set(expected)) {
        if (m === this.cur || t - this.lastOn < 90) continue;
        if (ok && p.clarity > 0.93) continue;
        if (this.present(m) && this.peak(midiHz(m)) > this.max * 0.3 && rise(m, t - 240) > 2.2) { this.cur = m; this.lastOn = t; onsets.push(m); break; }
      }
      return { rms, note: ok ? p.midi : null, onsets };
    }
  }
  const api = { NoteDetector, midiHz, SPEC_WIN };
  if (typeof module !== 'undefined') module.exports = api; else root.KikaDetector = api;
})(this);
