"""Runs a learner's program and checks it. Used by the browser and by the site's own build."""
import ast, builtins, io, os, shutil, sys, tempfile, traceback

HINTS = {
    'NameError': 'Python does not know this name. Check the spelling, and that you created it on an earlier line.',
    'SyntaxError': 'Python could not read this line. Look for a missing quote, bracket or colon, here or on the line above.',
    'IndentationError': 'The spaces at the start of the line are off. Lines in the same block must line up.',
    'TypeError': 'A value has the wrong type for this action, such as adding text to a number.',
    'ValueError': 'The type is right but the value does not fit, such as int("abc").',
    'IndexError': 'That position does not exist. The first item is 0, the last is len(...) - 1.',
    'KeyError': 'That key is not in the dictionary.',
    'ZeroDivisionError': 'Something is divided by zero.',
    'AttributeError': 'This value has no method or attribute with that name.',
    'FileNotFoundError': 'No file with that name is here.',
    'EOFError': 'The program asked for more input than it was given.',
    'RecursionError': 'A function keeps calling itself and never stops.',
    'ModuleNotFoundError': 'That module is not available here. Check the spelling.',
}
LIMIT = 4000

def _async_in_the_page():
    """A page has no sockets or threads, so asyncio.run gets a small loop of its own that only waits."""
    import asyncio, time
    from asyncio import events
    class Waiting:
        def select(self, timeout):
            if timeout: time.sleep(timeout)
            return []
    class Loop(asyncio.BaseEventLoop):
        def __init__(self): super().__init__(); self._selector = Waiting()
        def _process_events(self, found): pass
        def _write_to_self(self): pass
    def run(main, *, debug=None, loop_factory=None):
        before = events._get_running_loop(); events._set_running_loop(None)
        try:
            with asyncio.Runner(debug=debug, loop_factory=Loop) as r: return r.run(main)
        finally: events._set_running_loop(before)
    asyncio.run = run
if sys.platform == 'emscripten': _async_in_the_page()

class _Out(io.StringIO):
    def write(self, s):
        if self.tell() > LIMIT: raise RuntimeError('The program printed too much. Is a loop running without end?')
        return super().write(s)

def run(src, inputs=(), setup='', keep_open=False):
    """Runs src in a fresh folder and namespace. Returns (namespace, printed text, error or None)."""
    here, there = os.getcwd(), tempfile.mkdtemp()
    os.chdir(there)
    queue, out, old = list(inputs), _Out(), (sys.stdout, builtins.input)
    ns, env0, err = {'__name__': '__main__'}, {'__name__': 'setup'}, None
    def ask(prompt=''):
        out.write(str(prompt))
        if not queue: raise EOFError('no more input')
        a = queue.pop(0); out.write(a + '\n'); return a
    if there not in sys.path: sys.path.insert(0, there)
    known = set(sys.modules)
    try:
        if setup: exec(compile(setup, '<setup>', 'exec'), env0)
        sys.stdout, builtins.input = out, ask
        exec(compile(src, 'main.py', 'exec'), ns)
    except SystemExit: pass
    except BaseException as e:
        lines = [f.lineno for f in traceback.extract_tb(e.__traceback__) if f.filename == 'main.py']
        line = getattr(e, 'lineno', None) if isinstance(e, SyntaxError) else lines[-1] if lines else None
        kind = type(e).__name__
        text = getattr(e, 'msg', None) if isinstance(e, SyntaxError) else str(e)
        err = {'kind': kind, 'text': text or '', 'line': line, 'hint': next((HINTS[c.__name__] for c in type(e).__mro__ if c.__name__ in HINTS), '')}
    finally:
        sys.stdout, builtins.input = old
        plt = sys.modules.get('matplotlib.pyplot')
        if plt and not keep_open: _keep(plt)
        ns['__cwd'], ns['__setup'] = there, env0; os.chdir(here)
    ns['__clean'] = lambda: (shutil.rmtree(there, True), sys.path.remove(there) if there in sys.path else None, [sys.modules.pop(k) for k in set(sys.modules) - known if getattr(sys.modules[k], '__file__', None) and str(sys.modules[k].__file__).startswith(there)])
    return ns, out.getvalue(), err

PICS = []
def pictures():
    """The charts drawn since the last call, as PNG images in base64."""
    out, PICS[:] = PICS[:], []
    return out
def _keep(plt):
    import base64
    for n in plt.get_fignums()[:4]:
        b = io.BytesIO(); plt.figure(n).savefig(b, format='png', dpi=110, bbox_inches='tight'); PICS.append(base64.b64encode(b.getvalue()).decode())
    plt.close('all')

def show(v):
    r = repr(v); return r if len(r) < 120 else r[:117] + '...'

def check(src, tests, setup=''):
    """tests: lines 'expression :: message', and 'in: a ; b' to run the program again with that input."""
    results, todo, inputs = [], [], ()
    def group():
        if not todo: return
        PICS.clear(); ns, out, err = run(src, inputs, setup, True); plt = sys.modules.get('matplotlib.pyplot')
        if err:
            if plt: plt.close('all')
            results.append({'ok': False, 'msg': 'The program runs without an error', 'got': '', 'err': err, 'out': out}); ns['__clean'](); return
        # The setup may hold helpers for the checks. They see the learner's names as well.
        helpers = ns['__setup']; helpers.update({k: v for k, v in ns.items() if not k.startswith('__')})
        env, here, old = {**helpers, **ns, 'out': out, 'src': src, 'lines': out.strip().splitlines()}, os.getcwd(), sys.stdout
        os.chdir(ns['__cwd']); sys.stdout = io.StringIO()
        try:
            for expr, msg in todo:
                got = ''
                try:
                    t = ast.parse(expr, mode='eval').body
                    if isinstance(t, ast.Compare) and len(t.ops) == 1 and isinstance(t.ops[0], ast.Eq):
                        # Each side is worked out once, so that a check may change something.
                        left, right = (eval(compile(ast.Expression(x), '', 'eval'), env) for x in (t.left, t.comparators[0]))
                        ok = bool(left == right)
                        if not ok and not (isinstance(t.left, ast.Name) and t.left.id == 'src'): got = show(left)
                    else: ok = bool(eval(expr, env))
                except Exception as e: ok, got = False, f'{type(e).__name__}: {e}'
                results.append({'ok': ok, 'msg': msg, 'got': got, 'given': list(inputs)})
        finally:
            if plt: _keep(plt)
            sys.stdout = old; os.chdir(here); ns['__clean']()
    for t in tests:
        if t.startswith('in:'): group(); todo = []; inputs = [x.strip() for x in t[3:].split(' ; ')]
        else: e, _, m = t.rpartition(' :: '); todo.append((e, m))
    group()
    return results
