import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { RULES, summarise, mark, placeFrom, parseExam } from '../public/js/rules.js'; import { cleanAttempt } from '../src/worker.js';
import { split, learn, nextProbs, bayes } from '../public/js/labs.js';
const read = f => JSON.parse(readFileSync(new URL(`../public/courses/${f}`, import.meta.url))), PLAY = ['sort', 'match', 'order', 'spot', 'blank', 'prompt', 'lab', 'eval', 'out', 'py', 'play', 'voc', 'build', 'spell', 'gap', 'term'];
const list = read('index.json'), written = list.filter(c => c.written && c.id !== 'quranic-arabic');
test('every course is listed with its prerequisites', () => { assert.equal(list.length, 17); for (const c of list) assert.ok(c.needs && c.about && c.group, c.id); });
test('every lesson has something to do and enough questions', () => { for (const c of written) for (let k = 1; k <= c.written; k++) { const d = read(`${c.id}/cat-${k}.json`); assert.equal(d.lessons.length, 20); for (const l of d.lessons) { assert.ok(l.body.some(b => PLAY.includes(b.t)), l.id); assert.ok(d.pool[l.id].length >= 14, l.id); for (const q of d.pool[l.id]) { if (q.o) assert.equal(new Set(q.o).size, q.o.length); else assert.equal(q.k, 'py'); assert.match(q.i, /^[0-9a-f]{8}$/); } } } });
test('hand-written answers cannot be guessed by length', () => { let n = 0, L = 0; for (const c of written) for (let k = 1; k <= c.written; k++) for (const p of Object.values(read(`${c.id}/cat-${k}.json`).pool)) for (const q of p) if (q.f === 'concept') { n++; L += q.o[0].length > Math.max(...q.o.slice(1).map(x => x.length)); } assert.ok(L / n < .4, `${Math.round(L / n * 100)}%`); });
test('every prompt example passes its own checks', () => { for (const c of written) for (let k = 1; k <= c.written; k++) for (const l of read(`${c.id}/cat-${k}.json`).lessons) for (const b of l.body) if (b.t === 'prompt') for (const [a, r] of b.x) assert.ok(new RegExp(r, 'i').test(b.ex), `${l.id} ${a}`); });
test('a course without a gate opens from its first lesson, in order', () => { const s = summarise([], RULES.ai); assert.ok(s.lessonOpen(1, 1) && !s.lessonOpen(1, 2) && !s.lessonOpen(2, 1)); const t = summarise([{ exam: 'C:1', score: 90, passed: true, at: 1 }], RULES.ai); assert.ok(t.lessonOpen(2, 1) && t.catOpen(2)); });
test('category 3 is an ordinary exam outside Quranic Arabic', () => { assert.equal(parseExam('C:3', RULES.ai).kind, 'cat'); assert.equal(mark('C:3', [...Array(30)].map((_, i) => ['a' + i, 'x', '3-1', 1]), {}, RULES.ai).passed, true); });
test('placement in a course without a gate', () => { const it = (c, ok) => [...Array(6)].map((_, i) => ['q' + c + i, 'x', `${c}-1`, i < ok ? 1 : 0]); assert.equal(placeFrom([...it(1, 6), ...it(2, 3)], RULES.ai), 2); });
test('the server accepts only courses and categories that exist', () => { const a = { id: crypto.randomUUID(), course: 'ai', exam: 'L:1-1', at: Date.now(), items: [['0000000a', 'concepts', '1-1', 1]] }; assert.ok(cleanAttempt(a)); assert.equal(cleanAttempt({ ...a, exam: 'L:99-1' }), null); assert.equal(cleanAttempt({ ...a, course: 'constructor' }), null); });
test('the labs compute what they claim', () => { assert.equal(split('Unbelievably good, 1234!').join(''), 'Unbelievably good, 1234!'); const m = learn('a cat sat. a cat ran. a cat sat.'), p = Object.fromEntries(nextProbs(m, ['a', 'cat'])); assert.ok(Math.abs(p.sat - 2 / 3) < 1e-9); const b = bayes([['send the invoice', 'work'], ['happy birthday', 'home']]); assert.equal(b('invoice please')[0][0], 'work'); });

test('Hangul blocks come apart into letters and go together again', async () => {
  const { letters, blocks } = await import('../public/js/words.js');
  assert.deepEqual(letters('닭이'), ['ㄷ', 'ㅏ', 'ㄺ', 'ㅇ', 'ㅣ']);
  for (const w of ['아이', '강아지', '여덟', '한국어', '꽃', '괜찮아요', '앉아요']) assert.equal(blocks(letters(w)), w);
  assert.equal(blocks(['ㅎ']), 'ㅎ'); assert.equal(blocks(['ㅎ', 'ㅏ']), '하'); assert.equal(blocks(['ㅎ', 'ㅏ', 'ㄴ']), '한');
});
