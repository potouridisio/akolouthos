# Οι κανόνες του Όρθρου (του Μηναίου) από τις φυλλάδες του uoa (users.uoa.gr/~nektar/fyllades, .cache/uoa/services.json
# από το scripts/uoa στο branch uoa): το DCS (GOA) δεν τους έχει, ενώ στην ενορία ψάλλονται μετά τον Ψαλμό 50 (8/12/2026).
#
# Για κάθε ημερομηνία (ΜΜ-ΗΗ): ο κανόνας ή οι κανόνες του Μηναίου (όχι ο αναστάσιμος της Κυριακής), ανά ωδή, με τον
# ειρμό ολόκληρο (από την ίδια ή από άλλη φυλλάδα: «ᾨδὴ α´. Ἦχος β´. Δεῦτε λαοί.»), τους στίχους, τα τροπάρια, το «Δόξα»
# και το «Καὶ νῦν». Στο dcs.json, στις καθημερινές εκτός Τριωδίου και Πεντηκοσταρίου:
#   - οι ωδές α΄–ς΄ σε δική τους ενότητα μετά τον Ψαλμό 50 (πριν από το Κοντάκιο),
#   - οι ωδές ζ΄ και η΄ πριν από την ενότητα του ειρμού της η΄ (μετά το Συναξάριο),
#   - η ωδή θ΄ μετά το «Την τιμιωτέραν», πριν από τον ειρμό της θ΄.
# Ό,τι άλλο έχει ο Όρθρος μένει ως έχει. Ξανατρέχει χωρίς διπλοεγγραφές.
# (Πηγές: μόνο φυλλάδες Κυριακής, όπου ο κανόνας του Μηναίου είναι χωριστά από τον αναστάσιμο.)
# Χρήση: python scripts/dcs/canons.py [--write]
import datetime as D, json, os, re, sys, unicodedata, collections

ROOT = os.path.join(os.path.dirname(__file__), '../..')
WRITE = '--write' in sys.argv
ODES = 'αβγδεϛζηθ'

VOWELS = re.compile(r'(αι|ει|οι|υι|ου|αυ|ευ|ηυ|[αεηιουωϊϋ])')


def mono(s):
    """Πολυτονικό → μονοτονικό (όπως το scripts/dcs/mono.cjs)."""
    x = unicodedata.normalize('NFD', s)
    x = re.sub('[̓̔ͅ]', '', x)
    x = re.sub('[̀͂]', '́', x)
    x = unicodedata.normalize('NFC', x).replace('´', '΄').replace('᾿', '᾽').replace('’', '᾽')

    def word(m):
        w = m.group(0)
        b = unicodedata.normalize('NFC', re.sub('[̀́͂]', '', unicodedata.normalize('NFD', w)))
        if len(VOWELS.findall(re.sub('[^α-ωϊϋΐΰ]', '', b.lower()))) == 1 and w.lower() not in ('ή', 'πού', 'πώς'):
            return b
        return w
    return re.sub(r'[^\W\d_]+', word, x)


REPEAT = re.compile(r'\s*\((δίς|δις|τρίς|τρις)\)\s*$')


def plain(text):
    """Μονοτονικό, χωρίς το «(δίς)» των φυλλάδων της Κυριακής (στην καθημερινή οι επαναλήψεις είναι άλλες)."""
    return REPEAT.sub('', mono(text))


def bare(s):
    s = unicodedata.normalize('NFD', s)
    return re.sub(r'[^α-ω ]', '', ''.join(c for c in s if not unicodedata.combining(c)).lower().replace('ς', 'σ'))


def ode_of(label):
    m = re.search(r'ᾨδὴ ([α-θϚϛ])[´΄´]', label)
    return m and m.group(1).replace('Ϛ', 'ϛ')


TONE = re.compile(r'Ἦχος (πλ\. [α-δ]|βαρύς|[α-δ])[´΄´]?')


def pascha(y):
    a, b, c = y % 4, y % 7, y % 19
    d = (19 * c + 15) % 30
    e = (2 * a + 4 * b - d + 34) % 7
    month, day = divmod(d + e + 114, 31)
    return D.date(y, month, day + 1) + D.timedelta(days=13)


def movable(d):
    p = pascha(d.year)
    return p - D.timedelta(days=70) <= d <= p + D.timedelta(days=56)


docs = json.load(open(os.path.join(ROOT, '.cache/uoa/services.json'), encoding='utf-8'))

