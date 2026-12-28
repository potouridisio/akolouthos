# Οι στίχοι του αλληλουιαρίου της Θείας Λειτουργίας (μετά τον Απόστολο), από τις φυλλάδες users.uoa.gr/~nektar/fyllades
# (.cache/uoa/keimena/*/*.txt): το αρχικό κείμενο έχει μόνο «Αλληλούϊα» (γ΄), χωρίς στίχους.
# Το αλληλουιάριο πάει με το προκείμενο του Αποστόλου, αλλά το ίδιο προκείμενο έχει άλλο αλληλουιάριο την Κυριακή (του
# ήχου), άλλο σε εορτή και άλλο την καθημερινή. Γι' αυτό, για κάθε ημέρα του αρχικού κειμένου:
#   1. φυλλάδα της ίδιας ημερομηνίας (άλλου έτους) με το ίδιο προκείμενο: το αλληλουιάριό της·
#   2. αλλιώς, οι φυλλάδες Κυριακών (για Κυριακή) ή οι υπόλοιπες (για καθημερινή) με το ίδιο προκείμενο, μόνο αν
#      συμφωνούν καθαρά (≥75%, ή ≥55% και τριπλάσιες από τη δεύτερη γραφή)· αλλιώς τίποτα.
# Ακόμη: ο στίχος του προκειμένου, όπου οι φυλλάδες τον έχουν ολόκληρο και το αρχικό κείμενο μόνο την αρχή του (π.χ. «Εισάκουσον,
# ο Θεός, της φωνής μου, εν τω δέεσθαί με προς σε· από φόβου εχθρού εξελού την ψυχήν μου»).
# Χρήση: python -X utf8 scripts/text-fixes/alleluia.py  (γράφει το scripts/text-fixes/alleluia-fixes.json, πολυτονικό)
import collections, datetime, glob, json, os, re, unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', '..')
AL = re.compile(r'^Ἀλληλούϊα\.?\s*(\([^)]*\)\.?)?\s*Ἦχος')
ART = {'ο', 'η', 'το', 'τω', 'τη', 'του', 'τησ', 'των', 'τον', 'την', 'τοισ', 'ταισ', 'οι', 'αι', 'τα'}


def bare(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c) != 'Mn').lower().replace('ς', 'σ')


def words(s):
    return [w for w in re.sub(r'[^α-ω ]', ' ', bare(s)).split() if w not in ART]


def key(s, n=5):
    return ' '.join(words(s)[:n])


def paras(lines):
    out, cur, ind = [], [], 0
    for l in lines:
        if not l.strip():
            if cur:
                out.append((ind, re.sub(r'\s+', ' ', ' '.join(x.strip() for x in cur))))
                cur = []
            continue
        if not cur:
            ind = len(l) - len(l.lstrip())
        cur.append(l)
    if cur:
        out.append((ind, re.sub(r'\s+', ' ', ' '.join(x.strip() for x in cur))))
    return out


def clean(v):
    v = re.sub(r'^Στίχ(ος)?\.?\s*([α-δ]\W?\.?\s)?\s*', '', v)
    for _ in range(2):
        v = re.sub(r'\s*\((ἐκ|δίς|γ)[^)]*\)\s*$', '', v)
        v = re.sub(r'\s*\([^)]*\d[^)]*\)\.?\s*$', '', v)  # (η παραπομπή του ψαλμού)
    return v.strip()


def tone(head):
    m = re.search(r'Ἦχος\s*((πλ\.\s*)?[^.\s(]+)', head)
    return m.group(1).replace('´', '΄') if m else ''


recs = []
for f in sorted(glob.glob(os.path.join(ROOT, '.cache/uoa/keimena/*/*.txt'))):
    P = paras(open(f, encoding='utf-8', errors='ignore').read().split('\n'))
    a = next((i for i, (_, p) in enumerate(P) if p == 'ΑΠΟΣΤΟΛΟΣ'), None)
    if a is None:
        continue
    e = next((i for i in range(a, len(P)) if P[i][1] == 'ΕΥΑΓΓΕΛΙΟΝ'), len(P))
    blk = P[a:e]
    proks, als, label = [], [], None
    for i, (ind, p) in enumerate(blk):
        if ind >= 8 and not p.startswith('Προκείμενον') and not AL.match(p):
            label = p
        if re.match(r'^Προκείμενον\.? Ἦχος', p) and i + 1 < len(blk):
            vs = []
            j = i + 2
            while j < len(blk) and blk[j][0] < 8 and blk[j][1].startswith('Στίχ'):
                vs.append(clean(blk[j][1]))
                j += 1
            proks.append(dict(ref=blk[i + 1][1], verses=vs))
        if AL.match(p):
            vs = []
            j = i + 1
            while j < len(blk) and blk[j][0] < 8:
                if clean(blk[j][1]):
                    vs.append(clean(blk[j][1]))
                j += 1
            als.append(dict(label=label or '', head=p, verses=vs))
    name = os.path.basename(f)
    recs.append(dict(name=name, mmdd=name[5:10], sunday='kyriakh' in name, proks=proks, als=als))

