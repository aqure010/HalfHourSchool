// Interactive practice inside lessons. Each type has a page (html) and a behavior (bind). bind calls done() once it is solved.
import { $, $$, esc, rich, shuffle, bare, tongueAttr } from './ui.js';
import { drills } from './words.js';
import { labs } from './labs.js';
import { editorHtml, bindEditor, runInto, outputHtml, testsHtml, webOut, warm } from './python.js'; import { warmJava } from './java.js'; import { Machine, reached } from './term.js';
const say = (el, ok, msg) => { const f = $('.afb', el); f.className = `afb fb ${ok ? 'ok' : 'no'}`; f.innerHTML = msg; f.hidden = false; };
const shell = (kind, ask, inner) => `<section class="card act" data-act><p class="kind">${kind}</p><h3>${rich(ask)}</h3>${inner}<div class="afb fb" role="status" hidden></div></section>`;
export const PLAY = new Set(['sort', 'match', 'order', 'spot', 'blank', 'prompt', 'lab', 'eval', 'out', 'py', 'play', 'voc', 'build', 'spell', 'gap', 'term']);

const drafts = b => { const k = 'hhs:code:' + b.id; return { get: () => { try { return localStorage.getItem(k); } catch { return null; } }, set: v => { try { localStorage.setItem(k, v); } catch { /* storage is off */ } }, drop: () => { try { localStorage.removeItem(k); } catch { /* storage is off */ } } }; };
export const html = {
  eval: b => shell('Work it out', b.ask || 'What is the value of each line? Decide first, then check.', `<div class="blanks evals">${b.x.map(([c, , o], i) => `<p data-i="${i}"><code>${esc(c)}</code><select aria-label="Value of ${esc(c)}"><option value="">…</option>${o.map(x => `<option value="${esc(x)}">${esc(x).replace(/ /g, '\u00a0')}</option>`).join('')}</select></p>`).join('')}</div><button class="btn small check">Check</button>`),
  out: b => shell('Read the code', b.ask || 'What does this program print?', `<pre class="code"><code>${esc(b.code)}</code></pre><div class="chips outs">${b.o.map((o, i) => `<button class="chip" data-i="${i}" aria-pressed="false"><code>${esc(o)}</code></button>`).join('')}</div>`),
  play: b => shell('Try it', b.ask, `${editorHtml(b.code, { inputs: b.inputs })}${b.widths ? `<div class="chips widths" role="group" aria-label="Width of the preview">${b.widths.map((w, i) => `<button class="chip" data-w="${w}" aria-pressed="${!i}">${w} pixels wide</button>`).join('')}</div>` : ''}<div class="row"><button class="btn small run">Run</button><button class="btn alt small reset">Start over</button></div><div class="pybox" aria-live="polite" hidden></div>`),
  py: b => shell('Write code', b.ask, `${editorHtml(b.code, { inputs: b.inputs })}<div class="row"><button class="btn small check">Check my code</button><button class="btn alt small run">Just run it</button><button class="btn alt small model">Show a solution</button><button class="btn alt small reset">Start over</button></div><div class="pybox" aria-live="polite" hidden></div>`),
  term: b => shell('Practice computer', b.ask, `<ul class="crit goals">${b.goals.map(([, m]) => `<li>${rich(m)}</li>`).join('')}</ul><div class="term"><pre tabindex="0" aria-live="polite" aria-label="Output of the practice computer"></pre><form><label><span class="ps"></span><input autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-label="Type a command"></label><button class="btn small">Enter</button></form></div><div class="row"><button class="btn alt small model">Show a solution</button><button class="btn alt small reset">Start over</button></div>`),
  sort: b => shell('Sort', b.ask, `<div class="sorts">${b.x.map(([t], i) => `<div class="sortrow" data-i="${i}"><span>${rich(t)}</span><div class="chips" role="group" aria-label="${esc(bare(t))}">${b.names.map((n, k) => `<button class="chip" data-k="${k}" aria-pressed="false">${rich(n)}</button>`).join('')}</div></div>`).join('')}</div><button class="btn small check">Check</button>`),
  match: b => shell('Match', b.ask, `<div class="matchrows">${b.x.map(([t], i) => `<label class="matchrow" data-i="${i}"><strong>${rich(t)}</strong><select><option value="">Choose…</option></select></label>`).join('')}</div><button class="btn small check">Check</button>`),
  order: b => shell('Put in order', b.ask, `<p class="small dim">Tap the steps in order. Tap a chosen step to take it back.</p><ol class="picked-steps"></ol><div class="pool"></div><button class="btn small check" disabled>Check</button>`),
  spot: b => shell('Spot it', b.ask, `<div class="spots">${b.x.map(([t], i) => `<button class="spot" data-i="${i}" aria-pressed="false">${rich(t)}</button>`).join('')}</div><button class="btn small check">Check</button>`),
  blank: b => shell('Fill the gap', b.ask || 'Choose the missing word.', `<div class="blanks">${b.x.map(([a, , c, o], i) => `<p data-i="${i}">${rich(a)}<select aria-label="Missing word ${i + 1}"><option value="">…</option>${o.map(x => `<option>${esc(x)}</option>`).join('')}</select>${rich(c)}</p>`).join('')}</div><button class="btn small check">Check</button>`),
  prompt: b => shell('Write a prompt', b.ask, `<textarea rows="6" aria-label="Your prompt" placeholder="Write your prompt here"></textarea><ul class="crit">${b.x.map(([a]) => `<li>${rich(a)}</li>`).join('')}</ul><div class="row"><button class="btn small check">Check my prompt</button><button class="btn alt small model">Show an example</button><button class="btn alt small live">Run it with my own key</button></div><p class="small dim" style="margin-top:10px">The check looks for the parts of a good prompt. It cannot judge the writing.</p><div class="liveout"></div>`),
  voc: b => shell('New words', b.ask, drills.voc.html(b)),
  build: b => shell('Build the sentence', b.ask, drills.box), spell: b => shell('Spell the word', b.ask, drills.box),
  gap: b => shell('Fill the gap', b.ask || 'Choose the word that fits.', `<div class="gaps">${b.x.map(([a, , c, o, en], i) => `<div data-i="${i}"><p class="fl"${tongueAttr()}>${esc(a)}<select aria-label="Missing word ${i + 1}"><option value="">…</option>${o.map(x => `<option>${esc(x)}</option>`).join('')}</select>${esc(c)}</p><p class="small dim">${rich(en)}</p></div>`).join('')}</div><button class="btn small check">Check</button>`),
  lab: b => shell('Lab', labs[b.name].title, `<div class="labbox"></div>`),
};

