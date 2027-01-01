// The code editor and the bridge to the Python worker.
import { $, $$, esc, rich } from './ui.js'; import { runWeb } from './web.js'; import { dress, javaInto, problems } from './java.js';
let w = null, ready = null, n = 0; const wait = new Map(), LIMIT = 8000, LONG = 90000;
function start() {
  if (w) return ready; w = new Worker('/js/py-worker.js', { type: 'module' });
  return ready = new Promise((ok, no) => { const fail = m => { w = null; no(new Error(m)); }; w.onerror = () => fail('Python could not start in this browser.'); w.onmessage = ({ data }) => { if (data.ready) return ok(); if (data.failed) return fail('Python could not be loaded. Check your connection.'); const t = wait.get(data.id); if (!t) return; if (data.started) { t.timer = setTimeout(() => { w.terminate(); w = null; wait.delete(data.id); t.ok({ stopped: t.limit / 1000 }); start(); }, t.limit); return; } clearTimeout(t.timer); wait.delete(data.id); data.crash ? t.no(new Error(data.crash)) : t.ok(data); }; });
}
export async function python(job) { await start(); const id = ++n; return new Promise((ok, no) => { wait.set(id, { ok, no, limit: /numpy|pandas|matplotlib|\b(grad|minigpt)\b/.test(job.src + (job.setup ?? '')) ? LONG : LIMIT }); w.postMessage({ id, job }); }); }
export const warm = () => { start().catch(() => {}); };

const errorHtml = e => `<p class="pyerr"><strong>${e.line ? `Line ${e.line}: ` : ''}${esc(e.kind)}</strong>${e.text ? `: ${esc(e.text)}` : ''}</p>${e.hint ? `<p class="small">${esc(e.hint)}</p>` : ''}`;
export const editorHtml = (code, { inputs = false, label = 'Your code' } = {}) => `<div class="editor"><pre class="nums" aria-hidden="true"></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-label="${label}">${esc(code)}</textarea></div>${inputs !== false ? `<label class="fld"><span>What the user types, one answer per line</span><textarea class="inp" rows="${Math.max(1, inputs.length)}" spellcheck="false">${esc(inputs.join('\n'))}</textarea></label>` : ''}`;
export function bindEditor(el, web = false) {
  const t = $('.editor textarea', el), nums = $('.nums', el); let esc_ = false;
  const size = () => { const k = t.value.split('\n').length; if (web !== 'java') nums.textContent = Array.from({ length: k }, (_, i) => i + 1).join('\n'); t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; };
  const put = s => { t.setRangeText(s, t.selectionStart, t.selectionEnd, 'end'); t.dispatchEvent(new Event('input')); };
  const java = web === 'java'; t.addEventListener('input', size); if (java) dress(el, t); t.addEventListener('keydown', e => { // Escape, then Tab, leaves the editor
    if (e.key === 'Escape') { esc_ = true; return; }
    if (e.key === 'Tab' && !esc_ && !e.shiftKey) { e.preventDefault(); put(web && !java ? '  ' : '    '); }
    else if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) { const line = t.value.slice(0, t.selectionStart).split('\n').at(-1), pad = /^ */.exec(line)[0]; e.preventDefault(); put('\n' + pad + (java ? /[{(\[]\s*(\/\/.*)?$/.test(line) ? '    ' : '' : web ? /[{(\[]$|<(?!\/|br|hr|img|input|meta|link)[a-z][^<>]*>$/.test(line) ? '  ' : '' : /:\s*(#.*)?$/.test(line) ? '    ' : '')); }
    if (e.key !== 'Tab') esc_ = false; }); size(); return t;
}
async function webInto(box, job, btn) { // the page is shown above the box, the box holds what it printed
  let view = box.previousElementSibling; if (!view?.classList.contains('webview')) { view = document.createElement('div'); view.className = `webview${job.web === 'js' ? ' webjs' : ''}`; box.before(view); }
  btn.disabled = true; box.hidden = false; box.innerHTML = '';
  try { const r = await runWeb(view, { ...job, js: job.web === 'js', more: r => { const c = $('.webout', box); if (c) c.innerHTML = webOut(r); } }); return r.stopped ? (box.innerHTML = `<p class="pyerr"><strong>Stopped after ${r.stopped} seconds.</strong></p><p class="small">A script may have a loop that never ends.</p>`, null) : r; }
  catch (e) { box.innerHTML = `<p class="pyerr">${esc(e.message)}</p>`; return null; } finally { btn.disabled = false; }
}
export const webOut = r => `${r.out ? `${r.js ? '' : '<p class="small dim">Console</p>'}<pre class="pyout">${esc(r.out)}</pre>` : r.js && !r.err && !r.tests?.length ? '<p class="dim small">The program ran and printed nothing.</p>' : ''}${r.err ? `<p class="pyerr">${esc(r.err)}</p>` : ''}`;
export async function runInto(box, job, btn) {
  if (job.web === 'java') return javaInto(box, job, btn); if (job.web) return webInto(box, job, btn);
  btn.disabled = true; box.hidden = false; box.innerHTML = '<p class="dim small">Running… The first run loads Python, about 6 MB. Data and chart libraries add a few more.</p>';
  try { const r = await python(job); return r.stopped ? (box.innerHTML = `<p class="pyerr"><strong>Stopped after ${r.stopped} seconds.</strong></p><p class="small">The program may have a loop that never ends.</p>`, null) : r; }
  catch (e) { box.innerHTML = `<p class="pyerr">${esc(e.message)}</p>`; return null; } finally { btn.disabled = false; }
}
const picsHtml = r => (r.pics ?? []).map(p => `<img class="pyfig" alt="The chart drawn by the program" src="data:image/png;base64,${p}">`).join('');
const broken = r => r.java && r.errors?.length ? `<p class="pyerr"><strong>${r.errors.length === 1 ? 'One mistake' : `${r.errors.length} mistakes`} to fix before this can run.</strong></p>${problems({ errors: r.errors })}` : '';
export const outputHtml = r => broken(r) || (r.web ? `<div class="webout">${webOut(r)}</div>` : `${r.out ? `<pre class="pyout">${esc(r.out)}</pre>` : r.err || r.pics?.length ? '' : '<p class="dim small">The program ran and printed nothing.</p>'}${picsHtml(r)}${r.err ? errorHtml(r.err) : ''}${r.java ? problems({ warnings: r.warnings }) : ''}`);
export const testsHtml = (r, pics) => `${picsHtml({ pics })}<ul class="pytests">${r.map(x => `<li class="${x.ok ? 'yes' : 'no'}">${rich(x.msg)}${x.given?.length && !x.ok ? ` <span class="dim">(${x.why !== undefined || /pixels wide/.test(x.given[0]) ? '' : 'typed: '}${esc(x.given.join(', '))})</span>` : ''}${x.got ? `<br><span class="small">Yours gave <code>${esc(x.got)}</code></span>` : ''}${x.err ? errorHtml(x.err) : ''}</li>`).join('')}</ul>`;
