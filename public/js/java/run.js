// Runs a learner's program and checks exercises. Used by the worker on the page and by the course builder.
import { compile } from './check.js';
import * as R from './runtime.js';
import './extra.js';
const NAMES = Object.keys(R).filter(k => k[0] === '$' || k === 'J'), HINTS = {
  DateTimeParseException: 'The text does not have the form of the pattern. Without a pattern, a date looks like 2027-05-31.', DateTimeException: 'This day or time does not exist.', NoSuchFileException: 'There is no such file or folder. On this page, files exist only while the program runs, so create it first.', ExecutionException: 'The task in the pool failed. getCause() gives the real reason.',
  ArrayIndexOutOfBoundsException: 'An array of length n has the places 0 to n - 1.', StringIndexOutOfBoundsException: 'A text of length n has the places 0 to n - 1.', IndexOutOfBoundsException: 'A list of size n has the places 0 to n - 1.', NullPointerException: 'A variable holds null, so there is no object to work with.', ArithmeticException: 'Check that the number is not 0 before dividing by it.', NumberFormatException: 'The text is not a number that Java can read. Spaces, commas and letters are not allowed.', InputMismatchException: 'The next thing that was typed is not of the kind the program asked for.', StackOverflowError: 'A method keeps calling itself. It needs a case where it stops.', ConcurrentModificationException: 'A collection was changed while a for-each loop went through it. Use removeIf, or collect the changes first.', UnsupportedOperationException: 'This collection cannot be changed. List.of and toList give such lists. Copy it: new ArrayList<>(list)', ClassCastException: 'The object is of another class. Check with instanceof first.', NoSuchElementException: 'There is nothing left to take, or no more typed lines to read.' };
const build = (js, get) => new Function(...NAMES, `"use strict";let $L=0;const $r=(v,l)=>{$L=l;return v};${js}\nreturn {get:n=>eval(n),line:()=>$L};`)(...NAMES.map(n => R[n]), get);

function execute(c, { inputs = [], flush }, job) { // c: what compile gave
  const io = R.session({ in: inputs.length ? inputs.join('\n') + '\n' : '', flush }), r = { out: '', err: null }; let p;
  try { p = build(c.js); io.line = p.line; r.value = job(p); } catch (e) {
    let x = e; try { x = R.$x(e); } catch { x = e; } if (x instanceof R.Exit) r.code = x.code; else if (x instanceof R.TooMuch) r.err = { kind: 'Stopped', text: 'the program printed too much', hint: 'A loop may print without end.' };
    else if (x instanceof R.J.Throwable) { const n = x.constructor.$m.name; let t; try { t = R.$s(x); } catch { t = n; } r.err = { kind: n, text: t.includes(': ') ? t.slice(t.indexOf(': ') + 2) : '', full: t, line: x.$line || undefined, hint: HINTS[n], thrown: true }; if (x.$cause && x.$cause !== x) r.err.text += ` (caused by ${R.$s(x.$cause)})`; } else r.err = { kind: 'This page could not run the program', text: String(e?.message ?? e), broken: true }; }
  r.out = io.out; return r;
}
const begin = (c, args = []) => p => { const C = R.$I(p.get(c.main.id)); C[c.main.slot](R.$arr('String', args)); };

export function run(src, o = {}) {
  const c = compile(src), w = c.warnings; if (c.errors.length) return { out: '', errors: c.errors, warnings: w }; if (!c.main) return { out: '', errors: [], warnings: w, err: { kind: 'No main method', text: 'the program has no place to start', hint: c.mainHint ?? 'A program starts at: public static void main(String[] args)' } };
  const { out, err, code } = execute(c, o, begin(c, o.args)); return { out, err, code, errors: [], warnings: w };
}
// setup may hold "class Probe { ... }" with helper methods for the tests. It is never mixed with the learner's own run.
// Tests are Java: "expression :: message". Before each group, main runs with the lines of "in:", and its output is in the variable out.
export function check(src, tests, setup = '', flush) {
  const c = compile(src), help = /^\s*class Probe \{([\s\S]*)\}\s*$/.exec(setup)?.[1] ?? '', w = c.warnings; if (c.errors.length) return { errors: c.errors, warnings: w, tests: tests.filter(t => !t.startsWith('in: ')).map(t => ({ ok: false, msg: t.split(' :: ').at(-1) })) };
  const res = []; let inputs = [], out = null, err = null; const main = () => { if (out !== null) return; const r = c.main ? execute(c, { inputs, flush }, begin(c)) : { out: '', err: null }; out = r.out; err = r.err; };
  for (const t of tests) {
    if (t.startsWith('in: ')) { inputs = t.slice(4).split(' ; '); out = null; continue; } const k = t.lastIndexOf(' :: '), x = t.slice(0, k), msg = t.slice(k + 4), item = { ok: false, msg, given: inputs.length ? inputs : undefined }; res.push(item);
    const needs = /\b(out|lines)\b/.test(x); if (needs) { main(); if (err && !/\berr\b/.test(x)) { item.err = { ...err }; continue; } }
    const lit = JSON.stringify(out ?? '').replace(/[\u007f-\uffff]/g, m => `\\u${m.charCodeAt(0).toString(16).padStart(4, '0')}`), code = JSON.stringify(src).replace(/[\u007f-\uffff]/g, m => `\\u${m.charCodeAt(0).toString(16).padStart(4, '0')}`);
    const head = `${src}\nclass Check__ ${c.classes.Main ? 'extends Main ' : ''}{ static String out = ${lit}; static String[] lines = out.split("\\n"); static String code = ${/\bcode\b/.test(x) ? code : '""'}; ${help} public static boolean test__() throws Throwable { return ${x}; } }`, d = compile(imports(head, x + help));
    if (d.errors.length) { const e = d.errors[0]; item.err = { kind: 'Not found as asked', text: e.text, hint: 'Check the names, the parameters and the types that the exercise asks for.' }; item.build = e.text; continue; }
    const r = execute(d, { inputs: [], flush: undefined }, p => R.$I(p.get(d.classes.Check__)).test__$0$s()); if (r.err) item.err = r.err; else item.ok = r.value === true; }
  return { tests: res, errors: [], warnings: w };
}
// Tests may use collections even when the learner's program does not import them.
function imports(s, x) { const need = [[/\b(List|ArrayList|Map|HashMap|TreeMap|Set|Arrays|Optional|Collections|Objects|Random|Comparator|Deque|ArrayDeque)\b/, 'java.util.*'], [/\b(Function|Predicate|Supplier|Consumer|BiFunction|UnaryOperator|BinaryOperator)\b/, 'java.util.function.*'], [/\b(Stream|IntStream|Collectors)\b/, 'java.util.stream.*'], [/\b(BigDecimal|BigInteger|RoundingMode)\b/, 'java.math.*'], [/\b(LocalDate|LocalTime|LocalDateTime|Duration|Period|DayOfWeek|Month|YearMonth|ZoneId|ZonedDateTime|Instant)\b/, 'java.time.*'], [/\b(Path|Files)\b/, 'java.nio.file.*'], [/\bIOException\b/, 'java.io.*']].filter(([r]) => r.test(x)).map(([, p]) => `import ${p};`).filter(l => !s.includes(l)); if (!need.length) return s; const m = /^\s*package [^;]+;/.exec(s); return m ? s.slice(0, m[0].length) + need.join('') + s.slice(m[0].length) : need.join('') + s; }
export { compile };
