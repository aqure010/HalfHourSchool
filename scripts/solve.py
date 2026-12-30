"""Works out the answers to code questions and proves that every exercise can be solved."""
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'public', 'py'))
import harness, practice
try: import numpy  # needed by the later AI lessons
except ImportError: pass
def one(j):
    if 'eval' in j:
        ns, out, err = harness.run(('import numpy as np\n' if 'np.' in j['eval'] else '') + '__v = repr(' + j['eval'] + ')'); ns['__clean'](); return err['kind'] if err else ns['__v']
    if 'out' in j:
        ns, out, err = harness.run(j['out']); ns['__clean'](); return err['kind'] if err else out.rstrip('\n')
    if 'tests' in j:
        r = harness.check(j['sol'], j['tests'], j['setup']); bad = [x for x in r if not x['ok']]
        s = harness.check(j['src'], j['tests'], j['setup'])
        return {'sol': json.dumps(bad) if bad or not r else '', 'start': all(x['ok'] for x in s)}
    ns, out, err = harness.run(j['src'], j['inputs'], j['setup']); ns['__clean'](); return err and f"{err['kind']}: {err['text']}"
print(json.dumps([one(j) for j in json.load(sys.stdin)]))
