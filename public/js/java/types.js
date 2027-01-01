// The types of Java: what fits where, and how the type of a generic method is worked out.
export const P = Object.fromEntries(['void', 'boolean', 'byte', 'short', 'char', 'int', 'long', 'float', 'double'].map(n => [n, { k: 'p', n }]));
export const U = { k: 'u' }, NULL = { k: 'null' };
export const C = (c, a = []) => ({ k: 'c', c, a }), A = e => ({ k: 'a', e });
export const isP = t => t.k === 'p', num = t => t.k === 'p' && t !== P.boolean && t !== P.void, integral = t => num(t) && t !== P.float && t !== P.double;
const WIDE = { byte: ['short', 'int', 'long', 'float', 'double'], short: ['int', 'long', 'float', 'double'], char: ['int', 'long', 'float', 'double'], int: ['long', 'float', 'double'], long: ['float', 'double'], float: ['double'], double: [], boolean: [], void: [] };
export const widens = (a, b) => a === b || WIDE[a.n].includes(b.n);
export const BOX = { int: 'Integer', long: 'Long', double: 'Double', float: 'Float', char: 'Character', boolean: 'Boolean', byte: 'Byte', short: 'Short' }, UNBOX = Object.fromEntries(Object.entries(BOX).map(([a, b]) => [b, P[a]]));
export const lang = { L: null }; // the library classes, set by the checker
export const K = n => C(lang.L.get(n));
export const box = t => isP(t) ? t === P.void ? U : K(BOX[t.n]) : t, unbox = t => isP(t) ? t : t.k === 'c' && t.c.lib && UNBOX[t.c.name] || (t.k === 'v' && t.b ? unbox(t.b) : null);
export const OBJ = () => K('Object'), isObj = t => t.k === 'c' && t.c === lang.L.get('Object'), isStr = t => t.k === 'c' && t.c === lang.L.get('String');

export function show(t) {
  switch (t.k) { case 'p': case 'v': return t.n; case 'u': return 'Object'; case 'null': return '<null>'; case 'a': return show(t.e) + '[]';
    case 'w': return t.up ? `? extends ${show(t.up)}` : t.lo ? `? super ${show(t.lo)}` : '?';
    default: return t.c.name ? t.c.show + (t.a.length ? `<${t.a.map(show).join(',')}>` : '') : `<anonymous ${show(t.c.ifs[0] ?? t.c.sup)}>`; }
}
export const erase = t => t.k === 'v' ? erase(t.b ?? OBJ()) : t.k === 'a' ? A(erase(t.e)) : t.k === 'c' && t.a.length ? C(t.c) : t, desc = t => show(erase(t));
export const subst = (t, m) => { if (!m || !m.size) return t; switch (t.k) { case 'v': return m.has(t) ? m.get(t) : t; case 'a': { const e = subst(t.e, m); return e === t.e ? t : A(e); } case 'w': return t.up ? { k: 'w', up: subst(t.up, m) } : t.lo ? { k: 'w', lo: subst(t.lo, m) } : t; case 'c': return t.a.length ? { ...t, a: t.a.map(x => subst(x, m)) } : t; default: return t; } };
export const mapOf = t => { const m = new Map(); if (t.k === 'c') t.c.tp.forEach((v, i) => m.set(v, t.a[i] ?? U)); return m; };
export const supers = t => t.k !== 'c' ? t.k === 'v' ? [t.b ?? OBJ(), ...(t.more ?? [])] : t.k === 'a' ? [OBJ()] : [] : (m => [...(t.c.sup ? [t.c.sup] : []), ...t.c.ifs].map(s => subst(s, m)))(mapOf(t));
export function asSuper(t, c) { if (t.k === 'c' && t.c === c) return t; if (c === lang.L.get('Object')) return OBJ(); for (const s of supers(t)) { const r = asSuper(s, c); if (r) return r; } return null; }
export const same = (a, b) => a === b || a.k === 'u' || b.k === 'u' || a.k === b.k && (a.k === 'c' ? a.c === b.c && (a.a.length !== b.a.length || a.a.every((x, i) => same(x, b.a[i]))) : a.k === 'a' ? same(a.e, b.e) : a.k === 'w' ? (a.up && b.up ? same(a.up, b.up) : a.lo && b.lo ? same(a.lo, b.lo) : !a.up === !b.up && !a.lo === !b.lo) : a.k === 'v' ? a === b : a.k === 'null');
const holds = (a, b) => { // may a stand where b is asked for, between < and >?
  if (b.k === 'w') { const up = a.k === 'w' ? a.up ?? OBJ() : a; return b.up ? sub(up, b.up) : b.lo ? (a.k === 'w' ? !!a.lo && sub(b.lo, a.lo) : sub(b.lo, a)) : true; } return a.k === 'w' ? b.k === 'u' : same(a, b); };
