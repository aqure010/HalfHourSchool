// Python in a background thread, so an endless loop can be stopped without freezing the page.
const ready = (async () => {
  const { loadPyodide } = await import('/py/314/pyodide.mjs'), py = await loadPyodide({ indexURL: '/py/314/' });
  py.FS.writeFile('/home/pyodide/harness.py', await (await fetch('/py/harness.py')).text());
  py.runPython(`import json, harness
def _run(j):
    d = json.loads(j)
    if 'tests' in d: return json.dumps({'tests': harness.check(d['src'], d['tests'], d.get('setup', ''))})
    ns, out, err = harness.run(d['src'], d.get('inputs', []), d.get('setup', '')); ns['__clean']()
    return json.dumps({'out': out, 'err': err})`);
  return py.globals.get('_run');
})();
ready.then(() => postMessage({ ready: true }), e => postMessage({ failed: String(e) }));
onmessage = async ({ data }) => { try { const f = await ready; postMessage({ id: data.id, started: true }); postMessage({ id: data.id, ...JSON.parse(f(JSON.stringify(data.job))) }); } catch (e) { postMessage({ id: data.id, crash: String(e) }); } };
