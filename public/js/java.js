// The Java editor: marks mistakes while the learner types, and runs the program in the background.
import { $, esc } from './ui.js';
let w = null, ready = null, n = 0; const wait = new Map(), LIMIT = 10000;
function start() {
  if (w) return ready; w = new Worker('/js/java-worker.js', { type: 'module' }); const me = w;
  return ready = new Promise((ok, no) => { const fail = m => { if (w === me) w = null; for (const t of wait.values()) { clearTimeout(t.timer); t.no(new Error(m)); } wait.clear(); no(new Error(m)); }; w.onerror = () => fail('Java could not start in this browser.'); w.onmessage = ({ data }) => { if (data.ready) return ok(); const t = wait.get(data.id); if (!t) return; if (data.started) { t.timer = setTimeout(() => { me.terminate(); if (w === me) w = null; wait.delete(data.id); const rest = [...wait.values()]; wait.clear(); rest.forEach(x => x.ok({ dropped: true })); t.ok({ stopped: LIMIT / 1000, out: t.part ?? '' }); }, LIMIT); return; } if (data.part !== undefined) { t.part = data.part; t.more?.(data.part); return; } clearTimeout(t.timer); wait.delete(data.id); t.ok(data.done); }; });
}
const ask = async (job, more) => { await start(); const id = ++n; return new Promise((ok, no) => { wait.set(id, { ok, no, more }); w.postMessage({ id, ...job }); }); };
export const warmJava = () => { start().catch(() => {}); };

// ---- marks under the text, and the list of mistakes below the editor
const line = e => `<li class="${e.soft ? 'soft' : ''}"><button type="button" class="jump" data-p="${e.from ?? ''}" data-l="${e.line ?? ''}">Line ${e.line}</button> ${esc(e.text)}${e.hint ? `<span class="hint">${esc(e.hint)}</span>` : ''}</li>`;
export const problems = (r, max = 4) => { const e = r.errors ?? [], s = (r.warnings ?? []).map(x => ({ ...x, soft: true })), l = [...e, ...s]; return l.length ? `<ul class="probs">${l.slice(0, max).map(line).join('')}</ul>${l.length > max ? `<p class="small dim">And ${l.length - max} more. Start with the first one: it often causes the others.</p>` : ''}` : ''; };
const jumps = (root, t) => { root.onclick = e => { const b = e.target.closest('.jump'); if (!b) return; let p = +b.dataset.p; if (b.dataset.p === '') { p = t.value.split('\n').slice(0, +b.dataset.l - 1).join('\n').length + (+b.dataset.l > 1 ? 1 : 0); } t.focus(); t.setSelectionRange(p, p); }; };
export function dress(el, t) {
  const ed = t.closest('.editor'), marks = document.createElement('pre'), lint = document.createElement('div'); marks.className = 'marks'; marks.setAttribute('aria-hidden', 'true'); t.before(marks); ed.classList.add('java'); lint.className = 'lint'; lint.setAttribute('role', 'status'); ed.after(lint); let timer, turn = 0, had = false; const nums = $('.nums', ed);
  const paint = r => { const s = t.value, l = [...(r?.errors ?? []).map(e => ({ ...e, c: 'bad' })), ...(r?.warnings ?? []).map(e => ({ ...e, c: 'soft' }))].filter(e => e.from < s.length || e.from === s.length).sort((a, b) => a.from - b.from); let at = 0, h = ''; for (const e of l) { const a = Math.max(at, Math.min(e.from, s.length)), b = Math.min(Math.max(e.to, a + 1), s.length), nl = s.indexOf('\n', a), z = nl >= 0 && nl < b && nl > a ? nl : b; if (z <= a) continue; h += `${esc(s.slice(at, a))}<mark class="${e.c}">${esc(s.slice(a, z))}</mark>`; at = z; } marks.innerHTML = h + esc(s.slice(at)) + '\n'; const by = new Map(l.map(e => [e.line, e.c]).reverse()); if (r?.err?.line) by.set(r.err.line, 'bad'); nums.innerHTML = s.split('\n').map((_, i) => by.has(i + 1) ? `<span class="${by.get(i + 1)}">${i + 1}</span>` : i + 1).join('\n'); marks.scrollLeft = t.scrollLeft; t.setAttribute('aria-invalid', String(!!r?.errors?.length)); };
  const show = r => { paint(r); const h = problems(r); lint.innerHTML = h || (had ? '<p class="fine">No mistakes found.</p>' : ''); had ||= !!r.errors.length; };
  const look = async () => { const k = ++turn, src = t.value; try { const r = await ask({ kind: 'lint', src }); if (k === turn && src === t.value && !r.dropped && !r.stopped) show(r); } catch { /* the page still works without the marks */ } };
  t.addEventListener('scroll', () => { marks.scrollLeft = t.scrollLeft; }); t.addEventListener('input', () => { turn++; clearTimeout(timer); paint(null); timer = setTimeout(look, 700); }); t.addEventListener('focus', warmJava, { once: true }); jumps(lint, t); paint(null);
  t.$java = { paint, clear() { turn++; clearTimeout(timer); lint.innerHTML = ''; }, jumps: box => jumps(box, t) };
}
export async function javaInto(box, job, btn) {
  const t = $('.editor textarea', box.closest('.act, .exam, section') ?? document), d = t?.$java; btn.disabled = true; box.hidden = false; box.innerHTML = '<p class="dim small">Running…</p>'; d?.clear();
  try {
    const r = await ask({ kind: job.tests ? 'check' : 'run', src: job.src, inputs: job.inputs, tests: job.tests, setup: job.setup }, p => { box.innerHTML = `<pre class="pyout">${esc(p)}</pre><p class="dim small">Running…</p>`; }); if (r.dropped) return null;
    if (r.stopped) { box.innerHTML = `${r.out ? `<pre class="pyout">${esc(r.out.slice(0, 2000))}</pre>` : ''}<p class="pyerr"><strong>Stopped after ${r.stopped} seconds.</strong></p><p class="small">The program may have a loop that never ends.</p>`; return null; }
    r.java = true; if (r.out?.length > 20000) r.out = `${r.out.slice(0, 4000)}\n… and much more`; d?.paint(r); d?.jumps(box); return r;
  } catch (e) { box.innerHTML = `<p class="pyerr">${esc(e.message)}</p>`; return null; } finally { btn.disabled = false; }
}