# ── οι ειρμοί: (ωδή, αρχή) → ολόκληρο το κείμενο ──
heirmoi = collections.defaultdict(collections.Counter)
for x in docs:
    for s in x['services']:
        for sec in s['sections']:
            its = sec['items']
            for i, it in enumerate(its):
                if it['t'] == 'p' and i and its[i - 1]['t'] == 'r' and re.search(r'[Εε]ἱρμός', its[i - 1]['x']):
                    heirmoi[bare(it['x'])[:40]][it['x']] += 1


def full_heirmos(incipit):
    key = bare(incipit)
    if len(key) < 6:
        return None
    best = [(n, t) for k, c in heirmoi.items() if k.startswith(key) for t, n in c.items()]
    return max(best)[1] if best else None


def canon(doc):
    """Οι ωδές του (των) κανόνα (κανόνων) του Μηναίου μιας φυλλάδας: {ωδή: [(είδος, ετικέτα, κείμενο)]}."""
    odes = collections.defaultdict(list)
    on = False
    cur = None  # η ωδή (None: εκτός κανόνα ή στον αναστάσιμο)
    label = ''
    name = ''
    for s in doc['services']:
        if s['id'] not in ('matins', 'matins-gospel'):
            continue
        for sec in s['sections']:
            t = sec['title']
            if re.match(r'ΟΙ (ΚΑΝΟΝΕΣ|KANΟΝΕΣ)|Ο ΚΑΝΩΝ', t):
                on = True
            if not on:
                continue
            if t.startswith('ΚΑΤΑΒΑΣΙΑΙ'):
                cur = None
                continue
            for it in sec['items']:
                x = it['x']
                if it['t'] == 'r':
                    if re.match(r'Καταβασία|Ἐκ τῶν κανόνων', x):
                        cur = None
                        continue
                    # το όνομα του κανόνα για τις ετικέτες των τροπαρίων («Προεόρτιον», «Του Οσίου»)
                    nm = re.match(r'(Προεόρτιος|Τοῦ Ὁσίου|Τῆς Ὁσίας|Τοῦ Ἁγίου|Τῆς Ἁγίας|Τῶν Ἁγίων|Τοῦ Ἱερομάρτυρος|Τοῦ Μάρτυρος|Τῆς Ἑορτῆς|Τῆς ἑορτῆς)', x)
                    if nm:
                        name = 'Προεόρτιον' if nm.group(1) == 'Προεόρτιος' else mono(nm.group(1))
                    elif re.match(r'Κανὼν Προεόρτιος', x):
                        name = 'Προεόρτιον'
                    o = ode_of(x)
                    if o:
                        cur = None if 'ναστάσιμ' in x else o
                        tone = TONE.search(x)
                        # η αρχή του ειρμού μετά τον ήχο («Ἦχος πλ. δ´. Ὑγρὰν διοδεύσας»)· «Ὁ εἱρμός»: η επόμενη παράγραφος
                        inc = re.sub(r'^[\s.,´΄´]+', '', x[tone.end():]).rstrip('.') if tone else ''
                        if cur and not odes[cur]:
                            odes[cur].append(('heirmos', tone.group(1) if tone else '', inc))
                        # (Η επόμενη παράγραφος είναι ο ειρμός μόνο όταν το γράφει: «… Ὁ εἱρμός.». Αλλιώς τροπάριο.)
                        label = 'heirmos' if cur and re.search(r'[Εε]ἱρμός', x) and (not inc or re.match(r'Ὁ [εΕ]ἱρμός', inc)) else x
                        continue
                    if re.match(r'Συναπτὴ|Εἶτα|Καταβασία|Ἐκ τῶν κανόνων|ΜΕΣ|Κάθισμα', x):
                        cur = None if not re.match(r'Εἶτα αἱ', x) else cur
                        if not re.match(r'Εἶτα αἱ', x):
                            continue
                    if re.match(r'(Κανὼν|Καὶ τοῦ Ἁγίου|Καὶ τῆς|Κανών)', x) and 'ναστάσιμ' not in x:
                        continue
                    if cur and (x.startswith('Τοῦ ') or x.startswith('Τῆς ') or x.startswith('Τῶν ')) and 'Ὁ αὐτός' in x or (cur and 'Ἦχος καὶ Εἱρμὸς ὁ αὐτός' in x):
                        odes[cur].append(('canon2', '', x))
                        continue
                    if cur and x.startswith('Στίχ.'):
                        odes[cur].append(('verse', '', re.sub(r'^Στίχ\.\s*', '', x)))
                        continue
                    if cur and re.match(r'Δόξα\.?$', x):
                        odes[cur].append(('glory', '', ''))
                        continue
                    if cur and re.match(r'(Καὶ νῦν|Δόξα\. Καὶ νῦν)', x):
                        odes[cur].append(('bothnow' if x.startswith('Καὶ') else 'glorybothnow', '', ''))
                        label = 'Θεοτοκίον'
                        continue
                    if cur and re.match(r'(Ὁ [Εε]ἱρμός|Ἦχος)', x):
                        label = 'heirmos'
                        continue
                    if cur:
                        label = x
                    continue
                if not cur:
                    continue
                if x.startswith('Στίχ.'):
                    odes[cur].append(('verse', '', re.sub(r'^Στίχ\.\s*(\S+[´΄]\.\s*)?', '', x)))
                elif label == 'heirmos':
                    odes[cur][0] = ('heirmos', odes[cur][0][1], x)
                    label = ''
                else:
                    odes[cur].append(('troparion', 'Θεοτοκίον' if label == 'Θεοτοκίον' else name, x))
    return {o: v for o, v in odes.items() if any(k == 'troparion' for k, _, _ in v)}


