"""The small language model built in Category 11, collected in one file."""
import numpy as np
from grad import Tensor, Adam

def make(vocab, context=24, d=48, heads=3, layers=2, seed=0):
    rng = np.random.default_rng(seed); W = lambda *s: Tensor(rng.normal(0, 0.08, s))
    blocks = [{'q': W(d, d), 'k': W(d, d), 'v': W(d, d), 'o': W(d, d), 'up': W(d, 4 * d), 'bias': Tensor(np.zeros(4 * d)), 'down': W(4 * d, d)} for _ in range(layers)]
    return {'token': W(vocab, d), 'place': W(context, d), 'blocks': blocks, 'out': W(d, vocab), 'context': context, 'heads': heads}

def params(m): return [m['token'], m['place'], m['out']] + [t for b in m['blocks'] for t in b.values()]

def attention(b, x, heads):
    B, T, d = x.shape
    split = lambda t: t.reshape(B, T, heads, d // heads).swap(1, 2)
    q, k, v = split(x @ b['q']), split(x @ b['k']), split(x @ b['v'])
    scores = (q @ k.swap(-1, -2)) * (d // heads) ** -0.5
    w = scores.mask(np.tril(np.ones((T, T), bool))).softmax()
    return (w @ v).swap(1, 2).reshape(B, T, d) @ b['o']

def forward(m, idx):
    idx = np.asarray(idx); x = m['token'][idx] + m['place'][np.arange(idx.shape[1])]
    for b in m['blocks']:
        x = x + attention(b, x.norm(), m['heads'])
        x = x + (x.norm() @ b['up'] + b['bias']).relu() @ b['down']
    return x.norm() @ m['out']

def train(m, data, steps=300, batch=16, rate=3e-3, seed=0, show=0):
    rng, opt, T, log = np.random.default_rng(seed), Adam(params(m), rate), m['context'], []
    for s in range(steps):
        i = rng.integers(0, len(data) - T - 1, batch); x = np.stack([data[j:j + T] for j in i]); y = np.stack([data[j + 1:j + T + 1] for j in i])
        loss = forward(m, x).cross_entropy(y); loss.backward(); opt.step(); log.append(float(loss.data))
        if show and (s % show == 0 or s == steps - 1): print(f'step {s:>4}  loss {np.mean(log[-20:]):.3f}')
    return log

def generate(m, idx, n, temperature=1.0, seed=0):
    rng, idx = np.random.default_rng(seed), list(idx)
    for _ in range(n):
        z = forward(m, [idx[-m['context']:]]).data[0, -1].astype(float) / max(temperature, 1e-6); p = np.exp(z - z.max()); p /= p.sum()
        idx.append(int(rng.choice(len(p), p=p)) if temperature > 0 else int(z.argmax()))
    return idx

def story(n=600, seed=0):
    """Practice text: simple sentences made by a small set of rules."""
    rng = np.random.default_rng(seed); pick = lambda *w: w[rng.integers(0, len(w))]; out = []
    for _ in range(n):
        a = pick('fox', 'cat', 'bird', 'girl', 'boy'); b = pick('ball', 'tree', 'fish', 'boat', 'cake')
        out.append(pick(f'the {a} sees a {pick("red", "blue", "big")} {b}.', f'the {a} likes the {b}.', f'a {a} runs to the {b}.'))
    return ' '.join(out)
