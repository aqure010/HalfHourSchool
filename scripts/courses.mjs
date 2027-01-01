// Builds every course written in the plain text format of content/<course>/catNN.txt, then the site-wide course list.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'; import { createHash } from 'node:crypto'; import { execFileSync } from 'node:child_process';
import { catalog } from '../content/catalog.mjs'; import { RULES } from '../public/js/rules.js'; import { solveJava } from './solve_java.mjs'; import { Machine, readTerm, reached } from '../public/js/term.js';
const at = p => new URL('../' + p, import.meta.url), id8 = x => createHash('md5').update(JSON.stringify(x)).digest('hex').slice(0, 8);
const cut = s => s.split(/\s*(?<![\\|])\|(?!\|)\s*/).map(x => x.replace(/\\\|/g, '|').trim());
const uniq = a => [...new Set(a)];
let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648, shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const CODE = new Set(['out', 'play', 'py', 'page', 'web', 'js', 'run']); // blank lines are allowed inside these
export function parse(text, file, skills) {
  const head = {}, lessons = []; let L = null, act = null, fence = null;
  const bad = (n, m) => { throw new Error(`${file}:${n + 1} ${m}`); };
  text.split('\n').forEach((raw, n) => {
    if (fence) { if (raw.startsWith('```')) { L.body.push({ t: 'code', x: fence.x.join('\n'), lang: fence.lang }); fence = null; } else fence.x.push(raw); return; }
    const s = raw.trimEnd(); if (!s.trim() || s.startsWith('//')) { if (act && CODE.has(act.t)) act.raw.push(''); else act = null; return; }
    if (!L && /^(title|about|weeks|stage|skill):/.test(s)) { const [, k, v] = /^(\w+):\s*(.*)$/.exec(s); head[k] = v; return; }
    if (s.startsWith('= ')) { const [title, goal, skill] = cut(s.slice(2)); L = { title, goal, skill: skill || head.skill, body: [], qs: [] }; if (!goal || !skills[L.skill]) bad(n, 'lesson needs a goal and a known skill'); lessons.push(L); act = null; return; }
    if (!L) bad(n, 'text before the first lesson');
    if (s.startsWith('```')) { fence = { lang: s.slice(3), x: [] }; return; }
    let m;
    if (act && /^ {2}/.test(raw)) { act.lines.push(s.trim()); act.raw.push(s.slice(2)); return; }
    if ((m = /^(sort|match|order|spot|prompt|blank|lab|eval|out|py|play|page|web|js|run|voc|glyphs|build|spell|gap|talk|read|letters|term):\s*(.*)$/.exec(s))) { act = { t: m[1], ask: m[2], lines: [], raw: [], n }; L.body.push(act); return; }
    act = null;
    if (s.startsWith('? ')) { const [q, ok, ...r] = cut(s.slice(2)); if (r.length < 3) bad(n, 'question needs an answer, wrong options and a reason'); L.qs.push({ f: 'concept', q, o: [ok, ...r.slice(0, -1)], why: r.at(-1) }); return; }
    const last = L.body.at(-1), add = (t, x) => last?.t === t && last.n === n - 1 ? (last.x.push(x), last.n = n) : L.body.push({ t, x: [x], n });
    if (s.startsWith('- ')) return void add('list', s.slice(2));
    if ((m = /^\d+\. (.*)$/.exec(s))) return void add('steps', m[1]);
    if (s.startsWith('|')) { const row = cut(s.slice(1)); return void (last?.t === 'table' && last.n === n - 1 ? (row.length === last.head.length || bad(n, 'uneven table row'), last.rows.push(row), last.n = n) : L.body.push({ t: 'table', head: row, rows: [], n })); }
    if (s.startsWith('## ')) return void L.body.push({ t: 'h', x: s.slice(3) });
    if (s.startsWith('> ')) return void L.body.push({ t: 'note', x: s.slice(2) });
    L.body.push({ t: 'p', x: s });
  });
  if (fence) throw new Error(`${file}: open code block`);
  const wrong = [];
  for (const l of lessons) l.body = l.body.map(b => { const k = b.n; delete b.n; try { return activity[b.t] ? activity[b.t](b, l, m => bad(k, m)) : b; } catch (e) { wrong.push(e.message); return b; } });
  if (wrong.length) throw new Error('\n' + wrong.splice(0).join('\n'));
  return { ...head, lessons };
}
// Each activity becomes a block on the page and also feeds the question pool, so tests cover what was practiced.
const pairs = (b, bad) => b.lines.map(x => { const out = k => x.slice(0, k).split('`').length % 2; let i = coding ? x.lastIndexOf(' = ') : x.indexOf(' = '); if (coding && x.includes('`')) for (let k = x.indexOf(' = '); k >= 0; k = x.indexOf(' = ', k + 1)) if (out(k)) { i = k; break; } if (i < 0) bad('needs "term = meaning"'); return [x.slice(0, i), x.slice(i + 3)]; });
let coding = false, lang = 'py'; // in a programming course, items that are code are shown as code
const isWeb = x => !x.includes('`') && /^<\/?[a-z!]|^[.#][a-z][\w-]*$|^&#?\w+;$|^[a-z-]+: [^ ]+( [^ ]+)*;$|^[\w.]+\([^ ]*\)$|^[a-z-]+="/.test(x);
const isCode = x => lang === 'java' ? coding && /^(-?[\d.]+[LfF]?|"[^"]*"|'[^']*')$/.test(x) : lang === 'web' ? coding && isWeb(x) : coding && !x.includes('`') && (/^(-?[\d.]+|True|False|None|'.*'|".*"|_?[a-z]+\d*|\d+[a-z]+|\w+_\w+)$/.test(x) ? !/^[a-z]{2,}$/.test(x) || /^(class|break|continue|pass|return)$/.test(x) : /^[a-zA-Z_]\w*[.([]|^[[{("']| [=<>!+*%]=? |^(if|for|while|else|elif|def|with|import|from|return|raise|try|except) ?.*[:(]?$|^else:/.test(x) && !/^[A-Z][a-z]+ [a-z]/.test(x) && !/^(for|if|from|with|while|return|import) (?!.*[:=.(])[a-z ]+$/.test(x));
const code = x => isCode(x) ? `\`${x}\`` : x;
const activity = {
  sort(b, l, bad) { // "  Bucket: item ; item"
    const g = b.lines.map(x => { const i = x.indexOf(': '); if (i < 0) bad('needs "Bucket: item ; item"'); return [x.slice(0, i), x.slice(i + 2).split(/\s+;\s+/)]; }), names = g.map(x => x[0]); if (g.length < 2) bad('needs two buckets');
    for (const [name, items] of g) for (const x of items) l.qs.push({ f: 'sort', q: isCode(x) ? `${b.ask} \`${x}\`` : `${b.ask} “${x}”`, o: [name, ...names.filter(y => y !== name)].slice(0, 5) });
    return { t: 'sort', ask: b.ask, names, x: shuffle(g.flatMap(([, it], i) => it.map(x => [code(x), i]))) };
  },
  match(b, l, bad) { const p = pairs(b, bad).map(([x, y]) => [code(x), y]); if (p.length < 4) bad('match needs four pairs'); const o = i => shuffle(p.map((_, k) => k).filter(k => k !== i)).slice(0, 3);
    p.forEach(([a, d], i) => { l.qs.push({ f: 'match', q: `Which description fits ${a.startsWith('`') ? a : `**${a}**`}?`, o: [d, ...o(i).map(k => p[k][1])] }, { f: 'term', q: `Which one is this? “${d}”`, o: [a, ...o(i).map(k => p[k][0])] }); });
    return { t: 'match', ask: b.ask, x: p }; },
  order(b, l, bad) { const s = b.lines; if (s.length < 4) bad('order needs four steps'); if (new Set(s).size < s.length) bad('order repeats a step'); for (let i = 0; i < s.length - 1; i++) l.qs.push({ f: 'order', q: `${b.ask} What comes right after “${s[i]}”?`, o: [s[i + 1], ...shuffle(s.filter((_, k) => k !== i && k !== i + 1)).slice(0, 3)] }); return { t: 'order', ask: b.ask, x: s }; },
  spot(b, l, bad) { const x = b.lines.map(z => { const m = /^\* (.*?) :: (.*)$/.exec(z); return m ? [m[1], m[2]] : [z, 0]; }); if (!x.some(z => z[1])) bad('spot needs a marked line'); return { t: 'spot', ask: b.ask, x }; },
  blank(b, l, bad) { const x = b.lines.map(z => { const [s, ...w] = cut(z), m = /\[(.+?)\]/.exec(s); if (!m || w.length < 2) bad('blank needs [answer] and two wrong words'); l.qs.push({ f: 'blank', q: `Fill the gap: ${s.replace(m[0], '_____')}`, o: [m[1], ...w] }); return [s.slice(0, m.index), m[1], s.slice(m.index + m[0].length), shuffle([m[1], ...w])]; }); return { t: 'blank', ask: b.ask, x }; },
  prompt(b, l, bad) { const c = b.lines.filter(x => x.startsWith('+ ')).map(x => { const [a, r] = x.slice(2).split(' :: '); if (!r) bad('needs "+ label :: pattern"'); new RegExp(r, 'i'); return [a, r]; }), ex = b.lines.filter(x => x.startsWith('= ')).map(x => x.slice(2)).join('\n'); if (!c.length || !ex) bad('prompt needs checks and an example');
    for (const [a, r] of c) if (!new RegExp(r, 'i').test(ex)) bad(`the example fails its own check "${a}"`); return { t: 'prompt', ask: b.ask, x: c, ex }; },
  // A task on the practice computer. The solution is run here: it must reach every goal, and the start must not.
  term(b, l, bad) { let t; try { t = readTerm(b.lines); } catch (e) { bad(e.message); } if (!t.goals.length || !t.sol.length) bad('term needs "goal:" and "do:"'); const m = new Machine(t.set); if (reached(m, t.goals).every(Boolean)) bad('every goal is reached before the learner starts'); let out = ''; for (const c of t.sol) { out += m.run(c) + '\n'; if (m.bad) bad(`the practice computer does not understand "${c}": ${m.run(c)}`); } reached(m, t.goals).forEach((ok, i) => { if (!ok) bad(`the solution does not reach "${t.goals[i][0]}"\n${out.slice(-900)}`); }); if (process.env.SHOW) console.log(`\n## ${l.title}: ${b.ask}\n${out}`); return { t: 'term', ask: b.ask, ...t }; },
  lab(b) { const [name, ...a] = cut(b.ask); return { t: 'lab', name, args: a, lines: b.lines }; },
};
// ---- code activities. Python works out every answer, so none is typed by hand.
const jobs = []; // [job, use the result]
const parts = b => b.raw.join('\n').trimEnd().split(/\n?^---$\n?/m), typed = b => { const m = /^in: (.*)\n?/.exec(b); return m ? [m[1].split(' ; '), b.slice(m[0].length)] : [undefined, b]; };
Object.assign(activity, {
  eval(b, l, bad) { // "  expression | wrong | wrong | wrong"
    const r = { t: 'eval', ask: b.ask, x: [] };
    b.lines.forEach((z, k) => { const [c, ...w] = cut(z); if (w.length < 2) bad('eval needs two wrong values'); const need = importsOf(c), q = { f: 'eval', q: `${need ? `After \`${need}\`: what` : 'What'} is the value of \`${c}\`?`, o: null }; if (need && !b.lines.slice(0, k).some(y => importsOf(cut(y)[0]) === need) && !/import/.test(b.ask)) r.ask = (r.ask || 'What is the value of each line?') + ` First \`${need}\`.`, r.ask = r.ask.replace(/`\. First `/g, "`, `"); l.qs.push(q); jobs.push([{ eval: c }, v => { if (w.includes(v)) bad(`"${c}" really is ${v}`); q.o = [v, ...w].map(x => `\`${x}\``); r.x[k] = [c, v, shuffle([v, ...w])]; }]); }); return r; },
  out(b, l, bad) { // code --- wrong lines, and "why: ..."
    const [code, rest] = parts(b), w = rest?.split('\n') ?? [], why = w.find(x => x.startsWith('why: '))?.slice(5), wrong = w.filter(x => x && !x.startsWith('why: ')).map(x => x.replaceAll('⏎', '\n')); if (wrong.length < 2) bad('out needs two wrong answers');
    const r = { t: 'out', ask: b.ask, code, why }, q = { f: 'out', q: b.ask || 'What does this program print?', code, o: null, why }; l.qs.push(q);
    jobs.push([{ out: code }, v => { if (wrong.includes(v)) bad(`it really prints ${v}`); r.o = shuffle([v, ...wrong]); r.a = r.o.indexOf(v); q.o = [v, ...wrong].map(x => `\`${x}\``); }]); return r; },
  play(b, l, bad) { const [c, setup = ''] = parts(b), [inputs, code] = typed(c), r = { t: 'play', ask: b.ask, code, inputs, setup, web: lang === 'java' ? 'java' : undefined }; jobs.push([{ src: code, inputs: inputs ?? [], setup }, e => { if (e && !/error|break|crash|fix|mistake|wrong/i.test(b.ask)) bad(`the example stops with ${e}`); }]); return r; },
  py(b, l, bad) { // starter --- solution --- tests --- setup
    const [c, sol, tests, setup = ''] = parts(b); if (!tests) bad('py needs starter, solution and tests'); const [inputs, code] = typed(c), r = { t: 'py', ask: b.ask, code, sol, tests: tests.split('\n'), setup, inputs, web: lang === 'java' ? 'java' : undefined };
    if (r.tests.some(x => !x.startsWith('in: ') && !x.includes(' :: '))) bad('a test needs "expression :: message"');
    l.qs.push({ k: 'py', f: 'py', q: b.ask, b: { code, sol, tests: r.tests, setup, inputs, web: r.web } });
    jobs.push([{ src: code, sol, tests: r.tests, setup }, v => { if (v.sol) bad(`the solution fails: ${v.sol}`); if (v.start) bad('the starter already passes'); }]); return r; },
});
// Web pages: the learner's code is a whole page, run in a sandboxed frame. The exercises share the shape of the Python ones.
Object.assign(activity, {
  // The same for programs without a page: run: code --- setup, and js: starter --- solution --- tests --- setup
  run(b, l, bad) { return { ...activity.page(b, l, bad, 1), web: 'js' }; },
  js(b, l, bad) { return activity.web(b, l, bad, 1); },
  page(b, l, bad, js) { // optional "w: 360 ; 900", then the page --- setup in JavaScript
    let [c, setup = ''] = parts(b); const m = /^w: (.*)\n/.exec(c), r = { t: 'play', web: true, ask: b.ask, code: m ? c.slice(m[0].length) : c, setup }; if (m) r.widths = m[1].split(' ; ').map(Number);
    jobs.push([{ page: 1, src: r.code, setup, width: r.widths?.[0], js }, e => { if (e && !/error|break|fix/i.test(b.ask)) bad(`the example stops with ${e}`); }]); return r; },
  web(b, l, bad, js) { // starter --- solution --- tests, perhaps after "w: 360" --- setup
    const [code, sol, tests, setup = ''] = parts(b); if (!tests) bad('web needs starter, solution and tests'); const x = { code, sol, tests: tests.split('\n'), setup, web: js ? 'js' : true };
    if (x.tests.some(t => !/^w: \d+$/.test(t) && !t.includes(' :: '))) bad('a test needs "expression :: message"');
    l.qs.push({ k: 'py', f: 'py', q: b.ask, b: x }); jobs.push([{ page: 1, src: code, sol, tests: x.tests, setup, js }, v => { if (v.sol) bad(`the solution fails: ${v.sol}`); if (v.start) bad('the starter already passes'); }]); return { t: 'py', ask: b.ask, ...x }; },
});
// Language courses: words, sentences, spelling and dialogues. Wrong options come from what was taught before.
const bank = { words: [], lines: [], known: new Set() }, strange = [], ends = /[۔؟،!?.,;:…"“”„«»()¿¡。、！？]/g, W = s => s.replace(ends, ' ').split(/\s+/).filter(Boolean).map(w => tongue.lang === 'ur' ? w : w.toLocaleLowerCase(tongue.lang)); let tongue = null;
// In a language with Latin letters the sound is not written: word | meaning.
// Japanese and Chinese are written without spaces: the source puts a space between the pieces for the tiles, the page shows none.
const solid = s => tongue.solid ? s.replace(/ /g, '') : s, line = s => tongue.spaced ? s : solid(s), pieces = s => s.replace(ends, ' ').split(/\s+/).filter(Boolean);
const row = z => { const r = cut(z); return tongue.latin || r.length === 2 ? [r[0], '', ...r.slice(1)] : r; };
const F = s => `{${s}}`, some = (list, key, not, n = 3) => { const out = [], taken = new Set(not); for (const x of [...shuffle(list.slice(-14)), ...shuffle(list)]) { const k = key(x); if (!taken.has(k)) { taken.add(k); out.push(k); if (out.length === n) break; } } return out; };
const native = (s, bad) => { if (tongue.lang === 'ur' && /[يكهىة]/.test(s)) bad(`Arabic letter in Urdu text: ${s}`); return s; };
const seen = (s, bad) => { for (const w of W(s)) if (!bank.known.has(w)) strange.push(w); };
Object.assign(activity, {
  voc(b, l, bad) { // word | sound | meaning | note
    const x = b.lines.map(z => { const [w, s, m, note = ''] = row(z); if (!m) bad('voc needs word | sound | meaning'); native(w, bad); W(w).forEach(k => bank.known.add(k)); return [w, s, m, note]; }); if (x.length < 3) bad('voc needs three words'); if (uniq(x.map(y => y[2])).length < x.length || uniq(x.map(y => y[0])).length < x.length) bad(`voc has the same word or meaning twice: ${x.map(y => y[2]).filter((m, i, a) => a.indexOf(m) !== i)}`);
    { const w = x.map(y => y[0]), k = x.find(y => w.includes(y[2]) && y[0] !== y[2]); if (k) bad(`voc: the meaning "${k[2]}" is also a word of the same list`); }
    bank.words.push(...x);
    for (const [w, s, m] of x) { l.qs.push({ f: 'meaning', q: `What does ${F(w)} mean?`, o: [m, ...some(bank.words, y => y[2], [m, ...bank.words.filter(y => y[0] === w).map(y => y[2])])] }, { f: 'word', q: `Which word means “${m}”?`, o: [F(w), ...some(bank.words, y => F(y[0]), [F(w), ...bank.words.filter(y => y[2] === m).map(y => F(y[0]))])] });
      if (tongue.script && s) l.qs.push({ f: 'sound', q: `How do you read ${F(w)}?`, o: [s, ...some(bank.words, y => y[1], [s])] }); }
    return { t: 'voc', ask: b.ask, x }; },
  build(b, l, bad) { // sentence | sound | meaning
    const x = b.lines.map(z => { const [w, s, m] = row(z); if (!m) bad('build needs sentence | sound | meaning'); native(w, bad); seen(w, bad); if (W(w).length < 2) bad('build needs two words'); return tongue.solid ? [solid(w), s, m, pieces(w)] : [w, s, m]; }); bank.lines.push(...x);
    for (const [w, , m] of x) { l.qs.push({ f: 'says', q: `What does this say? ${F(w)}`, o: [m, ...some(bank.lines, y => y[2], [m])] }, { f: 'say', q: `How do you say “${m}”?`, o: [F(w), ...some(bank.lines, y => F(y[0]), [F(w)])] }); }
    return { t: 'build', ask: b.ask, x }; },
  glyphs(b, l, bad) { // sign | sound | how to remember it
    const x = b.lines.map(z => { const [c, s, note = ''] = cut(z); if (!s) bad('glyphs needs sign | sound'); return [c, '', s, note]; }), all = bank.letters ??= []; if (x.length < 3) bad('glyphs needs three signs'); if (uniq(x.map(y => y[2])).length < x.length) bad('two signs have the same sound'); all.push(...x);
    for (const [c, , s] of x) l.qs.push({ f: 'sound', q: `How do you read ${F(c)}?`, o: [s, ...some(all, y => y[2], [s])] }, { f: 'letter', q: `Which sign is “${s}”?`, o: [F(c), ...some(all, y => F(y[0]), [F(c)])] });
    return { t: 'voc', ask: b.ask, x }; },
  spell(b, l, bad) { const x = b.lines.map(z => { const [w, s, m] = row(z); if (!m) bad('spell needs word | sound | meaning'); native(w, bad); return [w, s, m]; });
    for (const [w, s, m] of x) { const c = [...w], near = uniq(c.map((_, i) => i ? [...c.slice(0, i - 1), c[i], c[i - 1], ...c.slice(i + 1)].join('') : null).filter(y => y && y !== w)); if (near.length > 1) l.qs.push({ f: 'spell', q: `Which spelling is right for “${s || m}”?`, o: [F(w), ...near.slice(0, 3).map(F)] }); }
    return { t: 'spell', ask: b.ask, x }; },
  gap(b, l, bad) { const x = b.lines.map(z => { const i = z.lastIndexOf(' = '); if (i < 0) bad('gap needs "sentence [answer] | wrong | wrong = meaning"'); const [s, ...w] = cut(line(z.slice(0, i)).replaceAll('|', ' | ')), en = z.slice(i + 3), m = /\[(.+?)\]/.exec(s); if (!m || w.length < 2) bad('gap needs [answer] and two wrong words'); native(z.slice(0, i), bad); seen(s.replace(/[[\]]/g, ''), bad);
      l.qs.push({ f: 'gap', q: `Fill the gap: ${F(s.replace(m[0], '_____'))} (${en})`, o: [F(m[1]), ...w.map(F)] }); return [s.slice(0, m.index), m[1], s.slice(m.index + m[0].length), shuffle([m[1], ...w]), en]; }); return { t: 'gap', ask: b.ask, x }; },
  talk(b, l, bad) { // Name: line | sound | meaning
    const x = b.lines.map(z => { const m = /^(\p{Lu}[\p{L}\w ]*): (.*)$/u.exec(z), [w, s, en] = row(m ? m[2] : z); if (!en) bad('talk needs line | sound | meaning'); native(w, bad); seen(w, bad); return [m?.[1] ?? '', line(w), s, en]; }); bank.lines.push(...x.map(y => y.slice(1)));
    for (const [, w, , m] of x) l.qs.push({ f: 'says', q: `What does this say? ${F(w)}`, o: [m, ...some(bank.lines, y => y[2], [m])] }); return { t: 'talk', ask: b.ask, x }; },
});
// Letters of a joined script, with the shape of each one in every place: letter | name | sound | note
activity.letters = (b, l, bad) => {
  const Z = '\u200d', x = b.lines.map(z => { const [c, n, s, note = ''] = cut(z); if (!s) bad('letters needs letter | name | sound'); native(c, bad); return [c, n, s, note]; }), all = bank.letters ??= []; all.push(...x);
  for (const [c, n, s] of x) l.qs.push({ f: 'name', q: `What is the name of ${F(c)}?`, o: [n, ...some(all, y => y[1], [n])] }, { f: 'letter', q: `Which letter is ${n}?`, o: [F(c), ...some(all, y => F(y[0]), [F(c)])] }, { f: 'lsound', q: `Which sound does ${F(c)} have?`, o: [s, ...some(all, y => y[2], [s])] });
  return { t: 'table', head: ['Name', 'Sound', 'Alone', 'Start', 'Middle', 'End', ...(x.some(y => y[3]) ? ['Remember'] : [])], rows: x.map(([c, n, s, note]) => { const no = /^[اآدڈذرڑزژوےں]$/.test(c); return [`**${n}**`, s, F(c), F(no ? c : c + Z), F(no ? Z + c : Z + c + Z), F(Z + c), ...(x.some(y => y[3]) ? [note] : [])]; }) };
};
activity.read = activity.talk;
const MODULES = 'collections copy dataclasses datetime decimal fractions functools hashlib heapq http itertools json math operator os pathlib random re shlex statistics string sqlite3 urllib.parse hmac secrets html'.split(' ');
function importsOf(c) { if (lang !== 'py') return ''; return [...MODULES.filter(m => new RegExp(`(?<![\\w."'])${m}\\.\\w`).test(c)).map(m => `import ${m}`), ...(/\bnp\./.test(c) ? ['import numpy as np'] : []), ...(/\bpd\./.test(c) ? ['import pandas as pd'] : [])].join(', ').replace(/, import (?=\w+(,|$))/g, ', '); }
function solve() { if (!jobs.length) return; const r = lang === 'java' ? solveJava(jobs.map(x => x[0])) : JSON.parse(execFileSync('python3', [new URL(lang === 'web' ? 'solve_web.py' : 'solve.py', import.meta.url).pathname], { input: JSON.stringify(jobs.map(x => x[0])), maxBuffer: 1e8 })), errs = []; r.forEach((v, i) => { try { jobs[i][1](v); } catch (e) { errs.push(e.message); } }); jobs.length = 0; if (errs.length) throw new Error('\n' + errs.join('\n')); }
const PLAY = new Set(['sort', 'match', 'order', 'spot', 'blank', 'prompt', 'lab', 'eval', 'out', 'py', 'play', 'voc', 'build', 'spell', 'gap', 'term']);

// ONLY=turkish npm run build:courses builds one course and keeps the rest of the list as it is
const list = [], short = [], before = process.env.ONLY ? JSON.parse(readFileSync(at('public/courses/index.json'))) : [];
for (const c of catalog) {
  const entry = { ...c }; list.push(entry);
  if (c.id === 'quranic-arabic') { const m = JSON.parse(readFileSync(at('public/courses/quranic-arabic/course.json'))), w = m.categories.filter(x => x.ready).length; Object.assign(entry, { categories: m.categories.length, written: w, lessons: w * 20 }); continue; }
  if (process.env.ONLY && process.env.ONLY !== c.id) { const old = before.find(x => x.id === c.id) ?? {}; for (const k of ['categories', 'written', 'lessons']) if (k in old) entry[k] = old[k]; continue; }
  if (!existsSync(at(`content/${c.id}/course.mjs`))) continue;
  const { default: def } = await import(at(`content/${c.id}/course.mjs`)), out = `public/courses/${c.id}/`; mkdirSync(at(out), { recursive: true });
  const meta = { id: c.id, language: c.title, pass: 80, needs: c.needs, ...def, categories: [] }; let n = 0, qs = 0, acts = 0;
  for (const [i, p] of def.categories.entries()) {
    const id = i + 1, f = `content/${c.id}/cat${String(id).padStart(2, '0')}.txt`; if (!existsSync(at(f))) { meta.categories.push({ id, ...p, ready: false }); continue; }
    if (n !== i) throw new Error(`${f} is written before the category before it`);
    coding = !!(def.code || p.code); lang = def.lang ?? 'py'; tongue = def.tongue ?? null; if (tongue && i === 0) { bank.words = []; bank.lines = []; bank.letters = []; bank.known = new Set((tongue.names ?? []).flatMap(W)); } if (tongue) { tongue.script = p.script; tongue.spaced = p.spaced; } strange.length = 0; const { lessons } = parse(`skill: ${p.skill}\n` + readFileSync(at(f), 'utf8'), f, def.skills), pool = {}; solve();
    if (process.env.WORDS && strange.length) console.log(`${f}: used before they were taught: ${uniq(strange).join(' ')}`);
    if (lessons.length !== 20) throw new Error(`${f} has ${lessons.length} lessons`);
    const L = lessons.map((l, k) => {
      const lid = `${id}-${k + 1}`, seen = new Set(), play = l.body.filter(b => PLAY.has(b.t)).length; acts += play;
      if (!play) throw new Error(`${f}: "${l.title}" has nothing interactive`);
      pool[lid] = l.qs.map(q => ({ i: id8([c.id, q.f, q.q, q.code, q.o?.[0]]), k: 'mc', s: l.skill, ...q })).filter(q => !seen.has(q.i) && seen.add(q.i));
      for (const q of pool[lid]) if (q.o && (uniq(q.o).length !== q.o.length || q.o.length < 2 || q.o.some(x => !x))) throw new Error(`${f}: bad options in "${q.q}"`);
      if (pool[lid].length < 14) short.push(`${f}: "${l.title}" has only ${pool[lid].length}`);
      qs += pool[lid].length; return { id: lid, title: l.title, goal: l.goal, body: l.body };
    });
    writeFileSync(at(`${out}cat-${id}.json`), JSON.stringify({ id, lessons: L, pool }));
    meta.categories.push({ id, ...p, ready: true, lessons: L.map(({ id, title, goal }) => ({ id, title, goal })) }); n++;
  }
  if (RULES[c.id]?.last !== n) throw new Error(`Set last to ${n} for ${c.id} in public/js/rules.js`);
  writeFileSync(at(out + 'course.json'), JSON.stringify(meta)); Object.assign(entry, { categories: meta.categories.length, written: n, lessons: n * 20 });
  console.log(`${c.title}: ${n} of ${meta.categories.length} categories, ${n * 20} lessons, ${acts} activities, ${qs} questions`);
}
if (short.length) throw new Error('Lessons need 14 questions:\n' + short.join('\n'));
writeFileSync(at('public/courses/index.json'), JSON.stringify(list));
