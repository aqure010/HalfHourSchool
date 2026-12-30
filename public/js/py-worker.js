// Python in a background thread, so an endless loop can be stopped without freezing the page.
const PACKAGES = [ // loaded only when a program mentions them
  [/numpy|\b(grad|minigpt)\b/, ['numpy']], [/pandas/, ['pandas']], [/matplotlib/, ['matplotlib']],
  [/openpyxl/, ['/py/314/et_xmlfile-2.0.0-py3-none-any.whl', '/py/314/openpyxl-3.1.5-py2.py3-none-any.whl']],
];
const loaded = new Set();
const ready = (async () => {
  const { loadPyodide } = await import('/py/314/pyodide.mjs'), py = await loadPyodide({ indexURL: '/py/314/', env: { MPLBACKEND: 'agg', HOME: '/home/pyodide' } });
  await Promise.all(['harness', 'practice', 'grad', 'minigpt'].map(async m => py.FS.writeFile(`/home/pyodide/${m}.py`, await (await fetch(`/py/${m}.py`)).text())));
  py.runPython(`import sys; sys.path.append('/home/pyodide')
import json, harness, practice
def _run(j):
    d = json.loads(j)
    if 'tests' in d: return json.dumps({'tests': harness.check(d['src'], d['tests'], d.get('setup', '')), 'pics': harness.pictures()})
    ns, out, err = harness.run(d['src'], d.get('inputs', []), d.get('setup', '')); ns['__clean']()
    return json.dumps({'out': out, 'err': err, 'pics': harness.pictures()})`);
  return { py, run: py.globals.get('_run') };
})();
ready.then(() => postMessage({ ready: true }), e => postMessage({ failed: String(e) }));
onmessage = async ({ data }) => {
  try {
    const { py, run } = await ready, job = JSON.stringify(data.job);
    for (const [need, names] of PACKAGES) for (const p of names) if (need.test(job) && !loaded.has(p)) { await py.loadPackage(p, { messageCallback() {}, errorCallback() {} }); py.runPython(`import ${/openpyxl|et_xml/.test(p) ? p.match(/(openpyxl|et_xmlfile)/)[1] : p === 'matplotlib' ? 'matplotlib.pyplot' : p}`); loaded.add(p); }
    postMessage({ id: data.id, started: true }); postMessage({ id: data.id, ...JSON.parse(run(job)) });
  } catch (e) { postMessage({ id: data.id, crash: String(e) }); }
};
