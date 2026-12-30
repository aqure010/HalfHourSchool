"""A practice AI service. It gives prepared replies, so programs can be tested for free and always behave the same."""
import math, re

class RateLimitError(Exception): """Too many requests in a short time."""
class ServerError(Exception): """The service has a problem on its side."""
class BadRequestError(Exception): """The request itself is wrong. Sending it again will not help."""

def count_tokens(text):
    """A rough count, about four characters for one token."""
    return max(1, math.ceil(len(str(text)) / 4))

class Model:
    """Model(["first reply", "second reply"]). A reply can be text, a tool call, an error, or a function of the messages."""
    def __init__(self, replies):
        self.replies, self.calls, self.n = replies, [], 0
    def ask(self, messages, system='', tools=None, max_tokens=1000, temperature=1.0):
        if isinstance(messages, str) or not isinstance(messages, (list, tuple)) or not messages:
            raise BadRequestError('messages must be a list with at least one message')
        for m in messages:
            if not isinstance(m, dict) or 'role' not in m or 'content' not in m: raise BadRequestError('each message needs "role" and "content"')
            if m['role'] not in ('user', 'assistant', 'tool'): raise BadRequestError(f'unknown role: {m["role"]}')
        if messages[0]['role'] != 'user': raise BadRequestError('the first message must come from the user')
        if messages[-1]['role'] == 'assistant' and messages[-1].get('tool'): raise BadRequestError('a tool call must be followed by its result')
        self.calls.append({'messages': [dict(m) for m in messages], 'system': system, 'tools': tools, 'max_tokens': max_tokens, 'temperature': temperature})
        if callable(self.replies): r = self.replies(messages)
        else:
            if self.n >= len(self.replies): raise RuntimeError('The practice model has no more prepared replies. Did the program ask too often?')
            r = self.replies[self.n]; self.n += 1
            if callable(r): r = r(messages)
        if isinstance(r, BaseException): raise r
        out = {'text': '', 'tool': None, 'stop': 'end'}
        if isinstance(r, str): out['text'] = r
        else:
            out['text'] = r.get('text', '')
            if 'tool' in r:
                if not any(t['name'] == r['tool'] for t in tools or []): raise BadRequestError(f'the request did not offer a tool named {r["tool"]}')
                out['tool'] = {'id': f'call_{len(self.calls)}', 'name': r['tool'], 'input': r.get('input', {})}; out['stop'] = 'tool'
        if count_tokens(out['text']) > max_tokens: out['text'] = out['text'][:max_tokens * 4]; out['stop'] = 'length'
        out['tokens_in'] = sum(count_tokens(m['content']) for m in messages) + (count_tokens(system) if system else 0); out['tokens_out'] = count_tokens(out['text'])
        return out

THEMES = {
    'money': 'money pay paid payment refund refunds price prices cost costs invoice invoices bill billing charge charged dollars tax salary budget bank cheap expensive fee fees',
    'travel': 'travel trip flight flights train hotel ticket tickets airport passport journey bus luggage vacation holiday',
    'food': 'food eat meal lunch dinner recipe cook cooking bread soup rice fruit restaurant hungry kitchen apple',
    'health': 'health doctor sick ill medicine pain fever hospital sleep exercise dentist cough headache',
    'tech': 'computer password login laptop screen software app internet wifi account printer reset phone email device website',
    'animals': 'animal animals dog dogs puppy cat cats kitten bird horse pet pets vet',
    'shipping': 'package parcel delivery deliver delivered shipping shipped arrive arrived late track tracking order orders post courier return returns',
    'home': 'house home garden roof window door furniture chair table lamp paint rent apartment',
}
WORDS = {w: i for i, ws in enumerate(THEMES.values()) for w in ws.split()}

def embed(text):
    """A toy embedding: eight numbers, one for each theme. Texts on the same subject get similar numbers."""
    v = [0.0] * len(THEMES)
    for w in re.findall(r'[a-z]+', text.lower()):
        if w in WORDS: v[WORDS[w]] += 1
    n = math.sqrt(sum(x * x for x in v))
    return [round(x / n, 4) for x in v] if n else [round(1 / math.sqrt(len(v)), 4)] * len(v)
