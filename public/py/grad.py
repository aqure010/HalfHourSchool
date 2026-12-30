"""A small library with automatic gradients for whole arrays: the machine from Category 10, for NumPy."""
import numpy as np

def _fit(g, shape):
    """Undo broadcasting: add the slope up until it has the shape of the original."""
    while g.ndim > len(shape): g = g.sum(axis=0)
    for i, n in enumerate(shape):
        if n == 1 and g.shape[i] != 1: g = g.sum(axis=i, keepdims=True)
    return g

class Tensor:
    def __init__(self, data, parents=(), back=None):
        self.data, self.grad, self.parents, self.back = np.asarray(data, dtype=np.float32), None, parents, back
    @property
    def shape(self): return self.data.shape
    def __repr__(self): return f'Tensor{self.shape}'
    def __add__(self, o):
        o = wrap(o); return Tensor(self.data + o.data, (self, o), lambda g: (_fit(g, self.shape), _fit(g, o.shape)))
    def __mul__(self, o):
        o = wrap(o); return Tensor(self.data * o.data, (self, o), lambda g: (_fit(g * o.data, self.shape), _fit(g * self.data, o.shape)))
    __radd__, __rmul__ = __add__, __mul__
    def __neg__(self): return self * -1.0
    def __sub__(self, o): return self + (-wrap(o))
    def __matmul__(self, o):
        def back(g): return _fit(g @ o.data.swapaxes(-1, -2), self.shape), _fit(self.data.swapaxes(-1, -2) @ g, o.shape)
        return Tensor(self.data @ o.data, (self, o), back)
    def __getitem__(self, i):
        def back(g):
            out = np.zeros_like(self.data); np.add.at(out, i, g); return (out,)
        return Tensor(self.data[i], (self,), back)
    def swap(self, a, b): return Tensor(self.data.swapaxes(a, b), (self,), lambda g: (g.swapaxes(a, b),))
    def reshape(self, *s): return Tensor(self.data.reshape(*s), (self,), lambda g: (g.reshape(self.shape),))
    def relu(self): return Tensor(np.maximum(0, self.data), (self,), lambda g: (g * (self.data > 0),))
    def softmax(self):
        e = np.exp(self.data - self.data.max(-1, keepdims=True)); p = e / e.sum(-1, keepdims=True)
        return Tensor(p, (self,), lambda g: (p * (g - (g * p).sum(-1, keepdims=True)),))
    def mask(self, keep): return Tensor(np.where(keep, self.data, -1e9), (self,), lambda g: (np.where(keep, g, 0),))
    def norm(self):
        """Layer normalization over the last direction."""
        m, s = self.data.mean(-1, keepdims=True), np.sqrt(self.data.var(-1, keepdims=True) + 1e-5); y = (self.data - m) / s
        return Tensor(y, (self,), lambda g: ((g - g.mean(-1, keepdims=True) - y * (g * y).mean(-1, keepdims=True)) / s,))
    def mean(self): return Tensor(self.data.mean(), (self,), lambda g: (np.full_like(self.data, g / self.data.size),))
    def cross_entropy(self, target):
        z, t = self.data.reshape(-1, self.shape[-1]), np.asarray(target).reshape(-1); n = np.arange(len(t))
        e = np.exp(z - z.max(-1, keepdims=True)); p = e / e.sum(-1, keepdims=True)
        def back(g):
            d = p.copy(); d[n, t] -= 1; return ((g * d / len(t)).reshape(self.shape),)
        return Tensor(-np.log(p[n, t] + 1e-12).mean(), (self,), back)
    def backward(self):
        order, seen, stack = [], set(), [(self, False)]
        while stack:
            t, done = stack.pop()
            if done: order.append(t); continue
            if id(t) in seen: continue
            seen.add(id(t)); stack.append((t, True)); stack.extend((p, False) for p in t.parents)
        for t in order: t.grad = None
        self.grad = np.ones_like(self.data)
        for t in reversed(order):
            if t.back is None: continue
            for p, g in zip(t.parents, t.back(t.grad)): p.grad = g if p.grad is None else p.grad + g

def wrap(x): return x if isinstance(x, Tensor) else Tensor(x)

class Adam:
    def __init__(self, params, rate=3e-3): self.p, self.rate, self.t = list(params), rate, 0; self.m = [np.zeros_like(p.data) for p in self.p]; self.v = [np.zeros_like(p.data) for p in self.p]
    def step(self):
        self.t += 1
        for i, p in enumerate(self.p):
            if p.grad is None: continue
            self.m[i] = .9 * self.m[i] + .1 * p.grad; self.v[i] = .99 * self.v[i] + .01 * p.grad ** 2
            p.data = p.data - self.rate * (self.m[i] / (1 - .9 ** self.t)) / (np.sqrt(self.v[i] / (1 - .99 ** self.t)) + 1e-8)
