# Γράφει τα πολυτονικά (από το polytonic.py) στα δεδομένα: texts.json, psalter.json και τα σταθερά κείμενα στα .ts.
# Μόνο κείμενα που λέγονται ή ψάλλονται: όχι επικεφαλίδες, τίτλοι, οδηγίες (r('…')), σημειώσεις, ονόματα εορτών.
# Μόνο αν ΟΛΑ τα κείμενα βγήκαν πλήρη (καμία λέξη χωρίς πολυτονική μορφή): ποτέ μισά πολυτονικά.
# Χρήση (από τη ρίζα του repo): python -I scripts/text-fixes/polytonic_apply.py .cache/polytonic.json [--write]
import json, re, sys, glob, os
sys.stdout.reconfigure(encoding='utf-8')

res = json.load(open(sys.argv[1], encoding='utf8'))
WRITE = '--write' in sys.argv
bad = [k for k, v in res.items() if v['missing']]
if bad:
    print(f'{len(bad)} κείμενα με λέξεις χωρίς πολυτονική μορφή, π.χ.', [res[k]['missing'] for k in bad[:5]])
    sys.exit(1)

CODE = re.compile(r'\$\{[^}]*\}')

def poly(t):
    r = res.get(t)
    if not r: return t
    p = r['poly']
    # Σε template literals ο κώδικας (${…}) μένει όπως ήταν: αλλάζει μόνο το κείμενο γύρω του.
    orig = CODE.findall(t)
    if orig:
        it = iter(orig)
        p = CODE.sub(lambda m: next(it), p)
    return p

stats = {}
def count(k): stats[k] = stats.get(k, 0) + 1

# texts.json
SKIP_KINDS = {'heading', 'kathisma'}
path = '.cache/texts.json'
data = json.load(open(path, encoding='utf8'))
def walk(o):
    if isinstance(o, dict):
        if isinstance(o.get('text'), str) and o.get('kind') not in SKIP_KINDS:
            n = poly(o['text'])
            if n != o['text']: o['text'] = n; count('texts.json')
        for k, v in o.items():
            if k != 'text': walk(v)
    elif isinstance(o, list):
        for v in o: walk(v)
walk(data['days'])
if WRITE: open(path, 'w', encoding='utf8', newline='\n').write(json.dumps(data, ensure_ascii=False, separators=(',', ':')))

# psalter.json
path = 'src/data/books/psalter.json'
ps = json.load(open(path, encoding='utf8'))
def walkp(o):
    if isinstance(o, dict):
        for k, v in o.items():
            if k == 'verses' and isinstance(v, list):
                for i, x in enumerate(v):
                    if isinstance(x, str):
                        n = poly(x)
                        if n != x: v[i] = n; count('psalter.json')
            else: walkp(v)
    elif isinstance(o, list):
        for v in o: walkp(v)
walkp(ps)
if WRITE: open(path, 'w', encoding='utf8', newline='\n').write(json.dumps(ps, ensure_ascii=False, separators=(',', ':')))

# .ts: μόνο όσα λέγονται/ψάλλονται (polytonic_ts.py).
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import polytonic_ts
for f in polytonic_ts.files():
    src = open(f, encoding='utf8').read()
    out, last = [], 0
    for start, end, t, tpl in polytonic_ts.literals(f, src):
        n = poly(t)
        if n == t: continue
        count(os.path.basename(f))
        q = '`' if tpl else "'"
        out.append(src[last:start]); out.append(q + n + q); last = end
    out.append(src[last:])
    out = ''.join(out)
    if WRITE and out != src: open(f, 'w', encoding='utf8', newline='\n').write(out)

print(stats)
if not WRITE: print('(δοκιμή: --write για να γραφτούν)')
