// The practice computer of the IT course.
import test from 'node:test'; import assert from 'node:assert/strict'; import { Machine, readTerm, reached } from '../public/js/term.js';
const on = (set, ...c) => { const m = new Machine(set); let out = ''; for (const x of c) out = m.run(x); return { m, out }; };
test('Windows: files, patterns and redirection', () => {
  const { m, out } = on(['file: C:\\Users\\mona\\a.log = x\\nERROR y', 'file: C:\\Users\\mona\\B.LOG = z'], 'dir *.log > list.txt', 'findstr /i error a.log');
  assert.equal(out, 'ERROR y'); assert.match(m.at('list.txt').c, /2 File\(s\)/); m.run('del *.log'); assert.ok(m.ok('gone C:\\Users\\mona\\a.log') && m.ok('gone C:\\Users\\mona\\b.log') && m.ok('file C:\\Users\\mona\\list.txt'));
  assert.match(on([], 'del C:\\Windows\\System32\\drivers\\etc\\hosts').out, /^$/); assert.match(on(['user: tom'], 'del C:\\Windows\\System32\\drivers\\etc\\hosts').out, /denied/); assert.match(on(['user: tom'], 'net stop Spooler').out, /Access is denied/);
});
test('the network fails in the way a real one does', () => {
  assert.match(on([], 'ping www.example.com').out, /Lost = 0/); assert.match(on(['net: lease = none'], 'ipconfig').out, /169\.254/); assert.match(on(['net: internet = down'], 'ping 8.8.8.8').out, /timed out/); assert.match(on(['net: internet = down'], 'ping printer').out, /Lost = 0/);
  assert.match(on(['net: dns = 10.0.0.1, mode = dhcp'], 'ping www.example.com').out, /could not find host/); assert.match(on(['net: dns = 10.0.0.1, mode = dhcp'], 'ping 8.8.8.8').out, /Lost = 0/); assert.match(on(['net: ip = 192.168.1.9, mask = 255.255.255.0, gw = '], 'ping 192.168.1.1').out, /Lost = 0/); assert.match(on(['net: ip = 192.168.1.9, mask = 255.255.255.0, gw = '], 'ping 8.8.8.8').out, /failed/); assert.match(on(['node: printer = 192.168.1.50, down'], 'ping printer').out, /unreachable/);
});
test('Linux: rights, pipes and services', () => {
  assert.match(on(['os: linux'], 'cat /etc/shadow').out, /Permission denied/); assert.match(on(['os: linux'], 'sudo cat /etc/shadow').out, /^root/); assert.match(on(['os: linux', 'user: tom'], 'sudo ls').out, /not in the sudoers/); assert.equal(on(['os: linux'], 'printf', 'echo b > x', 'echo a >> x', 'cat x | sort | head -n 1').out, 'a');
  const { m } = on(['os: linux'], 'touch k', 'chmod 640 k', 'sudo chown root:www-data k'); assert.ok(m.ok('mode /home/mona/k 640') && m.ok('owner /home/mona/k root:www-data')); assert.match(m.run('chmod 777 k'), /not permitted/); assert.match(on(['os: linux'], 'systemctl stop nginx').out, /Access denied/); assert.match(on(['os: linux'], 'sudo systemctl stop nginx', 'curl http://localhost').out, /refused/);
  assert.equal(on(['os: linux'], 'echo "$USER" \'$USER\' && false || echo no').out, 'mona $USER\nno');
});
test('goals and the exercise format', () => { const t = readTerm(['net: lease = none', 'do: ipconfig /renew', 'goal: ping router :: It answers', 'goal: answer a|b :: Said']); const m = new Machine(t.set); assert.deepEqual(reached(m, t.goals), [false, false]); t.sol.forEach(x => m.run(x)); m.run('answer B'); assert.deepEqual(reached(m, t.goals), [true, true]); assert.throws(() => readTerm(['nonsense: 1'])); });
test('no input makes the practice computer stop', () => {
  Machine.strict = true; let s = 11; const r = n => (s = (s * 1103515245 + 12345) % 2147483648) % n, bits = ['a.txt', '..', '/', '\\', '*', '*.txt', '-l', '/s', '-rf', '"x y"', "'", '|', '>', '>>', '&&', ';', '-n', '5', '-u', 'nginx', 'Spooler', '192.168.1.1', 'www.example.com', '8.8.8.8', 'mona', '/add', '/delete', 'start=', 'auto', '-', '--', '$HOME', '~', 'C:', 'set', 'interface', 'ip', 'address', 'static', 'dhcp', 'show', '[', '(', '/im', 'user', 'localgroup', 'config', '-k', '-c', '-G', '@1.1.1.1', '644', '+x', 'add', 'Ethernet', '/etc', 'NUL', '<', '2>', '/active:no'];
  for (const os of ['windows', 'linux']) { let m = new Machine([`os: ${os}`]); const names = m.commands(); for (let i = 0; i < 12000; i++) { if (i % 40 === 0) m = new Machine([`os: ${os}`]); const line = [names[r(names.length)], ...Array.from({ length: r(5) }, () => bits[r(bits.length)])].join(' '); try { assert.equal(typeof m.run(line), 'string'); m.complete(line); void m.prompt; } catch (e) { assert.fail(`${os}: ${line}\n${e.stack}`); } } }
});