# ── ανά ημερομηνία: η νεότερη φυλλάδα με κανόνα του Μηναίου σε όλες τις ωδές ──
by = collections.defaultdict(list)
for x in docs:
    if x['date']:
        by[x['date'][5:]].append(x)
# Όχι από φυλλάδα ημέρας με δικό της κανόνα που δεν είναι του Μηναίου της ημερομηνίας: Κυριακές των Προπατόρων, προ και
# μετά τη Χριστού Γέννηση και τα Φώτα, και ημέρες του Τριωδίου και του Πεντηκοσταρίου εκείνου του έτους.
OWN_CANON = re.compile(r'propatorwn|pro_xrist|meta_xrist|pro_fwtwn|meta_fwta|paterwn')
canons = {}
for mmdd, xs in by.items():
    # Μόνο φυλλάδες Κυριακής: εκεί ο κανόνας του Μηναίου είναι χωριστά από τον αναστάσιμο («Ὁ ἀναστάσιμος… Κανὼν…»).
    # (Οι φυλλάδες των καθημερινών εορτών έχουν άλλη δομή, π.χ. και τον Παρακλητικό κανόνα: όχι ακόμη.)
    xs = [
        x for x in xs
        if not OWN_CANON.search(x['file']) and not movable(D.date.fromisoformat(x['date'])) and D.date.fromisoformat(x['date']).weekday() == 6
    ]
    for x in sorted(xs, key=lambda x: x['file'], reverse=True):
        c = canon(x)
        if len(c) >= 7:
            canons[mmdd] = (x['file'], c)
            break

DCS = os.path.join(ROOT, 'src/data/imported/dcs.json')
data = json.load(open(DCS, encoding='utf-8'))
TONES = {'α': 'α΄', 'β': 'β΄', 'γ': 'γ΄', 'δ': 'δ΄', 'πλ. α': 'πλ. α΄', 'πλ. β': 'πλ. β΄', 'βαρύς': 'βαρύς', 'πλ. δ': 'πλ. δ΄'}
ODE_NAME = {o: o.replace('ϛ', 'ς') + '΄' for o in ODES}


