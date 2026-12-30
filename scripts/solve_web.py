"""The same work for the web course: pages and JavaScript, run in Chrome with the site's own sandbox."""
import asyncio, functools, http.server, json, os, re, shutil, sys, threading
from playwright.async_api import async_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self):
        if self.path == '/frame': self.send_header('Content-Security-Policy', re.search(r'\n/frame\n.*?\n  Content-Security-Policy: ([^\n]*)', open(os.path.join(ROOT, '_headers')).read(), re.S)[1])
        super().end_headers()
    def translate_path(self, path): return super().translate_path('/frame.html' if path == '/frame' else path)  # as Cloudflare does
JS = """async j => { const { runWeb } = await import('/js/web.js'), view = document.body.appendChild(document.createElement('div')); view.style.width = '760px';
  const run = async (src, tests) => { const r = await runWeb(view, { src, tests, setup: j.setup, width: j.width, js: j.js }); if (r.stopped) throw new Error('stopped, a loop never ends'); return r; };
  let v;
  if ('sol' in j) { const a = await run(j.sol, j.tests), b = await run(j.src, j.tests), bad = a.tests.filter(x => !x.ok); v = { sol: bad.length || a.err ? JSON.stringify([bad, a.err]) : '', start: b.tests.every(x => x.ok) }; }
  else if ('page' in j) v = (await run(j.src, [])).err;
  view.remove(); return v; }"""
NODE = """const vm = require('vm'), jobs = JSON.parse(require('fs').readFileSync(0));
FMT const val = v => fmt(v);
(async () => { const r = []; for (const j of jobs) { let out = []; const ctx = vm.createContext({ console: { log: (...a) => out.push(a.map(x => show(x)).join(' ')) }, setTimeout, clearTimeout, URL, URLSearchParams, structuredClone, Intl });
  try { if ('eval' in j) r.push(val(await vm.runInContext('(' + j.eval + ')', ctx))); else { vm.runInContext(j.out, ctx); await new Promise(x => setTimeout(x, /setTimeout|await|then|Promise/.test(j.out) ? 400 : 0)); r.push(out.join('\\n')); } } catch (e) { r.push(out.length ? out.join('\\n') + '\\n' + e.name : e.name); } }
  console.log(JSON.stringify(r)); })();"""
NODE = NODE.replace('FMT', re.search(r'/\*fmt\*/(.*?)/\*end\*/', open(os.path.join(ROOT, 'frame.html')).read(), re.S)[1])
async def main(jobs):
    import subprocess
    pure = [i for i, j in enumerate(jobs) if 'eval' in j or 'out' in j]; answers = [None] * len(jobs)
    if pure:
        for i, v in zip(pure, json.loads(subprocess.run(['node', '-e', NODE], input=json.dumps([jobs[i] for i in pure]), capture_output=True, text=True, check=True).stdout)): answers[i] = v
    rest = [i for i in range(len(jobs)) if i not in set(pure)]
    if rest:
        s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT)); threading.Thread(target=s.serve_forever, daemon=True).start()
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path=shutil.which('google-chrome'), args=['--no-sandbox', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'])
            async def work():
                pg = await b.new_page(); await pg.goto(f'http://127.0.0.1:{s.server_port}/js/config.js')
                while rest:
                    i = rest.pop(0)
                    try:
                        answers[i] = await pg.evaluate(JS, jobs[i])
                        if 'sol' in jobs[i] and answers[i]['sol']: await asyncio.sleep(1); answers[i] = await pg.evaluate(JS, jobs[i])  # once more: a picture may have come late
                    except Exception as e: answers[i] = {'sol': str(e)[:300], 'start': False} if 'sol' in jobs[i] else str(e)[:300]
            await asyncio.gather(*(work() for _ in range(8))); await b.close()
    print(json.dumps(answers))
asyncio.run(main(json.load(sys.stdin)))
