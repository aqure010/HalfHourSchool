// Practice for language courses: word cards, building sentences from words, and spelling from letters.
import { $, $$, esc, rich, shuffle, tongueAttr, isName, tongueLang, playIcon, toast } from './ui.js';
import { speak, canSpeak } from './speak.js';
const fl = (w, tag = 'span', cls = '') => `<${tag} class="fl ${cls}"${tongueAttr()}>${esc(w)}</${tag}>`;
const ear = w => `<button class="play" data-say="${esc(w)}" aria-label="Hear it">${playIcon}</button>`;
const bar = (n, all) => `<div class="bar" role="img" aria-label="${n} of ${all}"><i style="width:${n / all * 100}%"></i></div>`;
// Hangul: a block is taken apart into its letters, and letters are put together into blocks while the learner taps.
const LEAD = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'], VOWEL = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'], FLOOR = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
export const letters = w => [...w.normalize('NFC')].flatMap(c => { const n = c.charCodeAt(0) - 0xac00; return n < 0 || n > 11171 ? [c] : [LEAD[Math.floor(n / 588)], VOWEL[Math.floor(n % 588 / 28)], FLOOR[n % 28]].filter(Boolean); });
export function blocks(list) {
  let out = ''; for (let i = 0; i < list.length;) { const l = LEAD.indexOf(list[i]), v = VOWEL.indexOf(list[i + 1]); if (l < 0 || v < 0) { out += list[i++]; continue; }
    let t = FLOOR.indexOf(list[i + 2] ?? ''); if (t < 0 || VOWEL.includes(list[i + 3])) t = 0; out += String.fromCharCode(0xac00 + l * 588 + v * 28 + t); i += t ? 3 : 2; }
  return out; }
const box = '<div class="drill"></div>';
// Asks each item until it was right once. A wrong one comes back later.
function drill(el, items, show, done) {
  const v = $('.drill', el), all = items.length, queue = [...items]; let miss = 0;
  const step = () => { if (!queue.length) { v.innerHTML = `${bar(1, 1)}<p><strong>Done.</strong> ${miss ? `${miss} ${miss === 1 ? 'mistake' : 'mistakes'} on the way.` : 'No mistakes.'}</p><button class="btn alt small again">Once more</button>`; $('.again', v).onclick = () => { queue.push(...shuffle(items)); miss = 0; step(); }; return done(); }
    show(v, queue[0], bar(all - Math.min(all, queue.length), all), ok => { const x = queue.shift(); if (!ok) { miss++; queue.splice(Math.min(3, queue.length), 0, x); } step(); }); };
  step();
}
function tiles(el, b, split, glue, done) {
  drill(el, b.x, (v, [w, s, m, cut], top, go) => {
    const join = typeof glue === 'function' ? glue : a => a.join(cut ? '' : glue), parts = cut ?? split(w), mix = shuffle(parts.map((_, i) => i)), picked = []; let shut = false;
    v.innerHTML = `${top}<p class="ask"><span>${rich(m)}</span></p><div class="built fl"${tongueAttr()} aria-live="polite"></div><div class="tiles"${tongueAttr()}></div><p class="small say" role="status"></p><div class="row"><button class="btn small check">Check</button><button class="btn alt small back">Take back</button></div>`;
    const out = $('.built', v), pool = $('.tiles', v), msg = $('.say', v);
    const draw = () => { out.textContent = join(picked.map(i => parts[i])) || '\u00a0'; pool.innerHTML = mix.map(i => `<button class="step fl" data-i="${i}"${picked.includes(i) ? ' disabled' : ''}>${esc(parts[i])}</button>`).join(''); $$('.step', pool).forEach(t => t.onclick = () => { if (shut) return; picked.push(+t.dataset.i); msg.textContent = ''; draw(); }); };
    draw(); $('.back', v).onclick = () => { if (!shut) { picked.pop(); draw(); } };
    $('.check', v).onclick = () => { if (shut) return; if (picked.length < parts.length) { msg.textContent = 'Use all the pieces first.'; return; } shut = true; const ok = join(picked.map(i => parts[i])) === join(parts);
      out.classList.add(ok ? 'good' : 'bad'); msg.innerHTML = ok ? `<strong>Right.</strong> ${esc(s)}` : `<strong>Not quite.</strong> It should be: ${fl(w)} <span class="dim">${esc(s)}</span>`; if (canSpeak()) speak(w); $('.row', v).innerHTML = `${ear(w)}<button class="btn small next">Next</button>`; $('.next', v).onclick = () => go(ok); $('.next', v).focus({ preventScroll: true }); };
  }, done);
}
export const drills = {
  box,
  voc: {
    html: b => `<div class="vocab">${b.x.map(([w, s, m, note]) => `<button class="card v" data-say="${esc(w)}">${fl(w)}<span class="small dim">${esc(s)}</span><strong>${rich(m)}</strong>${note ? `<span class="small dim">${rich(note)}</span>` : ''}</button>`).join('')}</div><div class="drill"><button class="btn small start">Practice these words</button></div>`,
    bind(el, b, done) { $('.start', el).onclick = () => drill(el, shuffle(b.x.flatMap((_, i) => [[i, 0], [i, 1]])), (v, [i, way], top, go) => {
      const face = k => way ? fl(b.x[k][0]) : rich(b.x[k][2]), o = shuffle([i, ...shuffle(b.x.map((_, k) => k).filter(k => k !== i && b.x[k][2] !== b.x[i][2] && b.x[k][0] !== b.x[i][0])).slice(0, 3)]);
      v.innerHTML = `${top}<p class="ask">${way ? `<span>${rich(b.x[i][2])}</span>` : `${fl(b.x[i][0])} ${ear(b.x[i][0])}`}</p><div class="opts two">${o.map(k => `<button class="opt" data-i="${k}">${face(k)}</button>`).join('')}</div><p class="small say" role="status"></p>`;
      $$('.opt', v).forEach(t => t.onclick = () => { const ok = +t.dataset.i === i; $$('.opt', v).forEach(x => { x.disabled = true; if (+x.dataset.i === i) x.classList.add('right'); else if (x === t) x.classList.add('wrong'); }); if (canSpeak()) speak(b.x[i][0]); $('.say', v).innerHTML = `${fl(b.x[i][0])} <span class="dim">${esc(b.x[i][1])}</span> ${rich(b.x[i][2])}`; if (ok) setTimeout(() => t.isConnected && go(true), 700); else { $('.say', v).insertAdjacentHTML('afterend', '<button class="btn small next">Next</button>'); $('.next', v).onclick = () => go(false); } });
    }, done); },
  },
  build: (el, b, done) => tiles(el, b, w => w.replace(/[۔؟،!?.,;:…“”„«»¿¡]/g, ' ').split(/\s+/).filter(Boolean).map((x, i) => i || isName(x) ? x : x.replace(/^./, c => c.toLocaleLowerCase(tongueLang()))), ' ', done),
  spell: (el, b, done) => tiles(el, b, w => tongueLang() === 'ko' ? letters(w) : [...w.normalize('NFC')], tongueLang() === 'ko' ? blocks : '', done),
};
