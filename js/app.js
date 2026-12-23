(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const { LEVELS, SONGS, build } = window.KikaSongs, { NoteDetector, midiHz, SPEC_WIN } = window.KikaDetector;

  /* ---------- uložené nastavenia a hviezdičky ---------- */
  const KEY = 'kika-piano-1';
  const store = Object.assign({ stars: {}, speed: 70, mode: 'wait', loop: true, auto: true, strict: false, useH: false, sens: 6 }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })());
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* súkromné okno */ } };

  /* ---------- tóny, farby a písmenká ---------- */
  const COLORS = { C: '#ff7b6b', D: '#ff9f43', E: '#ffd34e', F: '#86cf5f', G: '#4fc7ae', A: '#62aef5', B: '#b693f2' };
  const PC = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
  const isBlack = m => [1, 3, 6, 8, 10].includes(m % 12);
  const letter = name => store.useH ? ({ B: 'H', Bb: 'B' }[name] || name.replace('#', '♯').replace(/b$/, '♭')) : name.replace('#', '♯').replace(/b$/, '♭');
  const midiLetter = m => letter(PC[m % 12]);
  const color = name => COLORS[name[0]];

  /* ---------- zvuk: jednoduchý klavír a odpočítavanie ---------- */
  let ac = null;
  function audio() { ac = ac || new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); if (ac.state === 'suspended') ac.resume(); return ac; }
  const voices = new Set();
  function tone(midi, dur) {
    const c = audio(), t = c.currentTime, f = midiHz(midi), g = c.createGain(); g.connect(c.destination);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.32, t + .006); g.gain.exponentialRampToValueAtTime(.09, t + .5); g.gain.setTargetAtTime(0, t + dur, .09);
    [1, .45, .22, .1, .05].forEach((a, i) => { const o = c.createOscillator(), og = c.createGain(); o.frequency.value = f * (i + 1) * (1 + .0003 * i * i); og.gain.setValueAtTime(a, t); og.gain.exponentialRampToValueAtTime(a * .1, t + 2.4 / (i + 1)); o.connect(og).connect(g); o.start(t); o.stop(t + dur + .6); });
    voices.add(g); setTimeout(() => voices.delete(g), (dur + 1) * 1000);
  }
  function hush() { for (const g of voices) { g.gain.cancelScheduledValues(0); g.gain.setTargetAtTime(0, ac.currentTime, .03); } voices.clear(); }
  function tick(strong) { const c = audio(), t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.frequency.value = strong ? 2900 : 2350; g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .05); o.connect(g).connect(c.destination); o.start(t); o.stop(t + .06); }

  /* ---------- mikrofón ---------- */
  const mic = { on: false, an: null, buf: null, det: null, rms: 0, note: null, noteT: 0, error: '' };
  async function micStart() {
    audio();
    if (mic.on) return true;
    try {
      if (!navigator.mediaDevices) throw new Error('nosupport');
      const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } });
      const an = ac.createAnalyser(); an.fftSize = 8192; an.smoothingTimeConstant = 0; ac.createMediaStreamSource(st).connect(an);
      mic.an = an; mic.buf = new Float32Array(SPEC_WIN); mic.full = new Float32Array(8192); mic.det = new NoteDetector(ac.sampleRate); mic.on = true; mic.error = ''; setSens();
      st.getAudioTracks()[0].addEventListener('ended', () => { mic.on = false; });
      return true;
    } catch (e) {
      mic.error = e.name === 'NotAllowedError' ? 'Mikrofón je zakázaný. Povoľ ho v prehliadači vedľa adresy stránky a skús to znova.'
        : e.name === 'NotFoundError' ? 'Nenašiel sa žiadny mikrofón.' : 'Mikrofón sa tu nedá zapnúť. Otvor stránku v prehliadači Chrome.';
      return false;
    }
  }
  function setSens() { if (mic.det) mic.det.gate = .016 * Math.pow(.72, store.sens - 1); }
  function micPoll(now, expected, poly) {
    if (!mic.on) return [];
    mic.an.getFloatTimeDomainData(mic.full);
    const r = mic.det.process(mic.full.subarray(8192 - SPEC_WIN), now, expected, poly);
    mic.rms = r.rms; if (r.note !== null) { mic.note = r.note; mic.noteT = now; } else if (now - mic.noteT > 350) mic.note = null;
    return r.onsets;
  }
  const levelPct = () => Math.max(0, Math.min(100, (Math.log10(mic.rms + 1e-6) + 3.4) / 2.7 * 100));

  /* ---------- zoznam pesničiek ---------- */
  const starKey = (s, p) => s.id + ':' + p;
  function renderHome() {
    $('songList').replaceChildren(...LEVELS.map(l => {
      const sec = document.createElement('section'); sec.className = 'level';
      const h = document.createElement('h2'); h.textContent = l.name; const p = document.createElement('p'); p.textContent = l.note;
      const g = document.createElement('div'); g.className = 'grid';
      for (const s of SONGS.filter(x => x.level === l.id)) {
        const b = document.createElement('button'); b.className = 'song'; b.dataset.song = s.id;
        const t = document.createElement('b'); t.textContent = s.title; const sm = document.createElement('small'); sm.textContent = s.sub || '';
        const pr = document.createElement('span'); pr.className = 'prog'; let done = 0;
        s.parts.forEach((_, i) => { const n = store.stars[starKey(s, i)] || 0, d = document.createElement('i'); d.className = 's' + n; if (n === 3) done++; pr.append(d); });
        pr.setAttribute('role', 'img'); pr.setAttribute('aria-label', `Hotové časti: ${done} z ${s.parts.length}`);
        b.append(t, sm, pr); b.onclick = () => openSong(s.id); g.append(b);
      }
      sec.append(h, p, g); return sec;
    }));
  }

  /* ---------- hra ---------- */
  let G = null; // otvorená pesnička
  const LAT = .075; // oneskorenie rozpoznania tónu v sekundách
  const WIN = .32;  // tolerancia v režime "V rytme"
  function openSong(id) {
    const s = build(SONGS.find(x => x.id === id));
    let lo = Math.min(60, ...s.notes.map(n => n.midi)), hi = Math.max(72, ...s.notes.map(n => n.midi));
    while (isBlack(lo) || (lo % 12 !== 0 && lo % 12 !== 5)) lo--; while (isBlack(hi)) hi++;
    G = { s, lo, hi, part: 0, state: 'idle', pos: 0, keys: {}, notes: [], pend: [] };
    $('home').hidden = true; $('play').hidden = false;
    $('songTitle').textContent = s.title; $('songSub').textContent = s.sub || '';
    const first = s.parts.findIndex((_, i) => (store.stars[starKey(s, i)] || 0) < 3);
    pick(first < 0 ? 'all' : first); sizeCanvas(); micStart().then(ok => { if (!ok && G) toast(mic.error, 6000); });
  }
  function pick(p) { G.part = p; const r = p === 'all' ? { from: 0, to: G.s.len } : G.s.partRanges[p]; G.from = r.from; G.to = r.to; stop(); renderParts(); }
  function renderParts() {
    const mk = (p, name) => { const b = document.createElement('button'); b.textContent = name; b.setAttribute('aria-pressed', G.part === p); const n = store.stars[starKey(G.s, p)] || 0; if (n) { const s = document.createElement('span'); s.textContent = '★'.repeat(n); b.append(s); } b.onclick = () => pick(p); return b; };
    $('parts').replaceChildren(...G.s.partRanges.map((r, i) => mk(i, `${i + 1}. ${r.name}`)), mk('all', 'Celá pesnička'));
  }
  function reset() {
    G.notes = G.s.notes.filter(n => n.t >= G.from - 1e-6 && n.t < G.to - 1e-6).map(n => ({ ...n, st: 0, played: false }));
    G.pos = G.from; G.wrong = 0; G.good = 0; G.miss = 0; G.pend = []; G.waiting = false; G.keys = {}; G.fast = null; $('result').hidden = true;
    renderStrip(); score();
  }
  function stop() { hush(); clearTimeout(G.again); G.state = 'idle'; reset(); ui(); }
  async function start(demo) {
    audio(); clearTimeout(G.again); hush(); $('toast').hidden = true;
    const g = G;
    if (!demo && !mic.on && !(await micStart())) toast(mic.error, 6000);
    if (G !== g) return;
    reset(); G.state = demo ? 'demo' : 'play';
    // tóny začínajú až po pauze na začiatku časti, odpočítavanie je vždy jeden takt
    const beats = Math.max(2, Math.ceil(G.s.beats)); const first = G.notes[0].t;
    G.pos = first - beats; G.count = beats; G.lastTick = -1; G.first = first;
    if (mic.det) mic.det.reset(); ui();
  }
  function ui() {
    const run = G.state === 'play', demo = G.state === 'demo';
    $('start').textContent = run ? 'Stop' : 'Hrať'; $('listen').textContent = demo ? 'Stop' : 'Vypočuť';
    $('mWait').setAttribute('aria-pressed', store.mode === 'wait'); $('mFlow').setAttribute('aria-pressed', store.mode === 'flow');
    $('speed').textContent = store.speed + ' %'; $('loop').checked = store.loop; $('auto').checked = store.auto; $('autoL').hidden = !store.loop;
  }
  function score() {
    const n = G.notes.length; $('score').textContent = G.state === 'play' || G.good ? `${G.good} z ${n}` : '';
  }
  function renderStrip() {
    const out = []; let bar = null;
    G.notes.forEach(n => { const b = Math.floor((n.t + 1e-6) / G.s.beats); if (bar !== null && b !== bar) { const s = document.createElement('span'); s.className = 'sep'; out.push(s); } bar = b;
      const e = document.createElement('span'); e.textContent = letter(n.name); if (n.syl) { const y = document.createElement('small'); y.textContent = n.syl; e.append(y); } e.style.borderBottomColor = color(n.name); e.style.borderBottomWidth = '6px'; if (n.hand === 'L') e.classList.add('L'); n.el = e; out.push(e); });
    $('strip').replaceChildren(...out); $('strip').scrollLeft = 0; G.nowEl = null;
  }
  function mark(n, st) { n.st = st; n.el.classList.remove('now'); n.el.classList.add(st === 1 ? 'ok' : 'no'); }
  function markNow() {
    const n = G.notes.find(x => !x.st); const el = n && n.el; if (el === G.nowEl) return;
    if (G.nowEl) G.nowEl.classList.remove('now'); G.nowEl = el; if (el) { el.classList.add('now'); const s = $('strip'); s.scrollTo({ left: el.offsetLeft - s.clientWidth / 2, behavior: 'smooth' }); }
  }
  const same = (a, b) => a === b || (!store.strict && !G.s.poly && (a - b) % 12 === 0);
  const bps = () => G.s.bpm * store.speed / 6000;
  const step = () => { const n = G.notes.find(x => !x.st); return n ? G.notes.filter(x => !x.st && x.t === n.t) : []; };
  function expected() { if (G.state !== 'play') return []; if (store.mode === 'wait') return step().map(n => n.midi); const w = WIN * bps(), p = G.pos - LAT * bps(); return G.notes.filter(n => !n.st && Math.abs(n.t - p) <= w).map(n => n.midi); }

  function onNote(m, now) {
    if (!G || G.state !== 'play') return;
    if (store.mode === 'wait') {
      const st = step(); if (!st.length) return;
      const early = st[0].t - G.pos; if (early > Math.max(1, .5 * bps())) return; // ešte sa odpočítava alebo je pauza
      const n = st.find(x => x.midi === m) || st.find(x => same(x.midi, m));
      if (n) { hit(n, now); if (early > 0) G.fast = n.t; } else wrong(m, now);
    } else {
      const p = G.pos - LAT * bps(), w = WIN * bps(); if (p < G.first - w) return;
      const c = G.notes.filter(x => !x.st && same(x.midi, m) && Math.abs(x.t - p) <= w).sort((a, b) => Math.abs(a.t - p) - Math.abs(b.t - p));
      if (c[0]) hit(c[0], now); else wrong(m, now);
    }
  }
  function hit(n, now) { mark(n, 1); G.good++; G.pend = []; G.lastHit = { m: n.midi, now }; G.keys[n.midi] = { c: color(n.name), until: now + 380 }; score(); }
  // Zlý tón sa ráta, až keď znie chvíľu a nepríde hneď za ním správny. Dozvuk a cvaknutie klávesu tak nevadia.
  function wrong(m, now) { if (G.lastHit && now - G.lastHit.now < 260 && (m - G.lastHit.m) % 12 === 0) return; if (!G.s.poly) G.pend.push({ m, now }); }
  function flushWrong(now) {
    G.pend = G.pend.filter(w => {
      if (now - w.now < 130) return true;
      if ((mic.note === w.m && now - mic.noteT < 60) || w.key) { G.wrong++; G.keys[w.m] = { bad: true, until: now + 420 }; }
      return false;
    });
  }

  function finish() {
    const total = G.notes.length, good = G.good;
    if (G.state === 'demo') { stop(); return; }
    const acc = store.mode === 'wait' ? good / (good + G.wrong) : Math.max(0, good - .5 * G.wrong) / total;
    const stars = acc >= .9 ? 3 : acc >= .7 ? 2 : acc >= .4 ? 1 : 0, k = starKey(G.s, G.part);
    if (stars > (store.stars[k] || 0)) { store.stars[k] = stars; save(); }
    G.state = 'done'; renderParts(); ui();
    const head = ['Skús to ešte raz', 'Dobrý začiatok!', 'Veľmi dobre!', 'Výborne, Kika!'][stars];
    const next = G.part !== 'all' ? (G.part + 1 < G.s.parts.length ? G.part + 1 : 'all') : null;
    if (store.loop) {
      const go = stars === 3 && store.auto && next !== null;
      toast('★'.repeat(stars) + '☆'.repeat(3 - stars) + '  ' + head + (go ? ' Ideme ďalej.' : ''), 2300);
      G.again = setTimeout(() => { if (go) pick(next); start(false); }, 2400);
      return;
    }
    $('resStars').innerHTML = '★'.repeat(stars) + '<s>' + '★'.repeat(3 - stars) + '</s>'; $('resHead').textContent = head;
    $('resText').textContent = store.mode === 'wait' ? (G.wrong ? `Omylom stlačené klávesy: ${G.wrong}` : 'Ani jeden omyl.') : `Trafené tóny: ${good} z ${total}`;
    $('nextPart').hidden = next === null; $('nextPart').textContent = next === 'all' ? 'Celá pesnička' : 'Ďalšia časť'; $('nextPart').onclick = () => { pick(next); start(false); };
    $('result').hidden = false;
  }

  let toastT; function toast(t, ms) { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => $('toast').hidden = true, ms); }

  function advance(dt, now) {
    if (G.state !== 'play' && G.state !== 'demo') return;
    let v = bps();
    if (G.fast !== null) { if (G.pos >= G.fast) G.fast = null; else v = Math.max(v * 3, 3); }
    let p = G.pos + dt * v;
    if (G.fast !== null) p = Math.min(p, Math.max(G.fast, G.pos));
    const cd = Math.floor(p - (G.first - G.count) + 1e-6);
    if (cd !== G.lastTick && cd >= 0 && cd < G.count) { G.lastTick = cd; tick(cd === 0); }
    if (G.state === 'demo') {
      for (const n of G.notes) if (!n.played && p >= n.t) { n.played = true; tone(n.midi, n.d / v * .92); mark(n, 1); G.keys[n.midi] = { c: color(n.name), until: now + n.d / v * 850 }; }
    } else if (store.mode === 'wait') {
      const st = step(); G.waiting = false;
      if (st.length && p >= st[0].t) { p = Math.max(G.pos, st[0].t); G.waiting = true; }
    } else {
      for (const n of G.notes) if (!n.st && p - LAT * v - n.t > WIN * v) { mark(n, 2); G.miss++; }
    }
    G.pos = p; markNow();
    const last = G.notes[G.notes.length - 1];
    if (G.notes.every(n => n.st) && p >= Math.min(G.to, last.t + last.d) - .02) finish();
  }

  /* ---------- kreslenie ---------- */
  const cv = $('cv'), cx = cv.getContext('2d'); let W = 0, H = 0;
  function sizeCanvas() { const r = cv.parentElement.getBoundingClientRect(), d = window.devicePixelRatio || 1; W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); cx.setTransform(d, 0, 0, d, 0, 0); }
  function geom() {
    const whites = []; for (let m = G.lo; m <= G.hi; m++) if (!isBlack(m)) whites.push(m);
    const kw = Math.min(118, (W - 24) / whites.length), x0 = (W - kw * whites.length) / 2, kh = Math.min(170, H * .34, kw * 2.6), x = {};
    whites.forEach((m, i) => { x[m] = { x: x0 + i * kw, w: kw }; });
    for (let m = G.lo; m <= G.hi; m++) if (isBlack(m)) x[m] = { x: x[m - 1].x + kw * .69, w: kw * .62 };
    return { kw, kh, x, x0, y: H - kh, w: kw * whites.length };
  }
  function rr(x, y, w, h, r) { cx.beginPath(); cx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); }
  function draw(now) {
    cx.clearRect(0, 0, W, H); const g = geom(), F = getComputedStyle(document.body).fontFamily, ink = '#233a5e';
    const ppb = Math.max(56, Math.min(120, g.y / 5)) * (G.s.beats < 2 ? 2.6 : 1);
    cx.fillStyle = '#e6edf7'; cx.fillRect(g.x0, 0, g.w, g.y);
    for (let m = G.lo; m <= G.hi; m++) if (!isBlack(m)) { cx.fillStyle = m % 12 === 0 || m % 12 === 5 ? '#c3d0e3' : '#d7e1ef'; cx.fillRect(g.x[m].x, 0, 1.5, g.y); }
    cx.fillStyle = '#c3d0e3'; for (let b = Math.ceil(G.pos / G.s.beats) * G.s.beats; b < G.pos + g.y / ppb; b += G.s.beats) cx.fillRect(g.x0, g.y - (b - G.pos) * ppb, g.w, 1.5);
    cx.textAlign = 'center'; cx.textBaseline = 'middle';
    const st = new Set(G.state === 'play' ? step() : []);
    cx.save(); cx.beginPath(); cx.rect(0, 0, W, g.y); cx.clip();
    for (const n of G.notes) {
      const y1 = g.y - (n.t - G.pos) * ppb, h = Math.max(26, n.d * ppb - 5), y0 = y1 - h; if (y1 < -4 || y0 > g.y) continue;
      const k = g.x[n.midi], pad = isBlack(n.midi) ? 1 : k.w * .1; cx.globalAlpha = n.st === 2 ? .35 : n.st === 1 ? .55 : 1;
      cx.fillStyle = color(n.name); rr(k.x + pad, y0, k.w - pad * 2, h, 12); cx.fill();
      if (isBlack(n.midi)) { cx.lineWidth = 4; cx.strokeStyle = ink; cx.stroke(); } else if (n.hand === 'L') { cx.lineWidth = 3; cx.setLineDash([7, 5]); cx.strokeStyle = ink; cx.stroke(); cx.setLineDash([]); }
      if (st.has(n) && G.waiting) { cx.lineWidth = 5; cx.strokeStyle = ink; cx.stroke(); }
      const fs = Math.min(30, k.w * .5, h * .85); cx.font = `800 ${fs}px ${F}`; cx.fillStyle = '#1c2b45'; cx.fillText(letter(n.name), k.x + k.w / 2, y1 - Math.min(h / 2, 24)); cx.globalAlpha = 1;
    }
    cx.restore();
    for (const black of [false, true]) for (let m = G.lo; m <= G.hi; m++) {
      if (isBlack(m) !== black) continue; const k = g.x[m], a = G.keys[m], on = a && a.until > now, next = G.waiting && [...st].some(n => n.midi === m), nm = PC[m % 12], h = black ? g.kh * .6 : g.kh - 6;
      cx.fillStyle = on ? (a.bad ? '#e2574c' : a.c) : black ? ink : '#fff'; rr(k.x + 1, g.y, k.w - 2, h, 9); cx.fill(); cx.lineWidth = 2; cx.strokeStyle = black ? ink : '#b9c7dc'; cx.stroke();
      if (next && !on) { cx.lineWidth = 6; cx.strokeStyle = color(nm); rr(k.x + 5, g.y + 4, k.w - 10, h - 9, 7); cx.stroke(); }
      if (!black) { const r = Math.min(21, k.w * .36), cy = g.y + h - r - 9; cx.fillStyle = color(nm); cx.beginPath(); cx.arc(k.x + k.w / 2, cy, r, 0, 7); cx.fill(); cx.fillStyle = '#1c2b45'; cx.font = `800 ${r * 1.15}px ${F}`; cx.fillText(letter(nm), k.x + k.w / 2, cy + 1); if (m === 60 && g.kw > 40 && G.hi - G.lo > 12) { cx.fillStyle = ink; cx.font = `700 13px ${F}`; cx.fillText('stredné', k.x + k.w * .5, cy - r - 9); } }
      else if (next) { cx.fillStyle = '#fff'; cx.font = `800 ${k.w * .4}px ${F}`; const nn = [...st].find(n => n.midi === m); cx.fillText(letter(nn.name), k.x + k.w / 2, g.y + h - 20); }
    }
    cx.fillStyle = ink; cx.fillRect(g.x0, g.y - 4, g.w, 5);
    if ((G.state === 'play' || G.state === 'demo') && G.pos < G.first - .02) { cx.fillStyle = ink; cx.font = `800 110px ${F}`; cx.fillText(Math.max(1, Math.ceil(G.first - G.pos - .02)), W / 2, g.y * .45); }
  }

  /* ---------- hlavná slučka ---------- */
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    const dlg = $('micDlg').open;
    if (dlg || (G && G.state !== 'demo')) {
      const on = micPoll(now, G && !dlg ? expected() : [], !!(G && !dlg && G.s.poly));
      if (dlg) { const nm = mic.note !== null ? midiLetter(mic.note) : '–'; $('bigNote').textContent = nm; $('bigNote').style.background = mic.note !== null ? COLORS[PC[mic.note % 12][0]] : ''; $('bigLevel').style.width = levelPct() + '%'; }
      else for (const m of on) onNote(m, now);
    }
    if (G && !dlg) {
      $('micNote').textContent = mic.on && mic.note !== null && G.state !== 'demo' ? midiLetter(mic.note) : '–'; $('micLevel').style.width = (G.state === 'demo' ? 0 : levelPct()) + '%';
      flushWrong(now); advance(dt, now); draw(now);
    }
    requestAnimationFrame(frame);
  }

  /* ---------- ovládanie ---------- */
  $('back').onclick = () => { stop(); G = null; $('play').hidden = true; $('home').hidden = false; $('toast').hidden = true; renderHome(); };
  $('start').onclick = () => G.state === 'play' ? stop() : start(false);
  $('listen').onclick = () => G.state === 'demo' ? stop() : start(true);
  $('again').onclick = () => start(false);
  const setMode = m => { store.mode = m; save(); stop(); };
  $('mWait').onclick = () => setMode('wait'); $('mFlow').onclick = () => setMode('flow');
  const setSpeed = d => { store.speed = Math.max(30, Math.min(150, store.speed + d)); save(); ui(); };
  $('slower').onclick = () => setSpeed(-10); $('faster').onclick = () => setSpeed(10);
  $('loop').onchange = e => { store.loop = e.target.checked; save(); ui(); }; $('auto').onchange = e => { store.auto = e.target.checked; save(); };
  $('openMic').onclick = async () => { $('sens').value = store.sens; $('strict').checked = store.strict; $('useH').checked = store.useH; $('micDlg').showModal(); const ok = await micStart(); $('micMsg').textContent = ok ? 'Polož MacBook ku klavíru a stláčaj klávesy po jednom.' : mic.error; };
  $('closeMic').onclick = () => $('micDlg').close();
  $('sens').oninput = e => { store.sens = +e.target.value; setSens(); save(); }; $('strict').onchange = e => { store.strict = e.target.checked; save(); }; $('useH').onchange = e => { store.useH = e.target.checked; save(); };
  $('micBox').onclick = () => { if (G) stop(); $('openMic').click(); };
  cv.addEventListener('pointerdown', e => { // klávesy sa dajú aj kliknúť
    if (!G) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, g = geom(); if (y < g.y) return; let hitM = null;
    for (let m = G.lo; m <= G.hi; m++) { const k = g.x[m]; if (x >= k.x && x < k.x + k.w && (!isBlack(m) || y < g.y + g.kh * .6) && (hitM === null || isBlack(m))) hitM = m; }
    if (hitM === null) return; tone(hitM, .35); const now = performance.now(); onNote(hitM, now); G.pend.forEach(w => w.key = true); if (G.state !== 'play') G.keys[hitM] = { c: color(PC[hitM % 12]), until: now + 300 };
  });
  document.addEventListener('keydown', e => { if (!G || $('micDlg').open || e.target.closest('button,input')) return; if (e.code === 'Space') { e.preventDefault(); $('start').click(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden && G && (G.state === 'play' || G.state === 'demo')) stop(); });
  window.addEventListener('resize', () => G && sizeCanvas());
  window.kika = { get G() { return G; }, mic, store };
  renderHome(); requestAnimationFrame(frame);
})();