export function sub(a, b) {
  if (a === b || a.k === 'u' || b.k === 'u') return true; if (isP(a) || isP(b)) return a === b; if (a.k === 'null') return true; if (b.k === 'w') return b.lo ? sub(a, b.lo) : b.up ? sub(a, b.up) : true; if (a.k === 'w') return sub(a.up ?? OBJ(), b); if (isObj(b)) return true;
  if (b.k === 'v') return a.k === 'v' && supers(a).some(s => sub(s, b)); if (b.k === 'a') return a.k === 'a' && (isP(a.e) || isP(b.e) ? a.e === b.e || a.e.k === 'u' || b.e.k === 'u' : sub(a.e, b.e));
  const s = asSuper(a, b.c); if (!s) return false; if (!s.a.length || !b.a.length) return true; return b.a.every((x, i) => holds(s.a[i], x));
}
export const has = (t, f) => f(t) || (t.k === 'c' ? t.a.some(x => has(x, f)) : t.k === 'a' ? has(t.e, f) : t.k === 'w' ? !!(t.up && has(t.up, f) || t.lo && has(t.lo, f)) : false), vague = t => has(t, x => x.k === 'u');
export const top = t => t.k === 'w' ? top(t.up ?? OBJ()) : t.capL ? OBJ() : t.cap ? { ...t, cap: undefined } : t;
// List<? extends Shape> as a receiver: reading gives a Shape, and nothing but null may be put in.
const flag = (t, f) => t.k === 'c' ? { ...t, ...f } : t;
export const capture = t => t.k === 'c' && !t.a.length && t.c.tp.length ? C(t.c, t.c.tp.map(() => OBJ())) : t.k === 'c' && t.a.some(x => x.k === 'w') ? { ...t, a: t.a.map((x, i) => x.k !== 'w' ? x : x.lo ? flag(x.lo, { capL: true }) : flag(top(x.up ?? t.c.tp[i]?.b ?? OBJ()), { cap: show(x) })) } : t;
export function lub(ts) {
  ts = ts.filter(t => t.k !== 'null'); if (!ts.length) return NULL; if (ts.some(t => t.k === 'u')) return ts.find(t => t.k !== 'u') ?? U; for (const t of ts) if (ts.every(x => sub(x, t))) return t;
  const ups = []; const walk = t => { if (!ups.some(x => same(x, t) && x.c === t.c)) { ups.push(t); supers(t).forEach(walk); } }; walk(ts[0]); const ok = ups.filter(t => !isObj(t) && ts.every(x => sub(x, t))), rank = t => (t.c?.lib ? 2 : 0) + (['Record', 'Enum', 'Comparable', 'Serializable', 'Constable'].includes(t.c?.name) ? 2 : 0) + (t.c?.kind === 'interface' ? 1 : 0); return ok.sort((a, b) => rank(a) - rank(b))[0] ?? OBJ();
}
// The single abstract method of a functional interface, with its types filled in.
export function sam(t) { if (t.k !== 'c' || t.c.kind !== 'interface') return null; const found = new Map(), done = new Set(), walk = s => { for (const ms of s.c.methods.values()) for (const m of ms) if (!m.st && !done.has(m.slot)) { if (m.abs) { if (!found.has(m.slot) && !OBJM.has(m.slot)) found.set(m.slot, { m, map: mapOf(s) }); } else { done.add(m.slot); found.delete(m.slot); } } supers(s).filter(x => x.c?.kind === 'interface').forEach(walk); };
  const plain = { ...t, a: t.a.map((x, i) => x.k === 'w' ? x.lo ?? x.up ?? t.c.tp[i]?.b ?? OBJ() : x) }; walk(plain); if (found.size !== 1) return null; const { m, map } = [...found.values()][0]; return { m, ps: m.ps.map(p => subst(p, map)), ret: subst(m.ret, map), t: plain }; }
