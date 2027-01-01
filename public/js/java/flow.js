// Follows every way through a method: is each variable set before it is used, and can each line be reached?
// A state is the set of variables that surely have a value. null means: the program never gets here.
export class Flow {
  constructor(ck) { this.ck = ck; this.t = []; this.lab = null; }
  both(a, b) { return a === null ? b : b === null ? a : new Set([...a].filter(x => b.has(x))); }
  use(n, A) { const v = n.$v; if (v && !v.init && !v.param && A && !A.has(v)) this.ck.err(n, `variable ${v.n} might not have been initialized`, `There is a way to reach this line without ${v.n} getting a value. Give it one where you declare it, or in every branch.`); }
  cond(x, A) { // the state when x is true, and the state when it is false
    if (x.k === 'Par') return this.cond(x.x, A); if (x.k === 'Lit' && x.ty === 'boolean') return x.v ? [A, null] : [null, A]; if (x.k === 'Un' && x.op === '!') { const [a, b] = this.cond(x.x, A); return [b, a]; }
    if (x.k === 'Bin' && x.op === '&&') { const [t, f] = this.cond(x.a, A), [u, g] = this.cond(x.b, t ?? A); return [t && u, this.both(f, t && g)]; } if (x.k === 'Bin' && x.op === '||') { const [t, f] = this.cond(x.a, A), [u, g] = this.cond(x.b, f ?? A); return [this.both(t, f && u), f && g]; } const r = this.expr(x, A); return [r, r]; }
  many(l, A) { return l.reduce((s, y) => this.expr(y, s), A); }
  expr(x, A) {
    if (!x || A === null) return A; switch (x.k) {
      case 'Id': this.use(x, A); return A; case 'Par': case 'Cast': case 'Un': case 'Inst': case 'Inc': return this.expr(x.x, A);
      case 'Bin': if (x.op === '&&' || x.op === '||') { const [a, b] = this.cond(x, A); return this.both(a, b); } return this.expr(x.b, this.expr(x.a, A));
      case 'Assign': { if (x.l.k !== 'Id') return this.expr(x.r, this.expr(x.l, A)); if (x.op !== '=') this.use(x.l, A); const r = this.expr(x.r, A), v = x.l.$v; if (!v || v.init || v.param) return r; if (v.final && (r.has(v) || this.again)) this.ck.err(x.l, `variable ${v.n} might already have been assigned`, 'A final variable keeps its first value.'); return new Set([...r, v]); }
      case 'Cond': { const [t, f] = this.cond(x.c, A); return this.both(this.expr(x.a, t), this.expr(x.b, f)); } case 'Field': return this.expr(x.o, A); case 'Index': return this.expr(x.i, this.expr(x.o, A)); case 'Call': return this.many(x.a, this.expr(x.o, A)); case 'CtorCall': return this.many(x.a, A); case 'New': return this.many(x.a, this.expr(x.outer, A)); case 'NewArr': return x.init ? this.expr(x.init, A) : this.many(x.d, A); case 'ArrInit': return this.many(x.x, A);
      case 'Lambda': { const k = [this.t, this.lab]; this.t = []; if (x.body.k === 'Block') this.stmt(x.body, A); else this.expr(x.body, A); [this.t, this.lab] = k; return A; } case 'MRef': return x.o.k === 'TypeX' ? A : this.expr(x.o, A); case 'SwitchX': return this.choose(x, A, true); default: return A; } }
  list(l, A) { for (const s of l) { if (A === null) { this.ck.err(s, 'unreachable statement', 'The program can never get to this line. Look at the return, break, throw or endless loop above it.'); return null; } A = this.stmt(s, A); } return A; }
  loop(lab, f) { const t = { loop: true, label: lab, brk: null, cont: null }; this.t.push(t); const r = f(t); this.t.pop(); return [r, t]; }
  jump(A, l, cont) { const t = [...this.t].reverse().find(x => l ? x.label === l : cont ? x.loop : !x.val && !x.only); if (t) t[cont ? 'cont' : 'brk'] = this.both(t[cont ? 'cont' : 'brk'], A); return null; }
  always(c) { if (!c) return true; if (c.k === 'Par') return this.always(c.x); return c.k === 'Lit' ? c.v === true : c.k === 'Id' ? c.$v?.c === true : false; }
  stmt(s, A) {
    const lab = this.lab; this.lab = null; switch (s.k) {
      case 'Block': return this.list(s.s, A); case 'Expr': case 'CaseX': return this.expr(s.x, A); case 'Local': for (const v of s.v) A = this.expr(v.init, A); return A; case 'If': { const [t, f] = this.cond(s.c, A), a = this.stmt(s.a, t ?? A), b = s.b ? this.stmt(s.b, f ?? A) : f ?? A; return this.both(a, b); }
      case 'While': { const [t, f] = this.cond(s.c, A); if (t === null) this.ck.err(s.s, 'unreachable statement', 'The condition is always false.'); const [, w] = this.loop(lab, () => this.stmt(s.s, t ?? A)); return this.always(s.c) ? w.brk : this.both(f, w.brk); }
      case 'Do': { const [r, w] = this.loop(lab, () => this.stmt(s.s, A)), at = this.both(r, w.cont), [, f] = this.cond(s.c, at ?? A); return this.always(s.c) || at === null ? w.brk : this.both(f, w.brk); }
      case 'For': { for (const i of s.init) A = this.stmt(i, A); const [t, f] = s.c ? this.cond(s.c, A) : [A, null], [, w] = this.loop(lab, w => { const r = this.both(this.stmt(s.s, t ?? A), w.cont); s.u.forEach(u => this.expr(u.x, r ?? t ?? A)); return r; }); return this.always(s.c) ? w.brk : this.both(f, w.brk); }
      case 'Each': { const B = this.expr(s.x, A); this.loop(lab, () => this.stmt(s.s, B)); return B; }
      case 'Label': { this.lab = s.n; if (['For', 'While', 'Do', 'Each'].includes(s.s.k)) return this.stmt(s.s, A); this.lab = null; const t = { label: s.n, brk: null, only: true }; this.t.push(t); const r = this.stmt(s.s, A); this.t.pop(); return this.both(r, t.brk); }
      case 'Return': case 'Throw': this.expr(s.x, A); return null; case 'Yield': { const r = this.expr(s.x, A), t = [...this.t].reverse().find(x => x.val); if (t) t.brk = this.both(t.brk, r); return null; } case 'Break': return this.jump(A, s.l); case 'Continue': return this.jump(A, s.l, true); case 'Sync': return this.stmt(s.b, this.expr(s.x, A)); case 'Switch': return this.choose(s, A, false);
      case 'Try': { let B = A; for (const r of s.res) B = this.expr(r.x, B); let end = this.stmt(s.b, B); for (const c of s.c) end = this.both(end, this.stmt(c.b, A)); if (s.f) { const f = this.stmt(s.f, A); return f === null || end === null ? null : new Set([...end, ...f]); } return end; } default: return A; } }
  choose(s, A, val) {
    const B = this.expr(s.x, A), t = { val, brk: null, label: null }; this.t.push(t); let prev = null, first = true;
    for (const c of s.cs) { if (c.guard) this.expr(c.guard, B); if (!s.arrow) { prev = this.list(c.body, first ? B : this.both(B, prev)); first = false; continue; } const r = c.body.k === 'CaseX' ? this.expr(c.body.x, B) : this.stmt(c.body, B); if (val && c.body.k === 'Block' && r !== null) this.ck.err({ p: c.body.e - 1, e: c.body.e }, 'switch rule completes without providing a value', 'End the block with yield and the value.'); t.brk = this.both(t.brk, r); }
    this.t.pop(); const r = s.arrow ? t.brk : this.both(t.brk, prev); return s.$full || val ? r : this.both(r, B); }
}