const code = (el, b) => { const t = bindEditor(el, b.web), d = drafts(b), box = $('.pybox', el), inp = $('.inp', el), saved = d.get(); if (saved) { t.value = saved; t.dispatchEvent(new Event('input')); } t.addEventListener('input', () => d.set(t.value)); if (!b.web) t.addEventListener('focus', warm, { once: true }); let width = b.widths?.[0]; $$('.widths .chip', el).forEach(c => c.onclick = () => { width = +c.dataset.w; $$('.widths .chip', el).forEach(x => x.setAttribute('aria-pressed', x === c)); $('.run', el).click(); }); $('.reset', el).onclick = () => { t.value = b.code; t.dispatchEvent(new Event('input')); d.drop(); box.hidden = true; $('.webview', el)?.remove(); t.$java?.clear(); }; const run = async () => { const r = await runInto(box, { src: t.value, inputs: inp ? inp.value.split('\n') : [], setup: b.setup, web: b.web, width }, $('.run', el)); if (r) box.innerHTML = outputHtml(r); return r; }; $('.run', el).onclick = run; return { t, box, run }; };
export const bind = {
  term(el, b, done) {
    const pre = $('.term pre', el), inp = $('.term input', el), li = $$('.goals li', el); let m, at, over = false;
    const ps = () => { $('.ps', el).textContent = m.prompt; }, put = t => { pre.textContent += t; pre.scrollTop = pre.scrollHeight; };
    const mark = () => { const r = reached(m, b.goals); li.forEach((x, i) => x.classList.toggle('yes', r[i])); return r.every(Boolean); };
    const fresh = () => { m = new Machine(b.set); at = 0; over = false; pre.textContent = `${m.win ? 'Microsoft Windows, practice computer' : 'Linux, practice computer'}\nType help for the list of commands.\n`; $('.afb', el).hidden = true; inp.value = ''; ps(); mark(); };
    $('form', el).onsubmit = e => { e.preventDefault(); const line = inp.value; inp.value = ''; const before = m.prompt, out = m.run(line); m.cleared ? pre.textContent = '' : put(`\n${before}${line}\n${out ? out + '\n' : ''}`); at = m.hist.length; ps(); if (mark() && !over) { over = true; say(el, true, '<strong>Done.</strong> You can go on trying things out.'); done(); } };
    inp.onkeydown = e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); at = Math.max(0, Math.min(m.hist.length, at + (e.key === 'ArrowUp' ? -1 : 1))); inp.value = m.hist[at] ?? ''; } else if (e.key === 'Tab' && inp.value && !e.shiftKey) { const c = m.complete(inp.value); if (c !== inp.value) { e.preventDefault(); inp.value = c; } } };
    $('.term', el).onclick = e => { if (!String(getSelection()) && e.target !== pre) inp.focus({ preventScroll: true }); };
    $('.model', el).onclick = () => { const f = $('.afb', el); f.className = 'afb fb'; f.innerHTML = `<strong>One way to do it</strong><pre class="code"><code>${esc(b.sol.join('\n'))}</code></pre>`; f.hidden = false; }; $('.reset', el).onclick = fresh; fresh();
  },
  eval(el, b, done) { bind.blank(el, { x: b.x.map(([c, a]) => ['', a]) }, done); },
  out(el, b, done) { $$('.chip', el).forEach(c => c.onclick = () => { const ok = +c.dataset.i === b.a; $$('.chip', el).forEach(x => x.setAttribute('aria-pressed', x === c)); say(el, ok, ok ? `<strong>Right.</strong>${b.why ? ` ${rich(b.why)}` : ''}` : 'Not that. Go through it line by line, as the computer does.'); if (ok) done(); }); },
  play(el, b, done) { const c = code(el, b), go = $('.run', el).onclick; $('.run', el).onclick = async () => { const r = await go(); if (r && !r.err) done(); }; },
  py(el, b, done) {
    const { t, box } = code(el, b); $('.model', el).onclick = () => { box.hidden = false; box.innerHTML = `<p class="small">One way to do it. Close it and write your own.</p><pre class="code"><code>${esc(b.sol)}</code></pre>`; };
    $('.check', el).onclick = async () => { const r = await runInto(box, { src: t.value, tests: b.tests, setup: b.setup, web: b.web }, $('.check', el)); if (!r) return; if (r.java && r.errors.length) { box.innerHTML = outputHtml(r); return; } const ok = r.tests.every(x => x.ok); box.innerHTML = `<p><strong>${ok ? 'It works.' : 'Not yet.'}</strong></p>${testsHtml(r.tests, r.pics)}${r.web ? `<div class="webout">${webOut(r)}</div>` : ''}`; if (ok) done(); };
  },
  sort(el, b, done) {
    const ans = Array(b.x.length).fill(-1);
    $$('.chip', el).forEach(c => c.onclick = () => { const r = c.closest('.sortrow'); ans[+r.dataset.i] = +c.dataset.k; r.classList.remove('good', 'bad'); $$('.chip', r).forEach(x => x.setAttribute('aria-pressed', x === c)); });
    $('.check', el).onclick = () => { const left = ans.filter(x => x < 0).length; if (left) return say(el, false, `Choose an answer for every line first. ${left} to go.`); let ok = 0; $$('.sortrow', el).forEach((r, i) => { const y = ans[i] === b.x[i][1]; ok += y; r.classList.toggle('good', y); r.classList.toggle('bad', !y); }); if (ok === ans.length) { say(el, true, 'All correct.'); done(); } else say(el, false, `${ok} of ${ans.length} are right. Change the marked ones and check again.`); };
  },
  match(el, b, done) {
    const order = shuffle(b.x.map((_, i) => i)); const fl = b.x.some(x => x[1].startsWith('{')) && /lang="([^"]+)"/.exec(tongueAttr())?.[1]; $$('select', el).forEach(s => { if (fl) s.lang = fl; s.innerHTML += order.map(i => `<option value="${i}">${esc(bare(b.x[i][1]))}</option>`).join(''); s.onchange = () => s.closest('.matchrow').classList.remove('good', 'bad'); });
    $('.check', el).onclick = () => { let ok = 0; $$('.matchrow', el).forEach((r, i) => { const y = $('select', r).value === String(i); ok += y; r.classList.toggle('good', y); r.classList.toggle('bad', !y); }); if (ok === b.x.length) { say(el, true, 'All matched.'); done(); } else say(el, false, `${ok} of ${b.x.length} are right.`); };
  },
  order(el, b, done) {
    const mix = shuffle(b.x.map((_, i) => i)), picked = [], chk = $('.check', el);
    const draw = () => { $('.picked-steps', el).innerHTML = picked.map(i => `<li><button class="step" data-i="${i}">${rich(b.x[i])}</button></li>`).join(''); $('.pool', el).innerHTML = mix.filter(i => !picked.includes(i)).map(i => `<button class="step" data-i="${i}">${rich(b.x[i])}</button>`).join(''); chk.disabled = picked.length < b.x.length; $$('.step', el).forEach(s => s.onclick = () => { const i = +s.dataset.i, k = picked.indexOf(i); k < 0 ? picked.push(i) : picked.splice(k, 1); $('.afb', el).hidden = true; draw(); }); };
    draw(); chk.onclick = () => { const first = picked.findIndex((x, i) => x !== i); if (first < 0) { say(el, true, 'That is the right order.'); done(); } else { say(el, false, `The first ${first ? `${first} ${first === 1 ? 'is' : 'are'} right. Look again at step ${first + 1}.` : 'step is not right yet.'}`); $$('.picked-steps .step', el)[first].classList.add('bad'); } };
  },
  spot(el, b, done) {
    const s = $$('.spot', el); s.forEach(x => x.onclick = () => { x.setAttribute('aria-pressed', x.getAttribute('aria-pressed') !== 'true'); x.classList.remove('good', 'bad'); });
    $('.check', el).onclick = () => { let ok = true; s.forEach((x, i) => { const on = x.getAttribute('aria-pressed') === 'true', y = on === !!b.x[i][1]; ok &&= y; x.classList.toggle('bad', !y && on); x.classList.toggle('good', on && y); }); const missed = b.x.filter((z, i) => z[1] && s[i].getAttribute('aria-pressed') !== 'true').length; if (ok) { say(el, true, `<strong>You found them all.</strong><ul class="list">${b.x.filter(z => z[1]).map(z => `<li>${rich(z[1])}</li>`).join('')}</ul>`); done(); } else say(el, false, `Not yet.${missed ? ` ${missed} still to find.` : ''}${$('.spot.bad', el) ? ' The ones marked red do not belong.' : ''}`); };
  },
  blank(el, b, done) {
    $('.check', el).onclick = () => { let ok = 0; $$('select', el).forEach((s, i) => { const y = s.value === b.x[i][1]; ok += y; s.classList.toggle('good', y); s.classList.toggle('bad', !y); }); if (ok === b.x.length) { say(el, true, 'All correct.'); done(); } else say(el, false, `${ok} of ${b.x.length} are right.`); };
  },
  gap(el, b, done) { bind.blank(el, b, done); }, voc: (el, b, done) => drills.voc.bind(el, b, done), build: (el, b, done) => drills.build(el, b, done), spell: (el, b, done) => drills.spell(el, b, done),
  prompt(el, b, done) {
    const t = $('textarea', el), li = $$('.crit li', el);
    $('.check', el).onclick = () => { const r = b.x.map(([, re]) => new RegExp(re, 'i').test(t.value)); li.forEach((x, i) => { x.classList.toggle('yes', r[i]); x.classList.toggle('no', !r[i]); }); if (r.every(Boolean)) { say(el, true, 'Every part is there. Compare it with the example, or run it.'); done(); } else say(el, false, 'Some parts are missing. Look at the marked lines above.'); };
    $('.model', el).onclick = () => say(el, true, `<strong>One good version</strong><pre class="wrapcode">${esc(b.ex)}</pre>`);
    $('.live', el).onclick = () => labs.live.bind($('.liveout', el), [], [], () => t.value);
  },
  lab(el, b, done) { labs[b.name].bind($('.labbox', el), b.args, b.lines, null, done); },
};
