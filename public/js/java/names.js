// First part of the checker: classes, their members, and the names of types.
import { parse } from './parse.js';
import { P, U, C, A, K, BOX, isP, box, lang, OBJ, show, erase, desc, subst, mapOf, supers, same, sub } from './types.js';
import { STUBS } from './stubs.js';

export const MAXERR = 12;
export const lib = { pkgs: null }; // package name -> Map of classes
export const checked = ci => { const t = lang.L.get('Throwable'), r = lang.L.get('RuntimeException'), e = lang.L.get('Error'), is = (c, x) => !!c && (c === x || is(c.sup?.c, x)); return is(ci, t) && !is(ci, r) && !is(ci, e); };
export const near = (n, list) => { // the closest known name, for “Did you mean”
  const d = (a, b) => { const m = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) m[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] !== b[j - 1])); return m[a.length][b.length]; };
  let best = null, k = 3; for (const x of list) { if (!x || x === n) continue; if (x.toLowerCase() === n.toLowerCase()) return x; const v = d(n, x); if (v < k && v < Math.max(2, n.length / 2 + .5)) { k = v; best = x; } } return best; };
export const an = s => (/^[aeiou]/i.test(s) ? 'an ' : 'a ') + s;

let uid = 0; export const next = () => uid++;
export class Scope { constructor(up, x = {}) { this.up = up; this.m = new Map(); Object.assign(this, x); } }
export class Names {
  constructor(src, isLib) { this.src = src; this.lib = isLib; this.errs = []; this.warns = []; this.all = []; this.top = new Map(); this.imports = new Map(); this.stars = []; this.statics = []; }
  err(n, msg, hint) { const p = n.p ?? 0, e = n.e ?? p + 1; if (!this.errs.some(x => x.p === p && x.msg === msg)) this.errs.push({ p, e, msg, hint, at: this.lib ? this.cur?.name : undefined }); return U; }
  warn(n, msg, hint) { if (!this.warns.some(x => x.p === n.p && x.msg === msg)) this.warns.push({ p: n.p, e: n.e, msg, hint }); }
  quiet(f) { const e = this.errs, w = this.warns, s = this.spec; this.errs = []; this.warns = []; this.spec = true; try { const r = f(); return [r, this.errs]; } finally { this.errs = e; this.warns = w; this.spec = s; } }
  line(p) { if (!this.L) { this.L = [0]; for (let i = 0; i < this.src.length; i++) if (this.src[i] === '\n') this.L.push(i + 1); } let a = 0, b = this.L.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (this.L[m] <= p) a = m; else b = m - 1; } return a + 1; }

  // ---- classes: first their names, then what they extend, then their members
  declare(d, outer, pkg, scope) {
    const ci = { name: d.n, show: d.n, kind: d.kind, d, outer, pkg, lib: this.lib, m: d.m ?? new Set(), tp: [], sup: null, ifs: [], fields: new Map(), methods: new Map(), ctors: [], types: new Map(), depth: outer ? outer.depth + 1 : 0, scope, bin: outer ? `${outer.bin}$${d.n}` : d.n };
    ci.id = this.lib ? (outer ? `J.${outer.name}_${d.n}` : `J.${d.n}`) : `$C_${d.n || 'anon'}_${next()}`; ci.st = !outer || ['interface', 'enum', 'record', 'annotation'].includes(d.kind) || ci.m.has('static') || outer.kind === 'interface' || this.lib; ci.abs = ci.m.has('abstract') || d.kind === 'interface' || ci.m.has('sealed') && d.kind === 'interface'; ci.fin = ci.m.has('final') || d.kind === 'record'; if (outer && this.lib) ci.show = `${outer.name}.${d.n}`;
    if (this.lib) d.ann?.forEach(a => ci.m.add(a.n.toLowerCase())); for (const t of d.types) { if (ci.types.has(t.n)) this.err({ p: t.np, e: t.ne }, `class ${t.n} is already defined in class ${d.n}`); ci.types.set(t.n, this.declare(t, ci, pkg)); } this.all.push(ci); return ci;
  }
  scopeOf(ci) { if (ci.cs) return ci.cs; const up = ci.outer && !ci.scope ? this.scopeOf(ci.outer) : ci.scope ?? null; return ci.cs = new Scope(up, { cls: ci, types: new Map(ci.tp.map(v => [v.n, v])) }); }
  typeVars(tp, scope) { const vs = tp.map(t => ({ k: 'v', n: t.n, b: null, d: t })); vs.forEach(v => scope.types.set(v.n, v)); vs.forEach(v => { if (v.d.b.length) { v.b = this.type(v.d.b[0], scope); if (v.d.b.length > 1) v.more = v.d.b.slice(1).map(x => this.type(x, scope)); } }); return vs; }
  headers(ci) {
    this.cur = ci; const d = ci.d, s = this.scopeOf(ci); ci.tp = this.typeVars(d.tp ?? [], s); s.noMembers = true;
    if (d.ext) { const t = this.type(d.ext, s), loop = x => { for (let c = x; c; c = c.sup?.c) if (c === ci) return true; return false; };
      if (t.k === 'c') { if (t.c.kind === 'interface') this.err(d.ext, 'no interface expected here', `${t.c.name} is an interface. A class implements it: class ${ci.name} implements ${t.c.name}`); else if (t.c.fin || t.c.kind === 'enum') this.err(d.ext, `cannot inherit from final ${t.c.name}`); else if (loop(t.c)) this.err(d.ext, `cyclic inheritance involving ${ci.name}`); else if (!this.lib && t.c.lib && !t.c.m.has('open')) { this.err(d.ext, `this page cannot extend ${t.c.name}`, `Real Java allows it. Here, keep ${an(t.c.name)} in a field instead, which is usually the better design too.`); } else ci.sup = t; } }
    for (const x of d.impl ?? []) { const t = this.type(x, s); if (t.k === 'c') { if (t.c.kind !== 'interface') this.err(x, 'interface expected here', `${t.c.name} is a class. Use extends for a class, and implements for an interface.`); else ci.ifs.push(t); } }
    if (d.permits) ci.permits = d.permits.map(x => this.type(x, s).c).filter(Boolean); s.noMembers = false;
    if (ci.name !== 'Object' || !this.lib) { if (!ci.sup) ci.sup = this.lib ? (ci.kind === 'interface' ? null : ci.kind === 'enum' ? C(lang.L.get('Enum'), [C(ci)]) : OBJ()) : ci.kind === 'enum' ? C(lang.L.get('Enum'), [C(ci)]) : ci.kind === 'record' ? K('Record') : ci.kind === 'interface' ? null : OBJ(); }
  }
  sealing(ci) { // the rules of sealed classes, once every class is known
    for (const s of [ci.sup, ...ci.ifs].filter(Boolean)) { const c = s.c; if (c.lib || !c.m.has('sealed')) continue; if (c.permits && !c.permits.includes(ci)) this.err({ p: ci.d.np, e: ci.d.ne }, `class is not allowed to extend sealed class: ${c.name} (as it is not listed in its 'permits' clause)`); if (!ci.fin && ci.kind !== 'enum' && !ci.m.has('sealed') && !ci.m.has('non-sealed')) this.err({ p: ci.d.np, e: ci.d.ne }, 'sealed, non-sealed or final modifiers expected', `${c.name} is sealed, so each class below it must say whether it can be extended.`); } }
  self(ci) { return C(ci, ci.tp); }
  flags(m, ci) { const acc = m.has('private') ? 'private' : m.has('protected') ? 'protected' : m.has('public') || ci.kind === 'interface' ? 'public' : ''; return { acc, st: m.has('static'), fin: m.has('final') }; }
  members(ci) {
    this.cur = ci; const d = ci.d, s = this.scopeOf(ci), iface = ci.kind === 'interface';
    const add = m => { const l = ci.methods.get(m.n) ?? []; if (!this.lib && l.some(x => x.ps.length === m.ps.length && x.ps.every((p, i) => desc(p) === desc(m.ps[i])))) this.err(m.at, `method ${this.sig(m)} is already defined in ${this.what(ci)}`, 'Two methods may share a name only when their parameters differ.'); l.push(m); ci.methods.set(m.n, l); return m; };
    const field = (n, t, f, x = {}) => { if (ci.fields.has(n) && x.at) this.err(x.at, `variable ${n} is already defined in ${this.what(ci)}`); const v = { n, t, ci, field: true, ...f, ...x }; ci.fields.set(n, v); return v; };
    for (const c of d.consts ?? []) field(c.n, C(ci), { acc: 'public', st: true, fin: true }, { at: c, en: true, js: this.lib ? `${ci.id}.${c.n}` : undefined });
    for (const c of d.comps ?? []) field(c.n, this.type(c.ty, s), { acc: 'private', st: false, fin: true }, { at: c, comp: true });
    for (const f of d.fields) for (const v of f.v) { if (f.isVar) this.err(f, "'var' is not allowed here", 'Only a variable inside a method may be declared with var. Write the type.'); const fl = this.flags(f.m, ci); if (iface) fl.st = fl.fin = true; if (ci.kind === 'record' && !fl.st) this.err(v, 'field declaration must be static', 'The fields of a record are the ones in its header.'); const t = f.isVar ? U : this.type(v.ty, s); v.f = field(v.n, t, fl, { at: v, init: v.init }); if (this.lib) v.f.js = `${ci.id}.${v.n}`; }
    const method = m => { const ms = new Scope(s, { types: new Map(), st: m.m.has('static') }), tp = this.typeVars(m.tp, ms), fl = this.flags(m.m, ci); return { n: m.n, ci, tp, ...fl, ps: m.ps.map(p => this.type(p.ty, ms)), va: m.ps.at(-1)?.va ?? false, th: m.th.map(t => this.type(t, ms)), d: m, scope: ms, at: { p: m.np, e: m.ne }, names: m.ps.map(p => p.n) }; };
    for (const m of d.methods) { const x = method(m); x.ret = this.type(m.ret, x.scope); x.def = m.m.has('default'); x.abs = m.m.has('abstract') || iface && !x.def && !x.st && !m.body; const sl = this.lib && m.ann.find(a => a.n.startsWith('S_')); x.slot = sl ? sl.n.slice(2) : `${m.n}$${x.va && this.lib ? 'v' : x.ps.length}`;
      if (!this.lib) { if (x.abs && m.body) this.err(x.at, 'abstract methods cannot have a body'); else if (!x.abs && !m.body) this.err(x.at, 'missing method body, or declare abstract', 'Add a body between { and }. A semicolon right after the ) is often the cause.'); if (x.abs && !ci.abs && ci.kind !== 'enum') this.err({ p: d.np ?? m.np, e: d.ne ?? m.ne }, `${ci.name} is not abstract and does not override abstract method ${this.sig(x)} in ${ci.name}`, 'A class with an abstract method must be abstract itself.'); if (iface && m.body && !x.def && !x.st && x.acc !== 'private') this.err(x.at, 'interface abstract methods cannot have body', 'Put the word default before the method if it should have a body.'); } add(x); }
    for (const k of d.ctors) { const comp = !k.ps, kd = comp ? { ...k, ps: d.comps.map(c => ({ ...c })) } : k, x = method(kd); x.ctor = true; x.comp = comp; x.ret = P.void; if (!this.lib && ci.ctors.some(y => y.ps.length === x.ps.length && y.ps.every((p, i) => desc(p) === desc(x.ps[i])))) this.err(x.at, `constructor ${this.sig(x)} is already defined in ${this.what(ci)}`); ci.ctors.push(x); x.slot = this.lib ? '$init' : `${ci.id}_${ci.ctors.length}`; }
    if (ci.kind === 'record' && !this.lib) { const ps = d.comps.map(c => ci.fields.get(c.n).t); if (!ci.ctors.some(k => k.ps.length === ps.length && k.ps.every((p, i) => same(p, ps[i])))) ci.ctors.push({ ctor: true, canon: true, n: ci.name, ci, tp: [], ps, va: d.comps.at(-1)?.va ?? false, names: d.comps.map(c => c.n), th: [], acc: 'public', ret: P.void, slot: `${ci.id}_c` }); for (const c of d.comps) if (!(ci.methods.get(c.n) ?? []).some(m => !m.ps.length)) add({ n: c.n, ci, tp: [], ps: [], th: [], acc: 'public', ret: ci.fields.get(c.n).t, slot: `${c.n}$0`, acs: true, at: c, d: null }); }
    if (ci.kind === 'enum' && !this.lib) { const f = { ci, tp: [], th: [], acc: 'public', st: true, at: d, syn: true }; add({ n: 'values', ps: [], ret: A(C(ci)), slot: 'values$0', ...f }); add({ n: 'valueOf', ps: [K('String')], ret: C(ci), slot: 'valueOf$1', ...f }); }
    if (!ci.ctors.length && !iface) ci.ctors.push({ ctor: true, dflt: true, n: ci.name, ci, tp: [], ps: [], th: [], acc: ci.kind === 'enum' ? 'private' : '', ret: P.void, slot: this.lib ? '$init' : `${ci.id}_0`, at: d });
  }
  what(ci) { return `${ci.kind === 'annotation' ? '@interface' : ci.kind} ${ci.name ? ci.show : '<anonymous>'}`; }
  sig(m) { return `${m.n}(${m.ps.map((p, i) => m.va && i === m.ps.length - 1 ? show(p.e) + '...' : show(p)).join(',')})`; }
  // Every way to reach a method from a type, nearest class first. Overridden ones are left out.
  find(t, n) { const out = [], seen = new Set(), done = new Set(), walk = s => { if (s.k !== 'c' || done.has(s.c)) return; done.add(s.c); const map = mapOf(s); for (const m of s.c.methods.get(n) ?? []) { const key = s.c.lib ? `${m.slot}|${m.ps.map(desc)}` : m.slot; if (seen.has(key) || seen.has(m.slot)) continue; seen.add(key); (m.also ?? []).forEach(x => seen.add(x)); out.push({ m, map, t: s }); } supers(s).forEach(walk); }; if (t.k === 'v') supers(t).forEach(walk); else if (t.k === 'a') walk(OBJ()); else walk(t); if (t.k === 'v' || t.c?.kind === 'interface') walk(OBJ()); return out; }
  field(t, n) { const walk = s => { if (s.k !== 'c') return null; const f = s.c.fields.get(n); if (f) return { f, map: mapOf(s) }; for (const x of supers(s)) { const r = walk(x); if (r) return r; } return null; }; if (t.k === 'v') { for (const s of supers(t)) { const r = walk(s); if (r) return r; } return null; } return walk(t); }

  // Gives each method its name in the running program. A method that overrides another has the same one.
  slots(ci) {
    if (ci.slotted) return; ci.slotted = true; if (ci.sup && !ci.sup.c.lib) this.slots(ci.sup.c); ci.ifs.forEach(i => !i.c.lib && this.slots(i.c)); const me = this.self(ci), sup = [ci.sup, ...ci.ifs].filter(Boolean); if (ci.kind === 'interface') sup.push(OBJ());
    const who = ci.name || 'the anonymous class', long = m => m.ps.map(p => desc(p).replace(/\W/g, '_')).join('$');
    for (const [n, l] of ci.methods) for (const m of l) {
      const twins = l.filter(x => x.ps.length === m.ps.length).length > 1;
      if (m.st) { if (!m.syn) { m.slot = `${n}$${m.ps.length}$s${twins ? long(m) : ''}`; for (const s of sup) for (const o of this.find(s, n)) if (!o.m.st && o.m.ps.length === m.ps.length && o.m.ps.every((p, i) => same(erase(subst(p, o.map)), erase(m.ps[i])))) this.err(m.at, `${this.sig(m)} in ${who} cannot override ${this.sig(o.m)} in ${o.m.ci.name}: overriding method is static`); } continue; }
      const over = []; if (m.acc !== 'private') for (const s of sup) for (const o of this.find(s, n)) { if (o.m.st || o.m.acc === 'private' || o.m.ps.length !== m.ps.length || over.includes(o.m)) continue; const mp = new Map(o.map); o.m.tp.forEach((v, i) => mp.set(v, m.tp[i] ?? U)); if (!o.m.ps.every((p, i) => { const q = subst(p, mp); return same(q, m.ps[i]) || desc(q) === desc(m.ps[i]); })) continue;
        over.push(o.m); const r = subst(o.m.ret, mp), verb = o.m.ci.kind === 'interface' && ci.kind !== 'interface' ? 'implement' : 'override', head = `${this.sig(m)} in ${who} cannot ${verb} ${this.sig(o.m)} in ${o.m.ci.name}`, rk = { private: 0, '': 1, protected: 2, public: 3 };
        if (o.m.fin) this.err(m.at, `${head}: overridden method is final`); else if (isP(m.ret) || isP(r) ? m.ret !== r && r.k !== 'u' && m.ret.k !== 'u' : !sub(m.ret, r) && !sub(erase(m.ret), erase(r))) this.err(m.at, `${head}: return type ${show(m.ret)} is not compatible with ${show(r)}`);
        if (rk[m.acc] < rk[o.m.acc]) this.err(m.at, `${head}: attempting to assign weaker access privileges; was ${o.m.acc || 'package'}`, `Put the word ${o.m.acc} in front of the method.`);
        for (const e of m.th) if (e.k === 'c' && checked(e.c) && !o.m.th.some(x => sub(e, subst(x, mp)))) this.err(m.at, `${head}: overridden method does not throw ${show(e)}`); }
      const a = m.d?.ann?.find(x => x.n === 'Override'); if (a && !over.length && !(ci.kind === 'record' && !m.ps.length && ci.fields.get(n)?.comp)) { const c = new Set(sup.flatMap(s => this.names(s))), g = near(n, c); this.err(a, 'method does not override or implement a method from a supertype', c.has(n) ? 'The name matches, but the parameters are different from the ones above.' : g ? `Did you mean ${g}?` : 'Check the spelling of the name, or remove @Override.'); }
      if (over.length) { m.slot = over[0].slot; m.also = over.slice(1).map(o => o.slot).filter(x => x !== m.slot); } else if (m.acc === 'private') m.slot = `${n}$${m.ps.length}$p${ci.id}${twins ? '$' + long(m) : ''}`; else { const taken = new Set([...l.filter(x => x !== m && x.done && !x.st), ...sup.flatMap(s => this.find(s, n).map(o => o.m))].map(x => x.slot)); m.slot = `${n}$${m.ps.length}`; if (taken.has(m.slot)) m.slot += '$' + long(m); } m.done = true;
    }
    void me; if (!ci.abs && ci.kind !== 'annotation') this.complete(ci);
  }
  names(t) { const out = new Set(), walk = s => { if (s.k !== 'c') return; s.c.methods.forEach((_, n) => out.add(n)); supers(s).forEach(walk); }; walk(t.k === 'v' ? t.b ?? OBJ() : t); return [...out].filter(x => !['wait', 'notify', 'clone'].includes(x)); }
  complete(ci) { // is every abstract method written?
    const have = new Map(), abs = [], done = new Set(), walk = s => { if (done.has(s.c)) return; done.add(s.c); for (const l of s.c.methods.values()) for (const m of l) { if (m.st) continue; if (m.abs) abs.push(m); else [m.slot, ...(m.also ?? [])].forEach(x => have.set(x, m)); } supers(s).forEach(walk); }; walk(this.self(ci));
    const d = ci.d; if (ci.kind === 'enum' && d.consts.length && d.consts.every(c => c.body)) return;
    for (const m of abs) if (!have.has(m.slot) && !['equals$1', 'hashCode$0', 'toString$0'].includes(m.slot)) { this.err(ci.name ? { p: d.np, e: d.ne } : d.at ?? { p: d.np ?? 0, e: d.ne }, `${ci.name || '<anonymous class>'} is not abstract and does not override abstract method ${this.sig(m)} in ${m.ci.name}`, `Write the method ${m.n}, with exactly these parameters, in ${ci.name || 'the class'}.`); return; }
  }

  // ---- names of types
  lookType(n, s) {
    const member = (c, own) => c && (c.types.get(n) ?? (own ? undefined : member(c.sup?.c) ?? c.ifs.map(i => member(i.c)).find(Boolean)));
    for (let x = s; x; x = x.up) { const t = x.types?.get(n); if (t) return t.k ? t : C(t); if (x.cls) { if (x.cls.name === n) return C(x.cls); const m = member(x.cls, x.noMembers); if (m) return C(m); } }
    const c = this.top.get(n) ?? this.libScope?.get(n) ?? this.imports.get(n) ?? lang.L.get(n) ?? this.stars.map(p => (typeof p === 'string' ? lib.pkgs.get(p) : p.types)?.get(n)).find(Boolean); return c ? C(c) : null; }
  type(x, s) {
    switch (x.k) { case 'Prim': return P[x.n]; case 'ArrT': { const e = this.type(x.el, s); return A(e); } case 'Wild': return x.up ? { k: 'w', up: this.type(x.up, s) } : x.lo ? { k: 'w', lo: this.type(x.lo, s) } : { k: 'w' }; }
    const ps = x.parts; let i = 0, t = this.lookType(ps[0].n, s);
    if (!t) for (let k = 1; k < ps.length; k++) { const c = lib.pkgs?.get(ps.slice(0, k).map(q => q.n).join('.'))?.get(ps[k].n); if (c) { t = C(c); i = k; break; } }
    if (!t) { if (ps.length > 1 && /^[a-z]/.test(ps[0].n)) return this.err(x, `package ${ps.slice(0, -1).map(q => q.n).join('.')} does not exist`); return this.noType(ps[0].n, { p: ps[0].p, e: ps[0].e }, s); }
    const inner = (c, n) => c && (c.types.get(n) ?? inner(c.sup?.c, n)); for (i++; i < ps.length; i++) { const c = t.k === 'c' && inner(t.c, ps[i].n); if (!c) return this.err({ p: ps[i].p, e: ps[i].e }, `cannot find symbol: class ${ps[i].n}`); t = C(c); }
    const a = ps.at(-1).a; if (t.k !== 'c' || !a) return t; if (!a.length) return { ...t, dia: true }; const args = a.map(y => this.type(y, s)); a.forEach((y, k) => { if (isP(args[k])) { this.err(y, `unexpected type: a class is required, but ${args[k].n} was found`, `Between < and > only classes are allowed. Use ${BOX[args[k].n]}.`); args[k] = box(args[k]); } });
    const need = t.c.tp.length || (t.c.d.tp?.length ?? 0); if (!need) { this.err(x, `type ${t.c.name} does not take parameters`); return t; } if (need !== args.length) { this.err(x, `wrong number of type arguments; required ${need}`); return C(t.c); } return C(t.c, args);
  }
  noType(n, at, s) { for (const [p, m] of lib.pkgs) if (m.has(n)) return this.err(at, `cannot find symbol: class ${n}`, `Add this line at the top of the file: import ${p}.${n};`); const known = [...this.top.keys(), ...lang.L.keys(), ...[...lib.pkgs.values()].flatMap(m => [...m.keys()]), ...Object.keys(BOX)]; for (let x = s; x; x = x.up) if (x.types) known.push(...x.types.keys()); const g = near(n, known); return this.err(at, `cannot find symbol: class ${n}`, { string: 'Did you mean String? Java cares about capital letters.', Int: 'Did you mean int?', bool: 'Did you mean boolean?' }[n] ?? (g ? `Did you mean ${g}?` : 'This type is not known here. Check the spelling.')); }
}

export function library() {
  if (lib.pkgs) return lib.pkgs; lib.pkgs = new Map(); lang.L = new Map(); const ck = new Names('', true);
  for (const [pkg, text] of Object.entries(STUBS)) { const m = new Map(); lib.pkgs.set(pkg, m); let u; try { u = parse(text, true); } catch (e) { const l = text.slice(0, e.p).split('\n'); throw new Error(`stubs of ${pkg}: ${e.message}: ${l.at(-2) ?? ''}\n${l.at(-1)}<<<`); } for (const d of u.types) { const ci = ck.declare(d, null, pkg); m.set(d.n, ci); if (pkg === 'java.lang') lang.L.set(d.n, ci); } }
  ck.libScope = new Map([...lib.pkgs.values()].flatMap(m => [...m])); const all = [...ck.all]; all.forEach(c => ck.headers(c)); all.forEach(c => ck.members(c)); if (ck.errs.length) throw new Error('stubs: ' + ck.errs.slice(0, 8).map(e => `${e.msg} (${e.at})`).join('; ')); return lib.pkgs;
}
