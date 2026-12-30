// Python in a background thread, so an endless loop can be stopped without freezing the page.
const NUMPY = '/py/314/numpy-2.6.0-cp314-cp314-pyemscripten_2026_0_wasm32.whl';
let numpy = null;
const ready = (async () => {
  const { loadPyodide } = await import('/py/314/pyodide.mjs'), py = await loadPyodide({ indexURL: '/py/314/' });
  await Promise.all(['harness', 'practice', 'grad', 'minigpt'].map(async m => py.FS.writeFile(`/home/pyodide/${m}.py`, await (await fetch(`/py/${m}.py`)).text())));
  py.runPython(`import sys; sys.path.append('/home/pyodide')
import json, harness, practice
def _run(j):
    d = json.loads(j)
    if 'tests' in d: return json.dumps({'tests': harness.check(d['src'], d['tests'], d.get('setup', ''))})
    ns, out, err = harness.run(d['src'], d.get('inputs', []), d.get('setup', '')); ns['__clean']()
    return json.dumps({'out': out, 'err': err})`);
  return { py, run: py.globals.get('_run') };
})();
ready.then(() => postMessage({ ready: true }), e => postMessage({ failed: String(e) }));
onmessage = async ({ data }) => {
  try {
    const { py, run } = await ready, job = JSON.stringify(data.job);
    if (/numpy|\b(grad|minigpt)\b/.test(job)) { await (numpy ??= py.loadPackage(NUMPY, { messageCallback() {}, errorCallback() {} })); py.runPython('import numpy'); }
    postMessage({ id: data.id, started: true }); postMessage({ id: data.id, ...JSON.parse(run(job)) });
  } catch (e) { postMessage({ id: data.id, crash: String(e) }); }
};
