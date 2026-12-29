// Interactive practice inside lessons. Each type has a page (html) and a behavior (bind). bind calls done() once it is solved.
import { $, $$, esc, rich, shuffle } from './ui.js';
import { labs } from './labs.js';
const say = (el, ok, msg) => { const f = $('.afb', el); f.className = `afb fb ${ok ? 'ok' : 'no'}`; f.innerHTML = msg; f.hidden = false; };
const shell = (kind, ask, inner) => `<section class="card act" data-act><p class="kind">${kind}</p><h3>${rich(ask)}</h3>${inner}<div class="afb fb" role="status" hidden></div></section>`;
export const PLAY = new Set(['sort', 'match', 'order', 'spot', 'blank', 'prompt', 'lab']);

export const html = {
  sort: b => shell('Sort', b.ask, `<div class="sorts">${b.x.map(([t], i) => `<div class="sortrow" data-i="${i}"><span>${rich(t)}</span><div class="chips" role="group" aria-label="${esc(t)}">${b.names.map((n, k) => `<button class="chip" data-k="${k}" aria-pressed="false">${rich(n)}</button>`).join('')}</div></div>`).join('')}</div><button class="btn small check">Check</button>`),
  match: b => shell('Match', b.ask, `<div class="matchrows">${b.x.map(([t], i) => `<label class="matchrow" data-i="${i}"><strong>${rich(t)}</strong><select><option value="">Choose…</option></select></label>`).join('')}</div><button class="btn small check">Check</button>`),
  order: b => shell('Put in order', b.ask, `<p class="small dim">Tap the steps in order. Tap a chosen step to take it back.</p><ol class="picked-steps"></ol><div class="pool"></div><button class="btn small check" disabled>Check</button>`),
  spot: b => shell('Spot it', b.ask, `<div class="spots">${b.x.map(([t], i) => `<button class="spot" data-i="${i}" aria-pressed="false">${rich(t)}</button>`).join('')}</div><button class="btn small check">Check</button>`),
  blank: b => shell('Fill the gap', b.ask || 'Choose the missing word.', `<div class="blanks">${b.x.map(([a, , c, o], i) => `<p data-i="${i}">${rich(a)}<select aria-label="Missing word ${i + 1}"><option value="">…</option>${o.map(x => `<option>${esc(x)}</option>`).join('')}</select>${rich(c)}</p>`).join('')}</div><button class="btn small check">Check</button>`),
  prompt: b => shell('Write a prompt', b.ask, `<textarea rows="6" aria-label="Your prompt" placeholder="Write your prompt here"></textarea><ul class="crit">${b.x.map(([a]) => `<li>${rich(a)}</li>`).join('')}</ul><div class="row"><button class="btn small check">Check my prompt</button><button class="btn alt small model">Show an example</button><button class="btn alt small live">Run it with my own key</button></div><p class="small dim" style="margin-top:10px">The check looks for the parts of a good prompt. It cannot judge the writing.</p><div class="liveout"></div>`),
  lab: b => shell('Lab', labs[b.name].title, `<div class="labbox"></div>`),
};

export const bind = {
  sort(el, b, done) {
    const ans = Array(b.x.length).fill(-1);
    $$('.chip', el).forEach(c => c.onclick = () => { const r = c.closest('.sortrow'); ans[+r.dataset.i] = +c.dataset.k; r.classList.remove('good', 'bad'); $$('.chip', r).forEach(x => x.setAttribute('aria-pressed', x === c)); });
    $('.check', el).onclick = () => { const left = ans.filter(x => x < 0).length; if (left) return say(el, false, `Choose an answer for every line first. ${left} to go.`); let ok = 0; $$('.sortrow', el).forEach((r, i) => { const y = ans[i] === b.x[i][1]; ok += y; r.classList.toggle('good', y); r.classList.toggle('bad', !y); }); if (ok === ans.length) { say(el, true, 'All correct.'); done(); } else say(el, false, `${ok} of ${ans.length} are right. Change the marked ones and check again.`); };
  },
  match(el, b, done) {
    const order = shuffle(b.x.map((_, i) => i)); $$('select', el).forEach(s => { s.innerHTML += order.map(i => `<option value="${i}">${esc(b.x[i][1].replace(/[`*]/g, ''))}</option>`).join(''); s.onchange = () => s.closest('.matchrow').classList.remove('good', 'bad'); });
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
  prompt(el, b, done) {
    const t = $('textarea', el), li = $$('.crit li', el);
    $('.check', el).onclick = () => { const r = b.x.map(([, re]) => new RegExp(re, 'i').test(t.value)); li.forEach((x, i) => { x.classList.toggle('yes', r[i]); x.classList.toggle('no', !r[i]); }); if (r.every(Boolean)) { say(el, true, 'Every part is there. Compare it with the example, or run it.'); done(); } else say(el, false, 'Some parts are missing. Look at the marked lines above.'); };
    $('.model', el).onclick = () => say(el, true, `<strong>One good version</strong><pre class="wrapcode">${esc(b.ex)}</pre>`);
    $('.live', el).onclick = () => labs.live.bind($('.liveout', el), [], [], () => t.value);
  },
  lab(el, b, done) { labs[b.name].bind($('.labbox', el), b.args, b.lines, null, done); },
};