def items_of(o, ode):
    out = []
    tone = ''
    for kind, extra, text in ode:
        if kind == 'heirmos':
            tone = TONES.get(extra, extra)
            text = re.sub(r'\s*\((δίς|δις|τρίς|τρις)\)\s*$', '', text)
            full = text if len(text) > 40 else full_heirmos(text)
            label = f'Ωδή {ODE_NAME[o]}. Ο Ειρμός'
            if full:
                out.append({'kind': 'hymn', 'label': label, 'tone': tone, 'text': plain(full), 'book': 'Μηναίον', 'role': 'X'})
            elif text and not re.match(r'Ὁ αὐτός|Ὁ εἱρμός', text):
                # (Μόνο η αρχή του ειρμού στις φυλλάδες: ως οδηγία.)
                out.append({'kind': 'heading', 'text': f'{label}: «{mono(text)}…»'})
        elif kind == 'verse':
            out.append({'kind': 'verse', 'text': mono(text)})
        elif kind in ('glory', 'bothnow', 'glorybothnow'):
            out.append({'kind': kind})
        elif kind == 'troparion':
            # Χωρίς το «(δίς)» των φυλλάδων της Κυριακής (ο κανόνας εκεί «εἰς δ´» δίπλα στον αναστάσιμο): στην καθημερινή
            # οι επαναλήψεις είναι άλλες (ενορία, 8/12/2026: «Χαράς ημίν» μία φορά).
            text = re.sub(r'\s*\((δίς|δις|τρίς|τρις)\)\s*$', '', text)
            out.append({'kind': 'hymn', 'label': extra or 'Τροπάριον', 'tone': tone, 'text': plain(text), 'book': 'Μηναίον', 'role': 'X'})
    # Ο στίχος πριν από τα προεόρτια τροπάρια: ο πρώτος όπως στο βιβλίο («Υπεραγία Θεοτόκε»), οι επόμενοι «Δόξα σοι, ο
    # Θεός ημών, δόξα σοι» (ενορία, 8/12/2026).
    first = True
    for i, x in enumerate(out):
        nxt = out[i + 1] if i + 1 < len(out) else None
        if x['kind'] == 'verse' and nxt and nxt.get('label') == 'Προεόρτιον' and x['text'].startswith('Υπεραγία Θεοτόκε'):
            if not first:
                x['text'] = 'Δόξα σοι, ο Θεός ημών, δόξα σοι.'
            first = False
    # Το «Δόξα» πριν από τροπάριο (όχι θεοτοκίο): ο στίχος του προηγούμενου τροπαρίου, και το «Δόξα… Και νυν…» μαζί πριν
    # από το θεοτοκίο (ενορία, 8/12/2026: «Ρώμην σοφέ», «Όσιε του Θεού…», «Αποβαλών»).
    for i, x in enumerate(out):
        nxt = out[i + 1] if i + 1 < len(out) else None
        if x['kind'] == 'glory' and nxt and nxt['kind'] == 'hymn' and nxt.get('label') != 'Θεοτοκίον':
            verse = next((y for y in reversed(out[:i]) if y['kind'] == 'verse'), None)
            if verse:
                out[i] = {'kind': 'verse', 'text': verse['text']}
                k = next((j for j in range(i + 1, len(out)) if out[j]['kind'] == 'bothnow'), None)
                if k is not None:
                    out[k] = {'kind': 'glorybothnow'}
    # Πριν από το θεοτοκίο ο στίχος «Υπεραγία Θεοτόκε, σώσον ημάς», όχι «Δόξα… Και νυν…» (ενορία, 8/12/2026).
    for i, x in enumerate(out):
        nxt = out[i + 1] if i + 1 < len(out) else None
        if x['kind'] in ('glory', 'bothnow', 'glorybothnow') and nxt and nxt.get('label') == 'Θεοτοκίον':
            out[i] = {'kind': 'verse', 'text': 'Υπεραγία Θεοτόκε, σώσον ημάς.'}
    # (Ό,τι δεν είναι τροπάριο στο τέλος, π.χ. στίχος χωρίς τροπάριο: όχι.)
    while out and out[-1]['kind'] != 'hymn':
        out.pop()
    return out


done = []
for date, day in data['days'].items():
    d = D.date.fromisoformat(date)
    if d.weekday() == 6 or movable(d) or date[5:] not in canons:
        continue
    full = day.get('matins', {}).get('full')
    if not full or any(p.get('bk', '').startswith('canon') for p in full):
        continue
    src, c = canons[date[5:]]
    i50 = next((i for i, p in enumerate(full) if any(x.get('kind') == 'heading' and re.match(r'Ψαλμός 50', x.get('text', '')) for x in p['items'])), None)
    if i50 is None:
        continue
    p50 = full[i50]
    k = next((i for i, x in enumerate(p50['items']) if x.get('kind') == 'hymn' and re.match(r'Κοντάκιον', x.get('label', ''))), len(p50['items']))
    first = [it for o in 'αβγδεϛ' if o in c for it in items_of(o, c[o])]
    second = [it for o in 'ζη' if o in c for it in items_of(o, c[o])]
    ninth = items_of('θ', c['θ']) if 'θ' in c else []
    new = full[:i50] + [{'bk': p50['bk'], 'items': p50['items'][:k]}, {'bk': 'canon-1', 'items': first}]
    if p50['items'][k:]:
        new.append({'bk': p50['bk'] + 'k', 'items': p50['items'][k:]})
    rest = full[i50 + 1:]
    i7 = next((i for i, p in enumerate(rest) if p.get('bk') == '07'), None)
    if second and i7 is not None:
        rest = rest[:i7] + [{'bk': 'canon-2', 'items': second}] + rest[i7:]
    i9 = next((i for i, p in enumerate(rest) if p.get('bk') == '09'), None)
    if ninth and i9 is not None:
        its = rest[i9]['items']
        h = max((i for i, x in enumerate(its) if x.get('kind') == 'hymn' and re.search(r'Ειρμός', x.get('label', ''))), default=None)
        if h is not None:
            rest[i9] = {**rest[i9], 'items': its[:h] + ninth + its[h:]}
    day['matins']['full'] = new + rest
    done.append((date, src))

for d, s in done:
    print(d, s)
print('Κανόνες:', len(done), 'ημέρες ·', len(canons), 'ημερομηνίες με κανόνα')
if WRITE:
    json.dump(data, open(DCS, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
