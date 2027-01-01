// Works out the answers of the Java course with the page's own runner, and compares each program with the real Java when a JDK is installed.
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { run, check, compile } from '../public/js/java/run.js';
const IMPORTS = 'import java.util.*; import java.util.function.*; import java.util.stream.*; ';
// A piece of code without a class is put into a main method. Types and methods written before "main:" go beside it.
export const whole = c => { if (/^\s*(import|package|(public |final |abstract |sealed )*(class|interface|record|enum) )/m.test(c) && /static void main/.test(c)) return c; const [body, side = ''] = c.split(/\n?^main:$\n?/m).reverse(); return `${IMPORTS}public class Main { ${side.replace(/\n/g, '\n')}\npublic static void main(String[] args) ${/throw new Exception|Thread\.sleep/.test(body) ? 'throws Exception ' : ''}{\n${body}\n} }`; };
const SHOW = 'static String show__(Object o) { if (o instanceof String s) return "\\"" + s + "\\""; if (o instanceof Character c) return "\'" + c + "\'"; if (o instanceof int[] a) return Arrays.toString(a); return String.valueOf(o); }';
const valueOf = c => { const k = c.lastIndexOf('; '), pre = k < 0 ? '' : c.slice(0, k + 1), x = k < 0 ? c : c.slice(k + 2); return `${IMPORTS}public class Main { ${SHOW}\npublic static void main(String[] args) {\n${pre} System.out.print(show__(${x}));\n} }`; };
export function solveJava(jobs) {
  const progs = [], add = (src, inputs, mine) => mine.err?.kind === 'Stopped' || progs.push({ src, inputs: inputs ?? [], mine }); const say = r => r.errors.length ? `line ${r.errors[0].line}: ${r.errors[0].text}` : r.err ? `${r.err.kind}: ${r.err.text}` : '';
  const res = jobs.map(j => {
    if ('eval' in j || 'out' in j) { const src = 'eval' in j ? valueOf(j.eval) : whole(j.out), r = run(src); add(src, [], r); if (r.errors.length) return `does not compile, ${say(r)}`; return (r.out.replace(/\n$/, '') + (r.err ? `${r.out ? '\n' : ''}${r.err.kind}` : '')) || 'nothing'; }
    if (j.tests) { const first = j.tests.find(t => t.startsWith('in: ')), ins = first ? first.slice(4).split(' ; ') : [], full = s => s, s = check(j.sol, j.tests, j.setup), b = s.tests.filter(t => !t.ok), st = check(j.src, j.tests, j.setup); add(full(j.sol), ins, run(full(j.sol), { inputs: ins })); add(full(j.src), ins, run(full(j.src), { inputs: ins })); return { sol: s.errors.length ? say(s) : b.length || !s.tests.length ? JSON.stringify(b) : '', start: !st.errors.length && st.tests.every(t => t.ok) }; }
    const src = j.src, r = run(src, { inputs: j.inputs }); add(src, j.inputs, r); return say(r) || null; });
  compare(progs); return res;
}
function compare(progs) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/JAVA/.test(k))); try { execFileSync('javac', ['-version'], { env, stdio: 'ignore' }); } catch { console.log('No JDK here: the programs were not compared with the real Java.'); return; }
  const dir = mkdtempSync(join(tmpdir(), 'hhs-')); progs.forEach((p, i) => { mkdirSync(join(dir, String(i))); writeFileSync(join(dir, String(i), 'Main.java'), p.src); writeFileSync(join(dir, String(i), 'in'), p.inputs.length ? p.inputs.join('\n') + '\n' : ''); });
  execFileSync('java', [new URL('Jdk.java', import.meta.url).pathname, dir], { env, stdio: ['ignore', 'inherit', 'inherit'], maxBuffer: 1e8 }); const bad = [];
  progs.forEach((p, i) => { const t = readFileSync(join(dir, String(i), 'res'), 'utf8'), m = p.mine, name = p.src.replace(IMPORTS, '').slice(0, 260); if (t[0] === 'N') return; if (t[0] === 'E') { if (!m.errors.length) bad.push(`Real Java refuses this, the page does not: ${t}\n${name}`); else if (+/^E(\d+)/.exec(t)[1] !== m.errors[0].line) bad.push(`First mistake on line ${/\d+/.exec(t)}, the page says ${m.errors[0].line} (${m.errors[0].text} / ${t.slice(0, 120)})\n${name}`); return; } if (m.errors.length) return void bad.push(`The page refuses this, real Java does not: line ${m.errors[0].line}: ${m.errors[0].text}\n${name}`);
    const [err, out] = [t.slice(1, t.indexOf('\0')), t.slice(t.indexOf('\0') + 1)], mine = m.err ? m.err.full ?? m.err.kind : ''; if (err === 'no main' && m.err?.kind === 'No main method') return; if (/nanoTime|currentTimeMillis|Math\.random|new Random\(\)|shuffle\([^,)]*\)|randomUUID|ThreadLocalRandom|StackOverflow|LocalDate\.now|Instant\.now/.test(p.src)) return; if (out !== m.out || err !== mine) bad.push(`Different results.\nreal: ${JSON.stringify(out.slice(0, 300))} ${err}\npage: ${JSON.stringify(m.out.slice(0, 300))} ${mine}\n${name}`); });
  rmSync(dir, { recursive: true }); if (bad.length) throw new Error(`\n${bad.slice(0, 12).join('\n\n')}\n${bad.length} programs differ from the real Java`); console.log(`  ${progs.length} programs give the same result in the real Java`);
}
export { compile };