export const OBJM = new Set(['equals$1', 'hashCode$0', 'toString$0', 'getClass$0']);

// ---- inference: collect what is known about each type variable, then settle it
export class Infer {
  constructor(tp) { this.b = new Map(tp.map(v => [v, { eq: [], lo: [], up: [] }])); this.fixed = new Map(); }
  free(t) { return has(t, x => this.b.has(x)); }
  fits(a, f) { // a value of type a is given where f is asked for
    if (!this.free(f) || a.k === 'u') return; if (isP(a)) a = box(a); if (f.k === 'v') { if (a.k !== 'null') this.b.get(f)?.lo.push(top(a)); return; } if (f.k === 'w') return this.fits(a, f.up ?? f.lo ?? U); if (f.k === 'a') { if (a.k === 'a' && !isP(a.e)) this.fits(a.e, f.e); return; }
    if (f.k === 'c') { const s = a.k === 'null' ? null : asSuper(a, f.c); if (s?.a.length) f.a.forEach((x, i) => this.arg(s.a[i], x)); } }
  arg(s, f) { if (!this.free(f)) return; if (f.k === 'w') { if (f.up) { if (s.k !== 'w' || s.up) this.fits(s.k === 'w' ? s.up : s, f.up); } else if (f.lo) { if (s.k !== 'w') this.over(s, f.lo); else if (s.lo) this.over(s.lo, f.lo); } return; } this.is(s, f); }
  is(s, f) { if (!this.free(f) || s.k === 'u') return; if (f.k === 'v') { this.b.get(f)?.eq.push(s); return; } if (f.k === 'a' && s.k === 'a') this.is(s.e, f.e); if (f.k === 'c' && s.k === 'c' && s.c === f.c) f.a.forEach((x, i) => s.a[i] && (x.k === 'w' && s.a[i].k === 'w' ? (x.up && s.a[i].up ? this.is(s.a[i].up, x.up) : x.lo && s.a[i].lo && this.is(s.a[i].lo, x.lo)) : this.arg(s.a[i], x))); }
  over(s, f) { // f must accept everything that is an s
    if (!this.free(f) || s.k === 'u' || s.k === 'null') return; if (f.k === 'v') { this.b.get(f)?.up.push(isP(s) ? box(s) : s); return; } if (f.k === 'c' && s.k === 'c') { const g = asSuper(f, s.c); if (g?.a.length && s.a.length) g.a.forEach((x, i) => { const y = s.a[i]; if (y.k === 'w') { if (y.up) this.over(y.up, x); else if (y.lo) this.fits(y.lo, x); } else if (x.k !== 'w') this.is(y, x); }); } if (f.k === 'a' && s.k === 'a') this.over(s.e, f.e); }
  get(v, last) { if (this.fixed.has(v)) return this.fixed.get(v); const b = this.b.get(v), good = l => l.find(t => !vague(t)) ?? l[0]; const r = good(b.eq) ?? (b.lo.length ? lub(b.lo) : undefined) ?? (b.up.length ? good(b.up) : undefined); if (r && !vague(r)) return r; return r ?? (last ? (v.b && !has(v.b, x => this.b.has(x)) ? v.b : U) : undefined); }
  map(last) { const m = new Map(); for (const v of this.b.keys()) { const t = this.get(v, last); m.set(v, t ?? U); } return m; }
  known(t) { return !has(t, x => this.b.has(x) && !this.get(x)); }
}
