// Runs a learner's web page in a sandboxed frame, and brings back what it printed and how the checks went.
const once = (place, job, width) => new Promise((ok, no) => {
  const f = document.createElement('iframe'); f.className = 'webframe'; f.title = 'Your page'; f.setAttribute('sandbox', 'allow-scripts allow-forms'); f.allow = 'focus-without-user-activation *'; if (width) { f.style.width = width + 'px'; f.style.boxSizing = 'content-box'; }
  const end = () => { removeEventListener('message', hear); clearTimeout(timer); }, timer = setTimeout(() => { end(); f.remove(); ok({ stopped: 10 }); }, 10000);
  const hear = ({ source, data }) => { if (source !== f.contentWindow) return;
    if (data.stopped) { end(); f.remove(); ok({ stopped: data.stopped }); } else if (data.ready) f.contentWindow.postMessage({ hhs: 1, ...job }, '*');
    else if (data.done) { clearTimeout(timer); f.style.height = Math.min(520, Math.max(70, Math.ceil(data.high) + 4)) + 'px'; ok({ ...data, frame: f }); }
    else if (data.more) { if (f.isConnected) job.more?.(data); else end(); } };
  const { more, ...send } = job; job = Object.assign(send, {}); Object.defineProperty(job, 'more', { value: more });
  addEventListener('message', hear); f.onerror = () => { end(); no(new Error('The preview could not be loaded.')); }; f.src = '/frame'; place.append(f);
});
// tests may hold lines "w: 360", which check what follows at that width.
export async function runWeb(view, { src, tests = [], setup = '', width, more, js }) {
  const groups = []; for (const t of tests) if (/^w: \d+$/.test(t)) groups.push([+t.slice(3), []]); else { if (!groups.length) groups.push([width, []]); groups.at(-1)[1].push(t); }
  if (!groups.length) groups.push([width, []]); view.replaceChildren(); let all = null;
  for (const [i, [w, list]] of groups.entries()) {
    const place = i ? Object.assign(document.createElement('div'), { className: 'webhide' }) : view; if (i) view.append(place);
    const r = await once(place, { src, tests: list, setup, js, more: i ? undefined : more }, w); if (i) place.remove(); if (r.stopped) return r;
    r.tests.forEach(t => { if (groups.length > 1 && w) t.given = [`${w} pixels wide`]; }); all = all ? { ...all, err: all.err ?? r.err, tests: [...all.tests, ...r.tests] } : r;
  }
  return { ...all, web: true };
}
