const test = require('node:test'), assert = require('node:assert');
const { SONGS, LEVELS, build, parse } = require('../js/songs.js');
test('každá pesnička sa dá načítať a takty sedia', () => {
  const ids = new Set();
  for (const s of SONGS) {
    assert(!ids.has(s.id), s.id); ids.add(s.id);
    assert(LEVELS.some(l => l.id === s.level));
    const b = build(s); assert(b.notes.length > 0);
    s.parts.forEach(p => [p.n, p.left].filter(Boolean).forEach(v => { const bars = v.split('|');
      bars.forEach((bar, i) => assert.equal(parse(bar).len, s.beats, `${s.id}/${p.name} takt ${i + 1}: ${bar}`)); }));
    if (s.level === 1) assert(b.notes.every(n => n.midi >= 60 && n.midi <= 69), s.id);
    if (s.level === 2) assert(b.notes.every(n => n.midi >= 60 && n.midi <= 72 && n.name.length === 1), s.id);
    assert(b.notes.every(n => n.midi >= 48 && n.midi <= 84), s.id);
  }
});
