"""Works out the answers to code questions and proves that every exercise can be solved."""
import json, os, re, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'public', 'py'))
os.environ['MPLBACKEND'] = 'agg'
import harness, practice
try: import numpy  # needed by the later AI lessons
except ImportError: pass
MODULES = 'collections copy dataclasses datetime decimal fractions functools hashlib heapq http itertools json math operator os pathlib random re shlex statistics string sqlite3 urllib.parse hmac secrets html'.split()
def before(expr):
    """The imports an expression needs, such as re.sub(...) or np.sqrt(...)."""
    used = [m for m in MODULES if re.search(r'(?<![\w."\'])' + m + r'\.\w', expr)]
    return ''.join(f'import {m}\n' for m in used) + ('import numpy as np\n' if 'np.' in expr else '') + ('import pandas as pd\n' if 'pd.' in expr else '')
def one(j):
    if 'eval' in j:
        ns, out, err = harness.run(before(j['eval']) + '__v = repr(' + j['eval'] + ')'); ns['__clean'](); return err['kind'] if err else ns['__v']
    if 'out' in j:
        ns, out, err = harness.run(j['out']); ns['__clean'](); return err['kind'] if err else out.rstrip('\n')
    if 'tests' in j:
        r = harness.check(j['sol'], j['tests'], j['setup']); bad = [x for x in r if not x['ok']]
        s = harness.check(j['src'], j['tests'], j['setup'])
        return {'sol': json.dumps(bad) if bad or not r else '', 'start': all(x['ok'] for x in s)}
    ns, out, err = harness.run(j['src'], j['inputs'], j['setup']); ns['__clean'](); return err and f"{err['kind']}: {err['text']}"
print(json.dumps([one(j) for j in json.load(sys.stdin)]))
