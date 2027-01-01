// Reads Java source into a tree. Written for this site: it covers the Java that the course teaches, and explains mistakes in plain words.
export class JavaError extends Error { constructor(p, e, msg, hint) { super(msg); this.p = p; this.e = Math.max(e, p + 1); this.hint = hint; } }
const KW = new Set('abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while true false null'.split(' '));
export const PRIMS = new Set(['boolean', 'byte', 'short', 'int', 'long', 'char', 'float', 'double']);
const MODS = new Set('public private protected static final abstract native synchronized transient volatile strictfp default'.split(' '));
const OPS = ['>>>=', '<<=', '>>=', '...', '->', '::', '++', '--', '&&', '||', '==', '!=', '<=', '>=', '+=', '-=', '*=', '/=', '&=', '|=', '^=', '%=', '<<', '(', ')', '{', '}', '[', ']', ';', ',', '.', '@', '=', '>', '<', '!', '~', '?', ':', '+', '-', '*', '/', '&', '|', '^', '%'];
const ESC = { n: '\n', t: '\t', b: '\b', r: '\r', f: '\f', s: ' ', '0': '\0', '"': '"', "'": "'", '\\': '\\' };

export function lex(s) {
  const out = []; let i = 0; const n = s.length, bad = (p, e, m, h) => { throw new JavaError(p, e, m, h); };
  const escape = end => { const p = i++; const c = s[i++]; if (c === 'u') { while (s[i] === 'u') i++; const h = s.slice(i, i + 4); if (!/^[\da-fA-F]{4}$/.test(h)) bad(p, i, 'illegal unicode escape'); i += 4; return String.fromCharCode(parseInt(h, 16)); }
    if (/[0-7]/.test(c ?? '')) { let o = c; while (o.length < 3 && /[0-7]/.test(s[i]) && parseInt(o + s[i], 8) < 256) o += s[i++]; return String.fromCharCode(parseInt(o, 8)); }
    if (end && c === '\n') return ''; if (!(c in ESC)) bad(p, i, 'illegal escape character', 'After a backslash, Java allows only n, t, b, r, f, s, digits, quotes and another backslash. Write \\\\ for one backslash.'); return ESC[c]; };
  for (;;) {
    while (i < n && /\s/.test(s[i])) i++;
    if (i >= n) break; const p = i, c = s[i];
    if (c === '/' && s[i + 1] === '/') { while (i < n && s[i] !== '\n') i++; continue; }
    if (c === '/' && s[i + 1] === '*') { const q = s.indexOf('*/', i + 2); if (q < 0) bad(p, p + 2, 'unclosed comment', 'A comment that starts with /* must end with */.'); i = q + 2; continue; }
    if (/[\p{L}_$]/u.test(c)) { while (i < n && /[\p{L}\p{N}_$]/u.test(s[i])) i++; const v = s.slice(p, i); out.push({ t: KW.has(v) ? 'kw' : 'id', v, p, e: i }); continue; }
    if (/\d/.test(c) || c === '.' && /\d/.test(s[i + 1] ?? '')) {
      let m = /^(0[xX][\da-fA-F_]+|0[bB][01_]+)([lL]?)/.exec(s.slice(i, i + 80)), t, v;
      if (m) { i += m[0].length; v = BigInt(m[1].replace(/_/g, '')); t = m[2] ? 'long' : 'int'; const w = t === 'long' ? 64 : 32; if (v >= 1n << BigInt(w)) bad(p, i, 'integer number too large'); v = BigInt.asIntN(w, v); }
      else { m = /^(\d[\d_]*)?(\.\d[\d_]*|\.(?![\w.]))?([eE][+-]?\d+)?([lLfFdD]?)/.exec(s.slice(i, i + 400)); i += m[0].length; const raw = m[0].replace(/_/g, '').replace(/[lLfFdD]$/, '');
        if (m[2] || m[3] || /[fFdD]/.test(m[4])) { if (/[lL]/.test(m[4])) bad(p, i, "';' expected"); t = /[fF]/.test(m[4]) ? 'float' : 'double'; v = t === 'float' ? Math.fround(+raw) : +raw; }
        else { t = m[4] ? 'long' : 'int'; v = raw.length > 1 && raw[0] === '0' ? (/[89]/.test(raw) ? bad(p, i, 'integer number too large', 'A number that starts with 0 is read in base 8. Remove the leading zero.') : BigInt('0o' + raw.slice(1))) : BigInt(raw); if (v > (t === 'int' ? 2147483648n : 9223372036854775808n)) bad(p, i, `integer number too large`, t === 'int' ? 'An int ends at 2,147,483,647. Put an L at the end to make it a long.' : undefined); } }
      if (i < n && /[\p{L}_]/u.test(s[i])) { let q = i; while (/[\p{L}\p{N}_]/u.test(s[q] ?? '')) q++; bad(p, q, "';' expected", 'A name cannot start with a digit.'); }
      out.push({ t, v, p, e: i }); continue;
    }
    if (s.startsWith('"""', i)) {
      i += 3; const q = s.slice(i).search(/\n/); if (q < 0 || s.slice(i, i + q).trim()) bad(p, p + 3, 'illegal text block open delimiter sequence, missing line terminator', 'The text of a text block starts on the line after the three quotes.'); i += q + 1;
      let raw = '', from = i; for (;;) { if (i >= n) bad(p, p + 3, 'unclosed text block', 'End the block with three quotes: """'); if (s.startsWith('"""', i)) break; if (s[i] === '\\') i++; i++; } raw = s.slice(from, i); i += 3;
      const L = raw.split('\n'), last = L.length - 1, pad = Math.min(...L.map((x, k) => x.trim() || k === last ? /^\s*/.exec(x)[0].length : Infinity)); const body = L.map((x, k) => x.trim() ? x.slice(pad).trimEnd() : '').join('\n'), keep = [s, i, n];
      const un = (() => { let r = '', k = 0; while (k < body.length) { if (body[k] !== '\\') { r += body[k++]; continue; } const c2 = body[k + 1]; if (c2 === '\n') { k += 2; continue; } if (c2 === 'u') { r += String.fromCharCode(parseInt(body.slice(k + 2, k + 6), 16)); k += 6; continue; } if (!(c2 in ESC)) bad(p, p + 3, 'illegal escape character'); r += ESC[c2]; k += 2; } return r; })();
      out.push({ t: 'str', v: un, p, e: keep[1] }); continue;
    }
    if (c === '"') { i++; let r = ''; for (;;) { if (i >= n || s[i] === '\n') bad(p, i, 'unclosed string literal', 'Text needs a double quote at both ends, on the same line.'); if (s[i] === '"') break; r += s[i] === '\\' ? escape() : s[i++]; } i++; out.push({ t: 'str', v: r, p, e: i }); continue; }
    if (c === "'") { i++; if (s[i] === "'") bad(p, i + 1, 'empty character literal', "Single quotes hold exactly one character. Write ' ' for a space."); if (i >= n || s[i] === '\n') bad(p, i, 'illegal line end in character literal'); const ch = s[i] === '\\' ? escape() : s[i++]; if (s[i] !== "'") bad(p, i, 'unclosed character literal', 'Single quotes hold exactly one character. Use double quotes for text.'); i++; out.push({ t: 'char', v: ch, p, e: i }); continue; }
    if (/[“”„‟]/.test(c)) bad(p, p + 1, `illegal character: '${c}'`, 'This is a curly quote from a text program. Java needs the straight one: "');
    if (/[‘’‚`´]/.test(c)) bad(p, p + 1, `illegal character: '${c}'`, "Java needs the straight single quote: '");
    const op = OPS.find(o => s.startsWith(o, i)); if (!op) bad(p, p + 1, `illegal character: '${c}'`);
    // ">" always stands alone, so that List<List<String>> can be read. The expression reader joins them again.
    const v = /^>>/.test(op) ? '>' : op === '>=' && s[i - 1] === '>' ? '>=' : op; i += v.length; out.push({ t: 'op', v, p, e: i });
  }
  out.push({ t: 'eof', v: '', p: n, e: n }); return out;
}

const BIN = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>=', 'instanceof'], ['<<', '>>', '>>>'], ['+', '-'], ['*', '/', '%']], ASSIGN = new Set(['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=', '>>>=']);
export function parse(src, lib = false) {
  const T = lex(src); let i = 0;
  const at = (v, k = 0) => { const t = T[i + k]; return !!t && t.v === v && (t.t === 'op' || t.t === 'kw'); }, word = (v, k = 0) => T[i + k]?.t === 'id' && T[i + k].v === v, id = (k = 0) => T[i + k]?.t === 'id';
  const err = (t, m, h) => { throw new JavaError(t.p, t.e, m, h); };
  const prevErr = (m, h) => { const q = T[i - 1] ?? T[i]; throw new JavaError(Math.max(q.e - 1, q.p), q.e, m, h); };
  const END = h => { const q = T[T.length - 2] ?? T[0]; throw new JavaError(q.p, q.e, 'reached end of file while parsing', h ?? 'A closing } is missing somewhere above. Count the { and } of each block.'); };
  const need = (v, h) => { if (at(v)) return T[i++]; if (T[i].t === 'eof' && v !== ';' && v !== ')') END(); return prevErr(`'${v}' expected`, h ?? (v === ';' ? 'Each statement ends with a semicolon.' : v === ')' ? 'Each ( needs its own ).' : undefined)); };
  const ident = what => { if (id()) return T[i++]; const t = T[i]; if (t.t === 'eof') END(); if (t.t === 'kw') err(t, '<identifier> expected', `“${t.v}” is a word of the language, so it cannot be a name.`); return prevErr('<identifier> expected', what); };
  const N = (k, p, x) => ({ k, p, e: T[i - 1]?.e ?? p, ...x });
  const skipAnn = () => { const a = []; while (at('@') && !at('interface', 1)) { const p = T[i++].p; let n = ident().v; while (at('.')) { i++; n = ident().v; } if (at('(')) { let d = 0; do { if (at('(')) d++; if (at(')')) d--; if (T[i].t === 'eof') END(); i++; } while (d); } a.push({ n, p, e: T[i - 1].e }); } return a; };

  // ---- types. look(k) skips a type without building it and gives the place after it, or -1.
  const look = k => { if (T[k].t === 'kw' && PRIMS.has(T[k].v)) k++; else { for (;;) { if (T[k].t !== 'id') return -1; k++; if (T[k].v === '<' && T[k].t === 'op') { k = lookArgs(k); if (k < 0) return -1; } if (T[k].v === '.' && T[k + 1].t === 'id') k++; else break; } } while (T[k].v === '[' && T[k + 1]?.v === ']' && T[k].t === 'op') k += 2; return k; };
  const lookArgs = k => { k++; if (T[k].v === '>' && T[k].t === 'op') return k + 1; for (;;) { if (T[k].v === '?' && T[k].t === 'op') { k++; if (T[k].v === 'extends' || T[k].v === 'super') { k = look(k + 1); if (k < 0) return -1; } } else { k = look(k); if (k < 0) return -1; } if (T[k].t !== 'op') return -1; if (T[k].v === ',' || T[k].v === '&') { k++; continue; } return T[k].v === '>' ? k + 1 : -1; } };
  const typeArgs = () => { need('<'); const a = []; if (at('>')) { i++; return a; } do { const p = T[i].p; if (at('?')) { i++; if (at('extends')) { i++; a.push(N('Wild', p, { up: type() })); } else if (at('super')) { i++; a.push(N('Wild', p, { lo: type() })); } else a.push(N('Wild', p, {})); } else a.push(type()); } while (at(',') && ++i); need('>'); return a; };
  const dims = t => { while (at('[') && at(']', 1)) { i += 2; t = N('ArrT', t.p, { el: t }); } return t; };
  const type = (noDims) => { skipAnn(); const t = T[i], p = t.p; if (t.t === 'kw' && PRIMS.has(t.v)) { i++; const r = N('Prim', p, { n: t.v }); return noDims ? r : dims(r); } if (!id()) { if (at('void')) err(t, "illegal use of 'void'"); if (t.t === 'eof') END(); err(t, t.t === 'kw' || t.t === 'op' ? '<identifier> expected' : 'illegal start of type'); }
    const parts = []; for (;;) { const n = ident(); parts.push({ n: n.v, p: n.p, e: n.e, a: at('<') ? typeArgs() : null }); if (at('.') && id(1)) i++; else break; } const r = N('Name', p, { parts }); return noDims ? r : dims(r); };
  const typeParams = () => { if (!at('<')) return []; i++; const a = []; do { skipAnn(); const n = ident(); const b = []; if (at('extends')) { i++; do b.push(type()); while (at('&') && ++i); } a.push({ n: n.v, b }); } while (at(',') && ++i); need('>'); return a; };

  // ---- expressions
  const args = () => { need('('); const a = []; if (!at(')')) do a.push(expr()); while (at(',') && ++i); need(')'); return a; };
  const closeOf = k => { let d = 0; for (; k < T.length; k++) if (T[k].t === 'op') { if (T[k].v === '(') d++; else if (T[k].v === ')' && !--d) return k; } return -1; };
  let caseArrow = -1; // the arrow after the condition of a case belongs to the case, and not to a lambda
  const isLambda = () => id() && at('->', 1) && i + 1 !== caseArrow || at('(') && (c => c > 0 && c + 1 !== caseArrow && T[c + 1]?.v === '->' && T[c + 1].t === 'op')(closeOf(i));
  function lambda() {
    const p = T[i].p, ps = []; if (id()) { const t = T[i++]; ps.push({ n: t.v, p: t.p, e: t.e, ty: null }); } else { need('('); if (!at(')')) do { skipAnn(); while (at('final')) i++; if (id() && (at(',', 1) || at(')', 1))) { const t = T[i++]; ps.push({ n: t.v, p: t.p, e: t.e, ty: null }); } else { const isVar = word('var') && id(1), ty = type(), t = ident(); ps.push({ n: t.v, p: t.p, e: t.e, ty: isVar ? null : dims(ty) }); } } while (at(',') && ++i); need(')'); }
    need('->'); const body = at('{') ? block() : expr(); return N('Lambda', p, { ps, body });
  }
  function expr() {
    if (isLambda()) return lambda(); const l = ternary(); let t = T[i], op = t.t === 'op' ? t.v : '';
    if (op === '>' && T[i + 1].p === t.e) { let v = '>', k = i; while (T[k + 1].t === 'op' && T[k + 1].p === T[k].e && /^>=?$/.test(T[k + 1].v)) v += T[++k].v; if (ASSIGN.has(v)) { i = k; op = v; } }
    if (ASSIGN.has(op)) { if (!['Id', 'Field', 'Index'].includes(l.k)) throw new JavaError(l.p, l.e, 'unexpected type: a variable is required here', op === '=' ? 'The left side of = must be a variable. To compare, use ==.' : undefined); i++; const r = expr(); return N('Assign', l.p, { op, l, r }); }
    return l;
  }
  function ternary() { const c = binary(0); if (!at('?')) return c; i++; const a = isLambda() ? lambda() : ternaryArm(); need(':', 'The short form of a choice is: condition ? value : otherValue'); const b = isLambda() ? lambda() : ternary(); return N('Cond', c.p, { c, a, b }); }
  const ternaryArm = () => { const x = expr(); return x; };
  const binOp = () => { const t = T[i]; if (t.v === 'instanceof' && t.t === 'kw') return ['instanceof', 1]; if (t.t !== 'op') return null; if (t.v !== '>') return [t.v, 1]; let v = '>', k = 1; while (T[i + k]?.t === 'op' && T[i + k].p === T[i + k - 1].e && T[i + k].v === '>' && k < 3) { v += '>'; k++; } if (T[i + k]?.v === '>=' && T[i + k].p === T[i + k - 1].e) return null; return [v, k]; };
  function binary(l) {
    if (l === BIN.length) return unary(); let a = binary(l + 1);
    for (;;) { const o = binOp(); if (!o || !BIN[l].includes(o[0])) return a; const ot = T[i]; i += o[1]; if (o[0] === 'instanceof') { const pat = pattern(true); a = N('Inst', a.p, { x: a, pat }); } else { if (isLambda()) err(T[i], 'lambda expression not expected here'); const b = binary(l + 1); a = N('Bin', a.p, { op: o[0], a, b, op_p: ot.p }); } }
  }
  function pattern(inst) { // a type, a type with a name, or a record taken apart
    const p = T[i].p; while (at('final')) i++; const isVar = word('var') && id(1), ty = type();
    if (at('(')) { i++; const sub = []; if (!at(')')) do sub.push(pattern()); while (at(',') && ++i); need(')'); return N('RecP', p, { ty, sub }); }
    if (id() && !word('when')) { const n = T[i++]; return N('VarP', p, { ty: isVar ? null : ty, n: n.v, np: n.p, ne: n.e }); } if (inst) return N('TypeP', p, { ty }); return prevErr('<identifier> expected', 'A pattern needs a type and a name, as in: case Circle c'); }
  function unary() {
    const t = T[i], p = t.p;
    if (t.t === 'op') {
      if (t.v === '-' && (T[i + 1].t === 'int' || T[i + 1].t === 'long')) { i += 2; const q = T[i - 1]; return postfix(N('Lit', p, { ty: q.t, v: BigInt.asIntN(q.t === 'int' ? 32 : 64, -q.v) })); }
      if (['+', '-', '!', '~'].includes(t.v)) { i++; const x = unary(); return N('Un', p, { op: t.v, x }); }
      if (t.v === '++' || t.v === '--') { i++; const x = unary(); return N('Inc', p, { op: t.v, x, pre: true }); }
      if (t.v === '(') { const k = look(i + 1);
        if (k > 0) { let q = k; while (T[q].v === '&' && T[q].t === 'op') { q = look(q + 1); if (q < 0) break; } const c = q > 0 && T[q].t === 'op' && T[q].v === ')', f = c && T[q + 1], prim = T[i + 1].t === 'kw';
          if (c && (prim ? T[q + 1].v !== '.' || T[q + 1].t !== 'op' : f.t === 'id' || ['int', 'long', 'float', 'double', 'char', 'str'].includes(f.t) || f.t === 'op' && ['(', '!', '~'].includes(f.v) || f.t === 'kw' && ['this', 'new', 'super', 'switch', 'true', 'false', 'null'].includes(f.v))) { i++; const ty = type(); while (at('&')) { i++; type(); } need(')'); const x = isLambda() ? lambda() : unary(); return N('Cast', p, { ty, x }); } } }
    }
    return postfix(primary());
  }
  function postfix(x) {
    for (;;) {
      if (at('.')) { i++; if (at('new')) { const n = creator(); n.outer = x; x = { ...n, p: x.p }; continue; } if (at('this')) { i++; x = N('OuterThis', x.p, { q: x }); continue; } if (at('super')) { i++; need('.'); const n = ident(); const a = args(); x = N('Call', x.p, { o: N('Super', x.p, { q: x }), n: n.v, np: n.p, ne: n.e, a }); continue; } if (at('class')) { i++; x = N('ClassLit', x.p, { x }); continue; }
        const ta = at('<') ? typeArgs() : null, n = ident('A name must follow the dot.'); x = at('(') ? (a => N('Call', x.p, { o: x, n: n.v, np: n.p, ne: n.e, a, ta }))(args()) : N('Field', x.p, { o: x, n: n.v, np: n.p, ne: n.e }); }
      else if (at('[')) { i++; if (at(']')) err(T[i], 'illegal start of expression', 'Put the position between the brackets, as in numbers[0].'); const ix = expr(); need(']'); x = N('Index', x.p, { o: x, i: ix }); }
      else if (at('++') || at('--')) { const op = T[i++].v; x = N('Inc', x.p, { op, x, pre: false }); }
      else if (at('::')) { i++; if (at('<')) typeArgs(); const n = at('new') ? (i++, { v: 'new', p: T[i - 1].p, e: T[i - 1].e }) : ident(); x = N('MRef', x.p, { o: x, n: n.v, np: n.p, ne: n.e }); }
      else return x;
    }
  }
  const arrayInit = () => { const p = T[i].p; need('{'); const x = []; while (!at('}')) { x.push(at('{') ? arrayInit() : expr()); if (at(',')) i++; else if (!at('}')) { if (T[i].t === 'eof') END(); prevErr("',' or '}' expected", 'Separate the values with commas.'); } } need('}'); return N('ArrInit', p, { x }); };
  function creator() {
    const p = T[i].p; need('new'); skipAnn(); const ty = type(true);
    if (at('[')) { const d = []; let more = 0; while (at('[')) { i++; if (at(']')) { i++; more++; } else { if (more) err(T[i], "']' expected"); d.push(expr()); need(']'); } } if (!d.length) { if (!at('{')) prevErr('array dimension missing', 'Say how many places the array has, as in new int[5], or list its values: new int[]{1, 2}.'); return N('NewArr', p, { ty, d, more, init: arrayInit() }); } if (at('{')) err(T[i], "';' expected", 'Give the size or the values, not both: new int[3] or new int[]{1, 2, 3}.'); return N('NewArr', p, { ty, d, more, init: null }); }
    if (!at('(')) prevErr("'(' or '[' expected", 'Creating an object needs parentheses, even when they are empty: new Scanner(System.in)'); const a = args(); const head = T[i - 1].e; let body = null; if (at('{')) body = classBody({ n: '', kind: 'class' }); return { ...N('New', p, { ty, a, body }), head };
  }
  function primary() {
    const t = T[i], p = t.p;
    if (['int', 'long', 'float', 'double', 'char', 'str'].includes(t.t)) { i++; if (t.t === 'int' && t.v === 2147483648n || t.t === 'long' && t.v === 9223372036854775808n) err(t, 'integer number too large', t.t === 'int' ? 'An int ends at 2,147,483,647. Put an L at the end to make it a long.' : undefined); return N('Lit', p, { ty: t.t, v: t.v }); }
    if (t.t === 'id') { // Type[]::new and Type<...>::name
      const k = look(i); if (k > 0 && T[k].v === '::' && T[k].t === 'op' && T[k - 1].t === 'op') return N('TypeX', p, { ty: type() }); if (k > 0 && T[k - 1].v === ']' && T[k].v === '.' && at('class', k + 1 - i)) return N('TypeX', p, { ty: type() });
      i++; if (at('(')) { const a = args(); return N('Call', p, { o: null, n: t.v, np: t.p, ne: t.e, a }); } return N('Id', p, { n: t.v }); }
    if (t.t === 'kw') {
      if (t.v === 'true' || t.v === 'false') { i++; return N('Lit', p, { ty: 'boolean', v: t.v === 'true' }); } if (t.v === 'null') { i++; return N('Lit', p, { ty: 'null', v: null }); }
      if (t.v === 'this') { i++; if (at('(')) { const a = args(); return N('CtorCall', p, { sup: false, a }); } return N('This', p, {}); }
      if (t.v === 'super') { i++; if (at('(')) { const a = args(); return N('CtorCall', p, { sup: true, a }); } if (at('::')) return N('Super', p, {}); need('.'); const n = ident(); if (!at('(')) return N('Field', p, { o: N('Super', p, {}), n: n.v, np: n.p, ne: n.e }); const a = args(); return N('Call', p, { o: N('Super', p, {}), n: n.v, np: n.p, ne: n.e, a }); }
      if (t.v === 'new') return creator(); if (t.v === 'switch') return switchX(true); if (PRIMS.has(t.v)) { const k = look(i); if (T[k]?.v === '::' || T[k]?.v === '.') return N('TypeX', p, { ty: type() }); err(t, "'.class' expected", 'A type is not a value. The type is written only once, where the variable is declared.'); }
      if (t.v === 'else') err(t, "illegal start of expression"); err(t, 'illegal start of expression');
    }
    if (t.v === '(' && t.t === 'op') { i++; const x = expr(); need(')'); return N('Par', p, { x }); }
    if (t.t === 'eof') END(); return err(t, 'illegal start of expression', t.v === ')' || t.v === ';' ? 'Something is missing just before this.' : t.v === '{' ? 'Values in braces can only be used where an array is declared.' : undefined);
  }

  // ---- statements
  const mods = () => { const m = new Set(), ann = []; for (;;) { if (at('@') && !at('interface', 1)) { ann.push(...skipAnn()); continue; } const t = T[i]; if (t.t === 'kw' && MODS.has(t.v) && !(t.v === 'default' && (at(':', 1) || at('->', 1))) && !(t.v === 'synchronized' && at('(', 1))) { if (m.has(t.v)) err(t, 'repeated modifier'); m.add(t.v); i++; } else if (word('sealed') && (id(1) || T[i + 1].t === 'kw')) { m.add('sealed'); i++; } else if (word('non') && at('-', 1) && word('sealed', 2)) { m.add('non-sealed'); i += 3; } else break; } return { m, ann }; };
  const block = () => { const p = T[i].p; need('{'); const s = []; while (!at('}')) { if (T[i].t === 'eof') END(); s.push(stmt()); } i++; return N('Block', p, { s }); };
  const paren = what => { need('(', `The condition after ${what} goes in parentheses.`); const x = expr(); need(')'); return x; };
  const isDecl = () => { if (T[i].t !== 'id' && !(T[i].t === 'kw' && PRIMS.has(T[i].v))) return false; const k = look(i); return k > 0 && (T[k].t === 'id' && !(T[k].v === 'when') || T[i].t === 'kw' && !(T[k].t === 'op' && ['::', '.'].includes(T[k].v))); };
  const declarators = (p, ty, m) => { const v = []; do { const n = ident('Give the variable a name after its type.'); const t2 = dims(ty); let init = null; if (at('=')) { i++; init = at('{') ? arrayInit() : expr(); } v.push({ n: n.v, p: n.p, e: n.e, ty: t2, init }); } while (at(',') && ++i); return { m, v, isVar: ty.k === 'Name' && ty.parts.length === 1 && ty.parts[0].n === 'var' && !ty.parts[0].a }; };
  const local = m => { const p = T[i].p, ty = type(), d = declarators(p, ty, m); return N('Local', p, d); };
  const isType = () => at('class') || at('interface') || at('enum') || at('@') && at('interface', 1) || word('record') && id(1) && (at('(', 2) || at('<', 2));
  const EXPR_OK = new Set(['Assign', 'Inc', 'Call', 'New', 'CtorCall']);
  function stmt() {
    const t = T[i], p = t.p;
    if (at('{')) return block(); if (at(';')) { i++; return N('Empty', p, {}); }
    if (t.t === 'id' && at(':', 1)) { i += 2; const s = stmt(); return N('Label', p, { n: t.v, s }); }
    if (t.t === 'kw') switch (t.v) {
      case 'if': { i++; const c = paren('if'); const a = stmt(); let b = null; if (at('else')) { i++; b = stmt(); } return N('If', p, { c, a, b }); }
      case 'while': { i++; const c = paren('while'), s = stmt(); return N('While', p, { c, s }); }
      case 'do': { i++; const s = stmt(); need('while'); const c = paren('while'); need(';'); return N('Do', p, { c, s }); }
      case 'for': { i++; need('('); const q = i; { const mm = mods(); if (isDecl()) { const k = look(i); if (T[k].t === 'id' && T[k + 1].v === ':' && T[k + 1].t === 'op') { const isVar = word('var'), ty = type(), n = ident(); need(':'); const x = expr(); need(')'); const s = stmt(); return N('Each', p, { ty: isVar && ty.parts?.[0].n === 'var' ? null : ty, n: n.v, np: n.p, ne: n.e, m: mm.m, x, s }); } } i = q; }
        let init = []; if (!at(';')) { const mm = mods(); if (isDecl()) init = [local(mm.m)]; else do { const x = expr(); init.push(N('Expr', x.p, { x })); } while (at(',') && ++i); } need(';', 'A for loop has three parts, separated by semicolons: for (start; condition; step)'); const c = at(';') ? null : expr(); need(';', 'A for loop has three parts, separated by semicolons: for (start; condition; step)'); const u = []; if (!at(')')) do { const x = expr(); u.push(N('Expr', x.p, { x })); } while (at(',') && ++i); need(')'); const s = stmt(); return N('For', p, { init, c, u, s }); }
      case 'return': { i++; const x = at(';') ? null : expr(); need(';'); return N('Return', p, { x }); }
      case 'break': case 'continue': { i++; const l = id() ? T[i++].v : null; need(';'); return N(t.v === 'break' ? 'Break' : 'Continue', p, { l }); }
      case 'throw': { i++; const x = expr(); need(';'); return N('Throw', p, { x }); }
      case 'assert': { i++; const c = expr(); let m = null; if (at(':')) { i++; m = expr(); } need(';'); return N('Assert', p, { c, m }); }
      case 'switch': { const s = switchX(false); if (at('.')) return exprStmt(s); return s; }
      case 'synchronized': { i++; const x = paren('synchronized'), b = block(); return N('Sync', p, { x, b }); }
      case 'try': { i++; const res = []; if (at('(')) { i++; while (!at(')')) { const mm = mods(); if (isDecl()) { const rp = T[i].p, isVar = word('var'), ty = type(), n = ident(); need('='); const x = expr(); res.push(N('Res', rp, { ty: isVar ? null : ty, n: n.v, np: n.p, ne: n.e, x })); } else { const x = expr(); res.push(N('Res', x.p, { ty: null, n: null, x })); } if (at(';')) i++; else if (!at(')')) need(')'); } i++; }
        const b = block(), c = []; while (at('catch')) { const cp = T[i++].p; need('('); mods(); const tys = [type()]; while (at('|')) { i++; tys.push(type()); } const n = ident('Name the exception too, as in catch (IOException e).'); need(')'); c.push(N('Catch', cp, { tys, n: n.v, np: n.p, ne: n.e, b: block() })); } let f = null; if (at('finally')) { i++; f = block(); } if (!c.length && !f && !res.length) err(t, "'try' without 'catch', 'finally' or resource declarations"); return N('Try', p, { res, b, c, f }); }
      case 'else': err(t, "illegal start of type: 'else' without 'if'", 'An else belongs right after the block of its if. Look for a stray ; or } above it.'); case 'catch': err(t, "'catch' without 'try'"); case 'finally': err(t, "'finally' without 'try'"); case 'case': case 'default': err(t, `orphaned ${t.v}`);
      case 'import': err(t, 'illegal start of expression', 'Imports go at the top of the file, above the class.');
    }
    if (word('yield') && !(T[i + 1].t === 'op' && ['=', '.', '(', '++', '--', '['].includes(T[i + 1].v) && T[i + 1].v !== '(')) { i++; const x = expr(); need(';'); return N('Yield', p, { x }); }
    const save = i, mm = mods(); if (isType()) return N('LocalClass', p, { d: typeDecl(mm) });
    if (mm.m.size) { const bad = [...mm.m].find(x => x !== 'final'); if (bad) err(T[save], 'illegal start of expression', `“${bad}” cannot be used inside a method. Is a closing } missing above, so that this method started inside another one?`); }
    if (at('void') && id(1)) err(t, 'illegal start of expression', 'A method cannot be written inside another method. Close the method above first.');
    if (isDecl()) { const k = look(i); if (T[k].t === 'id' && T[k + 1].v === '(' && T[k + 1].t === 'op') err(T[k + 1], "';' expected", 'A method cannot be written inside another method. Close the method above with } first.'); const l = local(mm.m); need(';'); return N('Local', p, l); }
    return exprStmt();
  }
  function exprStmt(x) { const t = T[i]; if (x) x = postfix(x); else x = expr(); if (!EXPR_OK.has(x.k)) { const q = T[i]; if (q.t === 'id' && x.k === 'Id') need(';'); throw new JavaError(x.p, x.e, 'not a statement', x.k === 'Bin' && x.op === '==' ? 'Two = signs compare. One = stores a value.' : 'This gives a value, but nothing is done with it. Store it, print it, or call a method.'); } need(';'); return N('Expr', x.p ?? t.p, { x }); }
  function switchX(val) {
    const p = T[i].p; i++; const x = paren('switch'); need('{'); const cs = []; let arrow = null;
    while (!at('}')) { if (T[i].t === 'eof') END(); const cp = T[i].p, c = { p: cp, labels: [], dflt: false, guard: null, body: null };
      if (at('default')) { i++; c.dflt = true; } else { if (!at('case')) err(T[i], 'case, default, or \'}\' expected', 'Every line in a switch belongs to a case.'); i++; do { if (at('default')) { i++; c.dflt = true; } else { const k = look(i), pat = k > 0 && (T[k].t === 'id' && T[k].v !== 'when' || T[k].t === 'op' && T[k].v === '(' && T[i].t === 'id' && T[i].v[0] !== T[i].v[0].toLowerCase()); c.labels.push(pat ? pattern() : ternary()); } } while (at(',') && ++i); if (word('when')) { i++; for (let k = i, d = 0; T[k].t !== 'eof'; k++) if (T[k].t === 'op') { if ('([{'.includes(T[k].v)) d++; else if (')]}'.includes(T[k].v)) { if (--d < 0) break; } else if (T[k].v === '->' && !d) { caseArrow = k; break; } } c.guard = expr(); caseArrow = -1; } }
      c.e = T[i - 1].e; const isArrow = at('->'); if (!isArrow && !at(':')) prevErr("':' or '->' expected", 'After the value of a case comes -> or a colon.'); if (arrow !== null && arrow !== isArrow) err(T[i], 'different case kinds used in the switch', 'Use -> in every case, or a colon in every case.'); arrow = isArrow; i++;
      if (isArrow) { if (at('{')) c.body = block(); else if (at('throw')) c.body = stmt(); else { const e = expr(); need(';'); c.body = N('CaseX', e.p, { x: e }); } } else { c.body = []; while (!at('case') && !at('default') && !at('}')) { if (T[i].t === 'eof') END(); c.body.push(stmt()); } }
      cs.push(c); }
    need('}'); return N(val ? 'SwitchX' : 'Switch', p, { x, cs, arrow: !!arrow });
  }

  // ---- classes
  function typeDecl({ m, ann }) {
    const p = T[i].p; let kind = T[i].v; if (kind === '@') { i++; kind = 'annotation'; } i++; const n = ident('Give it a name.'), d = { k: 'Class', kind, n: n.v, p, np: n.p, ne: n.e, m, ann, tp: typeParams(), ext: null, impl: [], permits: null };
    if (kind === 'record') { d.comps = params(); }
    if (at('extends')) { i++; if (kind === 'interface') do d.impl.push(type()); while (at(',') && ++i); else { d.ext = type(); if (at(',')) err(T[i], "'{' expected", 'A class can extend only one other class. It can implement several interfaces.'); } } if (at('implements')) { i++; do d.impl.push(type()); while (at(',') && ++i); } if (word('permits')) { i++; d.permits = []; do d.permits.push(type()); while (at(',') && ++i); }
    Object.assign(d, classBody(d)); d.e = T[i - 1].e; return d;
  }
  const params = () => { need('('); const a = []; if (!at(')')) do { const mm = mods(), p = T[i].p; if (id() && (at(',', 1) || at(')', 1))) { err(T[i], '<identifier> expected', 'Each parameter needs a type and a name, as in int age.'); } let ty = type(), va = false; if (at('...')) { i++; va = true; ty = N('ArrT', p, { el: ty }); } const n = ident('Each parameter needs a type and a name, as in int age.'); a.push({ n: n.v, p: n.p, e: n.e, ty: dims(ty), va, m: mm.m }); } while (at(',') && ++i); need(')'); return a; };
  function classBody(d) {
    const b = { fields: [], methods: [], ctors: [], inits: [], types: [], consts: [], order: [] }; need('{');
    if (d.kind === 'enum') { while (id() || at('@')) { skipAnn(); const n = ident(), c = { n: n.v, p: n.p, e: n.e, a: at('(') ? args() : [], body: null }; if (at('{')) c.body = classBody({ n: '', kind: 'class' }); b.consts.push(c); if (at(',')) i++; else break; } if (at(';')) i++; else if (!at('}')) { if (T[i].t === 'eof') END(); prevErr("',', '}', or ';' expected", 'Separate the constants with commas, and put a ; after the last one when more follows.'); } }
    while (!at('}')) {
      if (T[i].t === 'eof') END(); if (at(';')) { i++; continue; } const start = T[i], p = start.p;
      if (at('{') || at('static') && at('{', 1)) { const st = at('static'); if (st) i++; const x = { k: 'Init', st, b: block(), p }; b.inits.push(x); b.order.push(x); continue; }
      const mm = mods(); if (isType()) { const t = typeDecl(mm); b.types.push(t); continue; } const tp = typeParams(), base = { p, ...mm, tp };
      if (id() && at('(', 1) || id() && at('{', 1) && d.kind === 'record') { const n = T[i++]; if (n.v !== d.n && !lib) err(n, 'invalid method declaration; return type required', d.n ? `Write what the method gives back before its name, or void for nothing. Only a constructor has no return type, and it is named like its class: ${d.n}.` : undefined); const ps = at('(') ? params() : null; const th = throwsList(); const body = lib && at(';') ? (i++, null) : block(); b.ctors.push({ k: 'Ctor', ...base, n: n.v, np: n.p, ne: n.e, ps, th, body, e: T[i - 1].e }); continue; }
      const stmtLike = T[i].t === 'kw' && ['if', 'for', 'while', 'return', 'switch', 'try', 'do', 'throw'].includes(T[i].v) || id() && (at('.', 1) && look(i) > 0 && T[look(i)].t === 'op' || at('=', 1)); if (stmtLike) err(T[i], T[i].t === 'kw' ? 'illegal start of type' : '<identifier> expected', 'Statements belong inside a method. Is there a } too many just above?');
      const isVoid = at('void'); let ty; if (isVoid) { ty = N('Prim', T[i].p, { n: 'void' }); i++; } else ty = type(); const n = ident(isVoid ? 'Give the method a name.' : 'A name must follow the type.');
      if (at('(')) { const ps = params(); while (at('[')) { i++; need(']'); } const th = throwsList(); let body = null; if (at('default') && d.kind === 'annotation') { i++; expr(); } if (at(';')) i++; else if (at('{')) body = block(); else prevErr(mm.m.has('abstract') || d.kind === 'interface' ? "';' expected" : "'{' or ';' expected", 'The body of a method goes between { and }.'); b.methods.push({ k: 'Method', ...base, ret: ty, n: n.v, np: n.p, ne: n.e, ps, th, body, e: T[i - 1].e }); continue; }
      i--; const f = declarators(p, ty, mm.m); need(';'); const x = { k: 'FieldD', ...base, v: f.v, isVar: f.isVar, e: T[i - 1].e }; b.fields.push(x); b.order.push(x);
    }
    i++; b.end = T[i - 1].p; return b;
  }
  const throwsList = () => { const a = []; if (at('throws')) { i++; do a.push(type()); while (at(',') && ++i); } return a; };
  const unit = { pkg: null, imports: [], types: [] };
  const dotted = () => { let n = ident().v; while (at('.')) { i++; if (at('*')) { i++; return n + '.*'; } n += '.' + ident().v; } return n; };
  skipAnn(); if (at('package')) { i++; unit.pkg = dotted(); need(';'); }
  while (at('import')) { const p = T[i++].p, st = at('static') && !!++i, n = dotted(); const e = T[i - 1].e; need(';'); unit.imports.push({ n, st, p, e }); }
  while (T[i].t !== 'eof') { if (at(';')) { i++; continue; } const mm = mods(); if (!isType()) { const t = T[i]; if (at('}')) err(t, 'class, interface, enum, or record expected', 'There is a } too many.'); if (at('import')) err(t, 'class, interface, enum, or record expected', 'Imports go at the top, above every class.'); err(t, 'class, interface, enum, or record expected', /^(Class|CLASS|Public)$/.test(t.v) ? 'Java cares about capital letters: class, public.' : 'In Java, code lives inside a class. Is a } in the wrong place above?'); } unit.types.push(typeDecl(mm)); }
  return unit;
}