byDate = collections.defaultdict(collections.Counter)
byKind = {True: collections.defaultdict(collections.Counter), False: collections.defaultdict(collections.Counter)}
full = collections.defaultdict(collections.Counter)
pverse = collections.defaultdict(collections.Counter)
pref = collections.defaultdict(collections.Counter)
for r in recs:
    for p in r['proks']:
        pref[key(p['ref'])][clean(p['ref'])] += 1
        for v in p['verses'][:1]:
            pverse[key(p['ref'])][v] += 1
    if len(r['proks']) != 1 or len(r['als']) != 1:
        continue
    a = r['als'][0]
    if 'ἤχου' in a['label'] or not a['verses']:
        continue
    pk, g = key(r['proks'][0]['ref']), key(a['verses'][0], 4)
    byDate[(r['mmdd'], pk)][g] += 1
    byKind[r['sunday']][pk][g] += 1
    full[(pk, g)][(tone(a['head']), tuple(a['verses']))] += 1


def clear(c, strict):
    (g, n), *rest = c.most_common()
    tot = sum(c.values())
    second = rest[0][1] if rest else 0
    if not strict and n == tot:
        return g
    return g if n / tot >= 0.75 or (n / tot >= 0.55 and n >= 3 * second) else None


texts = json.load(open(os.path.join(ROOT, '.cache/texts.json'), encoding='utf-8'))
out, stat = {}, collections.Counter()
FIX = os.path.join(HERE, 'alleluia-fixes.json')
prev = json.load(open(FIX, encoding='utf-8')) if os.path.exists(FIX) else {}
for date, day in sorted(texts['days'].items()):
    rd = (day.get('liturgy') or {}).get('readings') or []
    refs = [x for x in rd if x['kind'] == 'refrain' and 'Αλληλούϊα' not in x['text']]
    if not refs:
        continue
    pk = key(refs[0]['text'])
    sunday = datetime.date.fromisoformat(date).weekday() == 6
    fix = {}
    c = byDate.get((date[5:], pk))
    g = clear(c, False) if c else None
    if g is None:
        c = byKind[sunday].get(pk)
        g = clear(c, True) if c else None
    if g:
        vc, tc = collections.Counter(), collections.Counter()
        for (t, vs), n in full[(pk, g)].items():
            vc[vs] += n
            tc[t] += n
        fix['alleluia'] = dict(tone=tc.most_common(1)[0][0], verses=list(vc.most_common(1)[0][0]))
        stat['alleluia'] += 1
    # Το προκείμενο και ο στίχος του: ολόκληρα, όπου το αρχικό κείμενο έχει μόνο την αρχή τους (και οι φυλλάδες, οι περισσότερες,
    # τα έχουν ολόκληρα).
    def longer(text, counter):
        w = words(text)
        same = {v: n for v, n in counter.items() if words(v)[:len(w)] == w}
        best = [(v, n) for v, n in sorted(same.items(), key=lambda kv: -kv[1]) if len(words(v)) > len(w)]
        return best[0][0] if best and best[0][1] * 2 > sum(same.values()) else None
    pv = next((x for x in rd if x['kind'] == 'verse'), None)
    if pv and pverse.get(pk) and (v := longer(pv['text'], pverse[pk])):
        fix['verse'] = dict(start=pv['text'], text=v)
    if pref.get(pk) and (v := longer(refs[0]['text'], pref[pk])):
        fix['refrain'] = dict(start=refs[0]['text'], text=v)
    # (Όσα έχουν ήδη περάσει στο texts.json δεν ξαναβγαίνουν: κρατιούνται από το προηγούμενο αρχείο.)
    for k in ('verse', 'refrain'):
        if k not in fix and k in prev.get(date, {}):
            fix[k] = prev[date][k]
        if k in fix:
            stat[k] += 1
    if fix:
        out[date] = fix
print(len(out), dict(stat))
json.dump(out, open(os.path.join(HERE, 'alleluia-fixes.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
