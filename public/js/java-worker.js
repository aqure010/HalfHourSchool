// Java in a background thread: our own checker and runner, so nothing is downloaded from elsewhere and an endless loop can be stopped.
import { run, check, compile } from './java/run.js';
compile('class A { }'); postMessage({ ready: true });
onmessage = ({ data: { id, kind, src, inputs = [], tests, setup } }) => {
  let sent = 0; const io = { at: performance.now() }, flush = function () { const now = performance.now(); if (now - io.at > 250 && this.out.length > sent) { sent = this.out.length; io.at = now; postMessage({ id, part: this.out.slice(0, 20000) }); } };
  postMessage({ id, started: true }); let r; try { r = kind === 'lint' ? compile(src) : kind === 'check' ? check(src, tests, setup) : run(setup ? src + '\n' + setup : src, { inputs, flush }); } catch (e) { r = { out: '', errors: [], warnings: [], err: { kind: 'This page could not read the program', text: String(e?.message ?? e), broken: true } }; }
  const { js, ...rest } = r; postMessage({ id, done: rest });
};
