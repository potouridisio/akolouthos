# Οι κανόνες του Όρθρου για όλες τις ημέρες: ποιοι κανόνες, με ποια σειρά, με τους στίχους τους, οι συναπτές, τα μεσώδια,
# το κοντάκιο μετά την ς΄ και (τις Κυριακές) το Ευαγγέλιο πριν από τους κανόνες.
#
# Κανόνες σύνθεσης: Δίπτυχα 2027, σ. 31–45 (§18–23, 37–39, 59) και 60–69.
# 1. Κυριακές, εορτές, Σάββατα με φυλλάδα: όπως η φυλλάδα του 2020–21, που έχει το ίδιο εορτολόγιο (Πάσχα 2 Μαΐου και το
#    2021 και το 2027). Μόνο ο αναστάσιμος αλλάζει πριν από το Πάσχα: του ήχου της Κυριακής.
# 2. Μεθέορτα χωρίς φυλλάδα: κανόνας της εορτής (εναλλάξ) και του Μηναίου.
# 3. Τριώδιο: πριν από τη Μ. Τεσσαρακοστή όπως οι καθημερινές (Παρακλητική και Μηναίο)· στις ωδές με τριώδια: Μηναίο και
#    τα δύο τριώδια. Καθημερινές της Μ. Τεσσαρακοστής: Μηναίο (άνευ στίχων) και τριώδια.
# 4. Πεντηκοστάριο: ο κανόνας του βιβλίου για την ημέρα και του Μηναίου.
# Οι άλλες καθημερινές (canons.py, octoechos-canons.py) μένουν όπως είναι.
#
# Τρέχει μετά το octoechos-canons.py και πριν από το polytonic_norm.py. Ξανατρέχει χωρίς διπλοεγγραφές.
# Χρήση: python scripts/text-fixes/matins-canons.py [--write]
import collections, copy, datetime as D, html, importlib.util, json, os, re, sys, unicodedata

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import canon_booklets as B
import canon_books as K

WRITE = '--write' in sys.argv
ROOT = B.ROOT
spec = importlib.util.spec_from_file_location('octo', os.path.join(ROOT, 'scripts/text-fixes/octoechos-canons.py'))
O = importlib.util.module_from_spec(spec)
spec.loader.exec_module(O)

TEXTS = os.path.join(ROOT, '.cache/texts.json')
data = json.load(open(TEXTS, encoding='utf-8'))
DAYS = data['days']
BOOK = B.load()
TN = ['', 'α΄', 'β΄', 'γ΄', 'δ΄', 'πλ. α΄', 'πλ. β΄', 'βαρύς', 'πλ. δ΄']
PASCHA = D.date(2027, 5, 2)
GOD, THEO, TRIN = O.GLORY_TO_GOD, O.THEOTOKOS, O.TRINITY
RES = 'Δόξα τῇ ἁγίᾳ ἀναστάσει σου, Κύριε.'
BLESS = 'Εὐλογοῦμεν Πατέρα, Υἱὸν καὶ Ἅγιον Πνεῦμα, τὸν Κύριον· ὑμνοῦμεν καὶ ὑπερυψοῦμεν αὐτὸν εἰς τοὺς αἰῶνας.'
TRI = 'postnaja-triod-na-grecheskom-jazyke-triodion/%d.html'
PEN = 'tsvetnaja-triod-na-grecheskom-jazyke/%d.html'


def find_litany():
    """Η μικρή συναπτή όπως υπάρχει ήδη στην εφαρμογή (μία καθημερινή με κανόνες)."""
    items = next(p for p in DAYS['2026-12-16']['matins']['full'] if p['section'] == 'canon-1')['items']
    i = next(i for i, x in enumerate(items) if x['kind'] == 'say')
    j = next(j for j in range(len(items) - 1, 0, -1) if items[j]['kind'] == 'say')
    return copy.deepcopy({'γ': items[i:i + 8], 'ϛ': items[j - 7:j + 1]})


LITANY = find_litany()


def tone_of(d):
    """Ο ήχος της εβδομάδας, και μέσα στο Τριώδιο."""
    p = O.pascha(d.year)
    if d < p:
        p = O.pascha(d.year - 1)
    return ((d - p).days // 7 - 1) % 8 + 1


# ── κανόνες ως αντικείμενα: {'name', 'book', 'verse', 'odes': {ωδή: {'heir', 'mel', 'tone', 'trops': [(ετικέτα, εκφώνηση, κείμενο, στίχος)]}}} ──
VERSES = [
    (r'Θεοτόκου', THEO), (r'εορτής|Προεόρτιον|Τριωδίου|Κατανυκτικόν|Σταυρώσιμον|Αναλήψεως|Μυροφόρων', GOD), (r'Πάσχα|Αναστάσιμον', RES),
    (r'Προδρόμου', 'Προφῆτα καὶ Βαπτιστὰ τοῦ Χριστοῦ, πρέσβευε ὑπὲρ ἡμῶν.'),
    (r'Των Αποστόλων', 'Ἀπόστολοι τοῦ Χριστοῦ, πρεσβεύσατε ὑπὲρ ἡμῶν.'), (r'Του Αποστόλου', 'Ἀπόστολε τοῦ Χριστοῦ, πρέσβευε ὑπὲρ ἡμῶν.'),
    (r'Των Προφητών', 'Προφῆται τοῦ Χριστοῦ, πρεσβεύσατε ὑπὲρ ἡμῶν.'), (r'Του Προφήτου', 'Προφῆτα τοῦ Χριστοῦ, πρέσβευε ὑπὲρ ἡμῶν.'),
    (r'Αρχαγγέλ', 'Ἀρχάγγελε τοῦ Θεοῦ, πρέσβευε ὑπὲρ ἡμῶν.'),
    (r'Των Οσίων', 'Ὅσιοι τοῦ Θεοῦ, πρεσβεύσατε ὑπὲρ ἡμῶν.'), (r'Της Οσίας', 'Ὁσία τοῦ Θεοῦ, πρέσβευε ὑπὲρ ἡμῶν.'),
    (r'Του Οσίου', 'Ὅσιε τοῦ Θεοῦ, πρέσβευε ὑπὲρ ἡμῶν.'), (r'Των ', 'Ἅγιοι τοῦ Θεοῦ, πρεσβεύσατε ὑπὲρ ἡμῶν.'),
    (r'Της ', 'Ἁγία τοῦ Θεοῦ, πρέσβευε ὑπὲρ ἡμῶν.'), (r'', 'Ἅγιε τοῦ Θεοῦ, πρέσβευε ὑπὲρ ἡμῶν.'),
]
LABEL_VERSE = {'Θεοτοκίον': THEO, 'Τριαδικόν': TRIN, 'Μαρτυρικόν': O.MARTYRS, 'Νεκρώσιμον': O.DEPARTED, 'Αναστάσιμον': RES}
KNOWN, MISSING = [], []


def verse_for(name):
    return next(v for rx, v in VERSES if re.search(rx, name))


def heirmos(mel):
    return K.full_heirmos(mel, KNOWN) if mel else None


def from_book(odes, i, name=None, book='Μηναίον', verse=None):
    """Ο i-οστός κανόνας των ωδών ενός βιβλίου (canon_books.parse)."""
    out = {'book': book, 'odes': {}}
    for o, blocks in odes.items():
        if i >= len(blocks):
            continue
        b = blocks[i]
        name = name or b['name']
        heir = next((t for k, _, t in b['items'] if k == 'heir'), None) or next((t for k, _, t in b['items'] if k == 'end'), None)
        trops, pend = [], None
        for k, lab, t in b['items']:
            if k in ('glory', 'both', 'gb'):
                pend = k
            elif k == 'verse':
                pend = 'bless' if t.startswith('Εὐλογοῦμεν') else 'god' if t.startswith('Δόξα σοι') else pend
            elif k == 'trop':
                if t.startswith('Μεγάλυνον') or len(t) < 25:
                    continue
                trops.append((lab, pend, t, None))
                pend = None
        out['odes'][o] = {'heir': heir or heirmos(b['mel']), 'mel': B.mono(b['mel']), 'tone': b['tone'], 'trops': trops}
    out['name'] = name
    out['verse'] = verse or verse_for(name)
    return out


def from_booklet(r, i, name, verse=GOD):
    """Ο i-οστός κανόνας μιας φυλλάδας ως αντικείμενο."""
    out = {'name': name, 'book': 'Μηναίον', 'verse': verse, 'odes': {}}
    for o, v in r['odes'].items():
        its = [x for x in v if x['kind'] == 'hymn' and x['_n'] == i]
        if not its:
            continue
        mel = next((x['melody'] for x in its if x.get('melody')), '')
        out['odes'][o] = {'heir': next((x['text'] for x in its if x.get('_h')), None) or heirmos(mel), 'mel': mel, 'tone': its[0]['tone'],
                          'trops': [(x['label'] if x['label'] != x['_c'] else None, None, x['text'], None) for x in its if not x.get('_h')]}
    return out


def from_octo(tone, weekday, i):
    """Ο i-οστός κανόνας της Παρακλητικής για μια καθημερινή."""
    label, verse, odes = OCTO[tone][weekday][i]
    out = {'name': label, 'book': 'Παρακλητική', 'verse': verse, 'odes': {}}
    for o, v in odes.items():
        h = next((x[3] for x in v if x[0] == 'heirmos'), None) or next((heirmos(x[3]) for x in v if x[0] == 'melody'), None)
        out['odes'][o] = {'heir': h, 'mel': next((B.mono(x[3]) for x in v if x[0] == 'melody'), ''), 'tone': TN[tone],
                          'trops': [(x[1] if x[1] != label else None, None, x[3], x[2]) for x in v if x[0] == 'troparion' and x[3][:1].isupper()]}
    return out


def ode_name(o):
    return f"Ωδή {o.replace('ϛ', 'ς')}΄"


def compose(canons, o):
    """Μία ωδή: ο ειρμός του α΄ κανόνα, τα τροπάρια όλων με τους στίχους τους, «Δόξα» και «Και νυν» στα δύο τελευταία του
    τελευταίου (στην η΄ «Εὐλογοῦμεν»), και στις γ΄ και ς΄ στο τέλος ο ειρμός του τελευταίου (§20)."""
    cs, seen = [], set()
    for c in canons:
        if not c or o not in c['odes']:
            continue
        # (Τροπάρια που τα βιβλία ξανατυπώνουν και στον επόμενο κανόνα: μία φορά.)
        tr = [t for t in c['odes'][o]['trops'] if B.bare(t[2])[:50] not in seen]
        seen |= {B.bare(t[2])[:50] for t in tr}
        if tr:
            cs.append({**c, 'odes': {o: {**c['odes'][o], 'trops': tr}}})
    out = []
    for n, c in enumerate(cs):
        a = c['odes'][o]
        last = n == len(cs) - 1
        if n == 0:
            if a['heir']:
                out.append({'kind': 'hymn', 'label': f'{ode_name(o)}. Ο Ειρμός', 'tone': a['tone'], 'text': a['heir'], 'book': c['book'], 'role': 'X'})
            else:
                out.append({'kind': 'heading', 'text': f"{ode_name(o)}. Ο Ειρμός: «{a['mel']}…»"})
                MISSING.append((NOW[0], o, c['name'], a['mel']))
        tr = a['trops']
        explicit = any(t[1] in ('glory', 'both', 'gb', 'bless') for t in tr)
        for m, (lab, pend, text, own) in enumerate(tr):
            v = own or LABEL_VERSE.get(lab) or c['verse']
            k = None
            if last:
                k = pend if explicit else 'both' if m == len(tr) - 1 else 'glory' if m == len(tr) - 2 else None
            if k == 'bless' or k == 'glory' and o == 'η':
                out.append({'kind': 'verse', 'text': BLESS})
            elif k in ('glory', 'both', 'gb'):
                out.append({'kind': {'glory': 'glory', 'both': 'bothnow', 'gb': 'glorybothnow'}[k]})
            elif k == 'god':
                out.append({'kind': 'verse', 'text': GOD})
            elif not c.get('plain'):
                out.append({'kind': 'verse', 'text': v})
            it = {'kind': 'hymn', 'label': lab or c['name'], 'tone': a['tone'], 'text': text, 'book': c['book'], 'role': 'X'}
            if m == 0 and n > 0 and a['mel']:
                it['melody'] = a['mel']
            out.append(it)
        if last and o in 'γϛ' and a['heir']:
            out.append({'kind': 'hymn', 'label': 'Ο Ειρμός', 'tone': a['tone'], 'text': a['heir'], 'book': c['book'], 'role': 'X'})
    return out


def meso_items(meso, name, stavro):
    """Τα μεσώδια καθίσματα του Μηναίου· την Τετάρτη και την Παρασκευή (stavro) το σταυροθεοτοκίον αντί του θεοτοκίου."""
    out, pend = [], None
    theo = [m for m in meso if re.match('Θεοτοκίον|Σταυροθεοτοκίον', m[0])]
    swap = any(m[0] == 'Σταυροθεοτοκίον' for m in theo) and any(m[0] == 'Θεοτοκίον' for m in theo)
    for m in meso:
        if m[0] in ('glory', 'both', 'gb'):
            pend = m[0]
            continue
        lab, tone, mel, text = m
        if swap and m in theo and (lab == 'Σταυροθεοτοκίον') != stavro:
            continue
        if m in theo and (not pend or pend == 'glory'):
            pend = 'gb'
        if pend and out:
            if out[-1]['kind'] != 'hymn':
                out.pop()
            out.append({'kind': {'glory': 'glory', 'both': 'bothnow', 'gb': 'glorybothnow'}[pend]})
        pend = None
        good = lab and re.match(r'(Του|Της|Των|Θεοτ|Σταυρ|Προε|Τριαδ)', lab) and not re.search(r'σφραγισ|Ήχος|[Όό]μοιον', lab)
        lab = 'Της εορτής' if lab.startswith('Της εορτής') else lab
        it = {'kind': 'hymn', 'label': lab if good else 'Της εορτής' if lab.startswith('Της εορτής') else name, 'tone': tone, 'text': text, 'book': 'Μηναίον', 'role': 'X'}
        mel = B.mono(re.sub(r'^[ .,]+|[ .,]+$', '', mel))
        if mel and len(mel) < 60:
            it['melody'] = mel
        out.append(it)
    # Ένα μόνο «Δόξα… Και νυν» πριν από το τελευταίο· αν έμεινε πριν από άλλο, απλό «Δόξα».
    for k, i in enumerate(out):
        if i['kind'] == 'glorybothnow' and any(j['kind'] == 'hymn' for j in out[k + 2:]):
            i['kind'] = 'glory'
            rest = [j for j in out[k + 2:] if j['kind'] != 'hymn']
            if rest:
                rest[-1]['kind'] = 'bothnow'
    return out


def saint_name(day, name):
    """Το γενικό «Του Αγίου» του βιβλίου (Μαρτίου–Ιουνίου) → όπως λέει τον Άγιο το απολυτίκιό του στην εφαρμογή."""
    if re.search('Γενεθλίων', name):
        return 'Του Αγίου'
    if name != 'Του Αγίου':
        return name
    txt = json.dumps({'m': DAYS[day].get('matins'), 'v': DAYS[day].get('menaionApolytikia')}, ensure_ascii=False)
    for lab in re.findall(r'"label": ?"(?:Απολυτίκιον|Εξαποστειλάριον)\.? ([^"]*)', txt):
        m = re.match(r'(Του Οσίου|Της Οσίας|Των Οσίων|Της Αγίας|Των Αγίων|Των Αποστόλων|Του Αποστόλου|Του Προφήτου)', lab[:1].upper() + lab[1:])
        if m:
            return m.group(1)
    return name


def menaion(day):
    """Οι κανόνες των Αγίων της ημέρας από το Μηναίο (όχι της εορτής: αυτόν τον βάζει η σύνθεση) και τα μεσώδια."""
    odes, meso = K.menaion(day[5:], 'Του Αγίου')
    stavro = D.date.fromisoformat(day).weekday() in (2, 4)
    cs = []
    for i in range(max((len(v) for v in odes.values()), default=0)):
        c = from_book(odes, i)
        if len(c['odes']) < 7 or re.search('εορτής', c['name']):
            continue
        c['name'] = saint_name(day, c['name'])
        c['verse'] = verse_for(c['name'])
        cs.append(c)
    return cs, meso_items(meso, cs[-1]['name'] if cs else saint_name(day, 'Του Αγίου'), stavro)


def tidy(items):
    """Χωρίς ακροστιχίδες και κομμάτια που πέρασαν για τροπάρια· κεφαλαίο στην αρχή, στίξη στο τέλος."""
    out = []
    for i in items:
        if i['kind'] == 'hymn':
            t = re.sub(r"^['’´` ]+", '', i['text']).strip()
            same = out and out[-1]['kind'] == 'hymn' and B.bare(out[-1]['text']) == B.bare(t) and 'Ειρμός' not in i['label']
            if same:
                continue  # (Διακαινήσιμος: τρίτη επανάληψη του ίδιου τροπαρίου, χωρίς στίχο.)
            if len(t) < 60 and 'Ειρμός' not in i['label'] or 'διορθοῦσί τινες' in t:  # (υποσημείωση, 18/1)
                if out and out[-1]['kind'] == 'verse':
                    out.pop()
                continue
            t = t[0].upper() + t[1:] if t[0].islower() and t[0] not in 'ᾄᾳᾠᾡᾧᾐᾖᾅᾆᾷᾴᾅᾗ' else t
            i['text'] = t if re.search(r'[.;!…»)]$', t) else t.rstrip(' ,·') + '.'
        out.append(i)
    return out


def full_repeats(meso):
    """«Ἀναβόησον Δαυΐδ, ...» (επανάληψη με αποσιωπητικά) → ολόκληρο το κείμενο· χωρίς οδηγίες της φυλλάδας."""
    out = []
    for i in meso:
        if i['kind'] == 'hymn':
            if re.match(r'Ὁ ἀναγνώστης', i['text']):
                continue
            m = re.match(r'(.*?)[ ,·]*(\.\.\.|…)$', i['text'])
            if m:
                i['text'] = next(x['text'] for x in out if x['kind'] == 'hymn' and B.bare(x['text']).startswith(B.bare(m.group(1))))
            if out and i['text'].startswith('Χαῖρε') and out[-1]['kind'] == 'hymn' and 'Οίκος' in out[-1]['label']:
                out[-1]['text'] += ' * ' + i['text']
                continue
        if i['kind'] == 'bothnow' and out and out[-1]['kind'] in ('glory', 'glorybothnow'):
            out[-1]['kind'] = 'glorybothnow'
            continue
        out.append(i)
    if len(out) > 1 and out[-1]['kind'] in ('glory', 'bothnow', 'glorybothnow'):
        out.append(copy.deepcopy(out[-2]))  # («Τὸ αὐτό.»)
    return out


# ── η θέση των κανόνων στον Όρθρο ──
def is_kont(i):
    return i['kind'] == 'hymn' and re.match(r'(Κοντάκιον|Ο Οίκος|Οίκος|Μαρτυρικόν\. Ήχος)', i.get('label', ''))


def take_kontakion(full):
    """Κοντάκιο και οίκος (με τα εφύμνιά τους) από το 'anavathmoi' ή το 'psalm-50', και η συναπτή πριν από αυτά."""
    out = []
    for p in full:
        if p['section'] not in ('start', 'anavathmoi', 'psalm-50'):
            continue
        its = p['items']
        i = next((i for i, x in enumerate(its) if is_kont(x)), None)
        if i is None:
            continue
        j = i
        while j < len(its) and (is_kont(its[j]) or its[j]['kind'] in ('refrain', 'glory', 'bothnow', 'glorybothnow')):
            j += 1
        out += its[i:j]
        head, tail = its[:i], its[j:]
        # (Η συναπτή «Σὺ γὰρ εἶ ὁ βασιλεύς»: τώρα στο τέλος της ς΄ ωδής.)
        for k, x in enumerate(head):
            if x['kind'] == 'say' and x['text'].startswith('Ἔτι καὶ ἔτι') and any(re.search('βασιλεὺς τῆς εἰρήνης', y.get('text', '')) for y in head[k:k + 8]):
                head = head[:k] + head[k + 8:]
                break
        p['items'] = head + tail
    return out


def kont_groups(items):
    """Κάθε κοντάκιο με τον οίκο και τα εφύμνιά του: [items, …]."""
    out = []
    for i in items:
        if i['kind'] == 'hymn' and i['label'].startswith('Κοντάκιον') or not out:
            out.append([])
        out[-1].append(i)
    return out


def share_kontakia(day, meso, kont, before):
    """Το κοντάκιο που λέγεται μετά την γ΄ ωδή δεν ξαναλέγεται μετά την ς΄ (Δίπτυχα §38). Το αναστάσιμο: του ήχου της
    Κυριακής (η φυλλάδα του 2020–21 έχει πριν από το Πάσχα άλλον ήχο)."""
    key = lambda i: B.bare(i['text'])[:25]
    at = [k for k, i in enumerate(meso) if i['kind'] == 'hymn' and i['label'].startswith('Κοντάκιον')]
    if not at:
        return meso, kont
    for k in at[1:]:  # (Καθίσματα που πήραν την ετικέτα του κοντακίου.)
        meso[k]['label'] = re.sub(r'^Κοντάκιον(\. )?', '', meso[k]['label']) or 'Κάθισμα'
    a, b = at[0], at[0] + 1
    while b < len(meso) and (meso[b]['kind'] == 'refrain' or meso[b].get('label') == 'Ο Οίκος'):
        b += 1
    groups = kont_groups(kont)
    if key(meso[a]) in {key(g[0]) for g in ANASTASIMA.values()}:
        own = ANASTASIMA[tone_of(D.date.fromisoformat(day))]
    else:
        k = next((k for k, i in enumerate(before) if i.get('label', '').startswith('Κοντάκιον')), None)  # (δεύτερη εκτέλεση)
        e = (k or 0) + 1
        while e < len(before) and (before[e]['kind'] == 'refrain' or before[e].get('label') == 'Ο Οίκος'):
            e += 1
        own = next((g for g in groups + ([before[k:e]] if k is not None else []) if key(g[0]) == key(meso[a])), None)
    if not own:
        return meso, kont
    rest = [g for g in groups if key(g[0]) != key(own[0])]
    return meso[:a] + copy.deepcopy(own) + meso[b:], [i for g in rest for i in g] if rest else kont


def theta_hymns(items):
    """Τα τροπάρια κανόνα που έχει ήδη το 'ninth-ode' (χωρίς καταβασίες και τον τελικό ειρμό)."""
    return {i['text'][:40] for i in items if i['kind'] == 'hymn' and not re.search(r'Καταβασία|^Ο Ειρμός\. Ήχος', i.get('label', ''))}


HOLY = ('2027-04-26', '2027-04-27', '2027-04-28', '2027-04-29', '2027-04-30', '2027-05-01')
BRIGHT = ('2027-05-02', '2027-05-03', '2027-05-04', '2027-05-05', '2027-05-06', '2027-05-07', '2027-05-08', '2027-06-09')
EKPH = {}  # ωδή → η εκφώνηση της μικρής συναπτής (από τη φυλλάδα του Πάσχα)


def endings(day, odes):
    """Το τέλος κάθε ωδής: ο ειρμός ως καταβασία· τη Διακαινήσιμο και στην απόδοση του Πάσχα και «Χριστὸς ἀνέστη» τρις,
    «Ἀναστὰς ὁ Ἰησοῦς» και μικρή συναπτή (Δίπτυχα 2027, σ. 183, 187)."""
    for o, v in odes.items():
        heir = next((i for i in v if i['kind'] == 'hymn' and 'Ειρμός' in i['label']), None)
        if o == 'θ' or not heir:
            continue
        if day in BRIGHT and v[-1].get('label') == 'Ο Ειρμός':
            v.pop()
        if v[-1].get('text') != heir['text']:
            if o == 'η':
                v.append({'kind': 'verse', 'text': 'Αἰνοῦμεν, εὐλογοῦμεν καὶ προσκυνοῦμεν τὸν Κύριον.'})
            v.append({**heir, 'label': 'Καταβασία'})
        if day in BRIGHT:
            v.append({'kind': 'hymn', 'label': 'Του Πάσχα', 'tone': 'πλ. α΄', 'text': 'Χριστὸς ἀνέστη ἐκ νεκρῶν, θανάτῳ θάνατον πατήσας, καὶ τοῖς ἐν τοῖς μνήμασι, ζωὴν χαρισάμενος. (3)', 'book': 'Πεντηκοστάριον', 'role': 'X'})
            v.append({'kind': 'say', 'role': 'X', 'text': 'Ἀναστὰς ὁ Ἰησοῦς ἀπὸ τοῦ τάφου, καθὼς προεῖπεν, ἔδωκεν ἡμῖν τὴν αἰώνιον ζωήν, καὶ μέγα ἔλεος.'})
            lit = copy.deepcopy(LITANY['γ'])
            lit[6]['text'] = EKPH[o]
            v += lit


def clear_old(day, full):
    """Μ. Εβδομάδα και Διακαινήσιμος: οι ωδές και οι καταβασίες που είχε ήδη η εφαρμογή μέσα στο 'psalm-50' και στο 'katavasiai'
    (τις βάζει τώρα η σύνθεση)· το συναξάριο που ήταν ανάμεσά τους μένει, στη θέση του."""
    for p in [p for p in full if p['section'] in ('katavasiai', 'psalm-50')]:
        k = next((k for k, i in enumerate(p['items']) if re.match('Ωδή', i.get('label', ''))), None)
        if k is None:
            continue
        rest = p['items'][k:]
        a = next((n for n, i in enumerate(rest) if i['kind'] == 'read'), None)
        if a is not None:
            b = next((n for n in range(a, len(rest)) if rest[n].get('label', '').startswith('Ωδή')), len(rest))
            full.insert(full.index(p) + 1, {'section': 'synaxarion', 'items': rest[a:b]})
        p['items'] = p['items'][:k]
    full[:] = [p for p in full if p['items']]


def install(day, odes, meso, theta=True):
    """Οι ωδές στη θέση τους: canon-1 (α΄–ς΄), κοντάκιο, συναξάριο, canon-2 (ζ΄–η΄), και η θ΄ μετά την «Τιμιωτέρα»."""
    sunday = D.date.fromisoformat(day).weekday() == 6
    full = DAYS[day]['matins']['full']
    tabs = (DAYS[day].get('menaionApolytikia') or {})
    tabs = [e for e in (tabs.get('matins') if isinstance(tabs, dict) else None) or []]
    owners = [full[e['part']] for e in tabs]
    old = {p['section']: p for p in full}
    meso = full_repeats(meso)
    kont = old['kontakion']['items'] if 'kontakion' in old else take_kontakion(full)
    meso, kont = share_kontakia(day, meso, kont, old['canon-1']['items'] if 'canon-1' in old else [])
    full[:] = [p for p in full if p['section'] not in ('canon-1', 'canon-2', 'kontakion')]
    odes = {o: tidy(v) for o, v in odes.items()}
    if day in HOLY + BRIGHT:
        clear_old(day, full)
        endings(day, odes)
    if day in BRIGHT:
        # Από γ΄ η υπακοή (και, όταν συμψάλλεται άγιος, το κοντάκιο του Πάσχα)· αφ’ ς΄ το κοντάκιο με τον οίκο.
        for p in full:
            k = next((k for k, i in enumerate(p['items']) if i.get('label', '').startswith('Υπακοή')), None)
            if p['section'] != 'canon-1' and k is not None:
                yp = [p['items'].pop(k)]
                g = kont_groups(kont)
                if len(g) > 1:
                    yp.append(g[0][0])
                    kont = [i for x in g[1:] for i in x]
                at = next((n for n, i in enumerate(meso) if i['text'].startswith('Εἰ καὶ ἐν τάφῳ')), -1) if meso else -1
                meso = yp + meso[at + 1:]
                break
        else:  # (δεύτερη εκτέλεση)
            its = old['canon-1']['items']
            k = next(k for k, i in enumerate(its) if i.get('text') == 'Υπακοή')
            meso = its[k + 1:next(n for n in range(k, len(its)) if its[n].get('label', '').startswith('Ωδή δ΄'))]
        full[:] = [p for p in full if p['items']]
    c1 = [x for o in 'αβγ' for x in odes.get(o, [])]
    if c1 and any(odes.get(o) for o in 'δεϛ'):
        if day not in BRIGHT:
            c1 += copy.deepcopy(LITANY['γ'])
        seen = {B.bare(i['text'])[:60] for p in full if p['section'] in ('god-is-the-lord', 'kathismata') for i in p['items'] if i['kind'] == 'hymn'}
        if meso and not all(B.bare(i['text'])[:60] in seen for i in meso if i['kind'] == 'hymn'):
            c1 += [{'kind': 'heading', 'text': 'Υπακοή' if day in BRIGHT else 'Κάθισμα'}] + meso
    c1 += [x for o in 'δεϛ' for x in odes.get(o, [])]
    if c1 and day not in BRIGHT:
        c1 += copy.deepcopy(LITANY['ϛ'])
    c2 = odes.get('ζ', []) + odes.get('η', [])

    def at(*sections):
        return next((k for b in sections for k, p in enumerate(full) if p['section'] == b), None)

    if sunday and at('katavasiai') is not None and at('psalm-50') is not None and at('psalm-50') > at('katavasiai'):
        # Το Ευαγγέλιο (με την εισαγωγή του από το 'katavasiai') και ο Ψαλμός 50 πριν από τους κανόνες (Δίπτυχα §38).
        p7, p8 = full[at('katavasiai')], full[at('psalm-50')]
        g = next((k for k, x in enumerate(p7['items']) if x['kind'] == 'say' and re.match(r'Τοῦ Κυρίου δεηθῶμεν', x['text'])), None)
        if g is not None:
            p8['items'] = p7['items'][g:] + p8['items']
            p7['items'] = p7['items'][:g]
        full.remove(p8)
        full.insert(at('synaxarion', 'katavasiai'), p8)
    full[at('synaxarion', 'katavasiai', 'ninth-ode'):at('synaxarion', 'katavasiai', 'ninth-ode')] = ([{'section': 'canon-1', 'items': c1}] if c1 else []) + ([{'section': 'kontakion', 'items': kont}] if kont else [])
    if c2:
        full.insert(at('katavasiai', 'ninth-ode'), {'section': 'canon-2', 'items': c2})
    th = odes.get('θ')
    if th and theta and any(x['kind'] == 'say' and x['text'].startswith('Τὴν τιμιωτέραν') for x in full[at('ninth-ode')]['items']):
        # (Χωρίς «Τιμιωτέρα», σε εορτές με μεγαλυνάρια: η θ΄ της εφαρμογής είναι ήδη πλήρης.)
        its = full[at('ninth-ode')]['items']
        a = max((k for k, x in enumerate(its) if x['kind'] == 'say' and x['text'].startswith('Τὴν τιμιωτέραν')), default=-1)
        b = next((k for k in range(a + 1, len(its)) if its[k]['kind'] == 'say' or re.search(r'Καταβασία|^Ο Ειρμός\. Ήχος', its[k].get('label', ''))), len(its))
        its[a + 1:b] = th
    if day not in ('2027-04-30', '2027-05-01'):  # (Εκεί το 'ninth-ode' έχει και τα Εγκώμια.)
        for p in full:
            if p['section'] == 'ninth-ode':
                p['items'] = [x for x in p['items'] if x['kind'] != 'hymn' or re.search('Μεγαλυν', x['label']) or tidy([copy.deepcopy(x)])]
    for e, p in zip(tabs, owners):
        e['part'] = next((k for k, q in enumerate(full) if q is p), e['part'])


def strip_items(v, o):
    """Τα items μιας ωδής της φυλλάδας στη μορφή της εφαρμογής."""
    out, first = [], True
    v = [i for i in v if i['kind'] != 'litany' and not (i['kind'] == 'hymn' and i['text'].startswith('Ἄξιόν ἐστιν'))]
    hym = [i for i in v if i['kind'] == 'hymn']
    if not hym:
        return []
    if not hym[0].get('_h'):
        mel = hym[0].get('melody')
        h = heirmos(mel) or next((i['text'] for i in hym if i.get('_h') and i['_n'] == hym[0]['_n']), None)
        if h:
            out.append({'kind': 'hymn', 'label': f'{ode_name(o)}. Ο Ειρμός', 'tone': hym[0]['tone'], 'text': h, 'book': hym[0]['book'], 'role': 'X'})
        else:
            MISSING.append((NOW[0], o, hym[0]['_c'], mel))
            out.append({'kind': 'heading', 'text': f'{ode_name(o)}' + (f'. Ο Ειρμός: «{mel}…»' if mel else '')})
        first = False
    prev = None
    for i in v:
        x = {a: b for a, b in i.items() if not a.startswith('_')}
        if i.get('_h'):
            x['label'] = f'{ode_name(o)}. Ο Ειρμός' if first else 'Ο Ειρμός'
            first = False
        elif i['kind'] == 'hymn' and prev and prev['kind'] == 'verse' and i['label'] in ('Του Τριωδίου', 'Κατανυκτικόν'):
            for a, b in (('Ὁσία', 'Της Οσίας'), ('Ὅσιε', 'Του Οσίου'), ('Ἅγιε', 'Του Αγίου'), ('Ἅγιοι', 'Των Αγίων'), ('Ἀπόστολοι', 'Των Αποστόλων')):
                if prev['text'].startswith(a + ' ') or prev['text'].startswith(a + ','):
                    x['label'] = b
        if x['kind'] == 'verse' and x['text'].startswith('Εὐλογοῦμεν'):
            x['text'] = BLESS
        out.append(x)
        prev = i
    return out


def booklet(name, default, one_name=True, book='Μηναίον'):
    r = B.parse(BOOK[name], default, lambda n: 'Παρακλητική' if n == 'Αναστάσιμον' else book, None, one_name)
    nmax = collections.Counter(max((i['_n'] for i in v if i['kind'] == 'hymn'), default=0) for v in r['odes'].values())
    mode = nmax.most_common(1)[0][0]
    by = collections.defaultdict(collections.Counter)
    for v in r['odes'].values():
        # (Η ακροστιχίδα των ιαμβικών στην α΄ ωδή μετρήθηκε ως κανόνας με ένα τροπάριο.)
        ns = collections.Counter(i['_n'] for i in v if i['kind'] == 'hymn')
        if ns and max(ns) > mode:
            v[:] = [i for i in v if not (i['kind'] == 'hymn' and i['_n'] and ns[i['_n']] == 1)]
        for n, t in {(i['_n'], i['tone']) for i in v if i['kind'] == 'hymn'}:
            by[n][t] += 1
    # Ο ήχος κάθε κανόνα: ο ίδιος σε όλες τις ωδές (τυπογραφικά των φυλλάδων στον ήχο μιας ωδής).
    for v in r['odes'].values():
        for i in v:
            if i['kind'] == 'hymn' and one_name:
                t, c = by[i['_n']].most_common(1)[0]
                if t and c >= len(r['odes']) - 2 or not i['tone']:
                    i['tone'] = t
    return r


SUNDAY = {}


def sunday_octo(tone):
    """Ο αναστάσιμος κανόνας του ήχου, εις δ΄ όπως τον δίνουν οι φυλλάδες: {ωδή: items}."""
    if tone not in SUNDAY:
        for f in sorted(BOOK, reverse=True):
            if 'kyriakh' not in f:
                continue
            r = B.parse(BOOK[f], '—', lambda n: 'Παρακλητική')
            od = {}
            for o, v in r['odes'].items():
                ks = [k for k, i in enumerate(v) if i.get('_n') == 0 and i.get('_c') == 'Αναστάσιμον' and i['tone'] == TN[tone]]
                if len(ks) == 4 and v[ks[0]].get('_h') is True and not any(i.get('_n') for i in v[:ks[-1]]):
                    od[o] = v[:ks[-1] + 1]
            if len(od) == 8:
                SUNDAY[tone] = od
                break
    return SUNDAY[tone]


def ninth_of(day):
    """Η θ΄ ωδή της εορτής από την ημέρα της, χωρίς τα μεγαλυνάρια: [(ειρμός, ήχος, [τροπάρια]), …] ανά κανόνα."""
    out, seen, last = [], set(), None
    for i in next(p for p in DAYS[day]['matins']['full'] if p['section'] == 'ninth-ode')['items']:
        key = B.bare(i.get('text', ''))[:50]
        if i['kind'] != 'hymn' or key in seen or re.search('Καταβασία|Μεγαλυνάρια', i.get('label', '')):
            continue
        seen.add(key)
        if re.match(r'Κανών|Ο Ειρμός|Ωδή', i['label']) and i['label'] != last or not out:
            last = i['label']
            out.append((i['text'], i.get('tone', ''), []))
        else:
            out[-1][2].append(i['text'])
    return out


NOW = ['']
done = collections.OrderedDict()
DEFAULT = {
    '2027-01-20': 'Της Θεοτόκου', '2027-01-30': 'Της Θεοτόκου', '2027-03-06': 'Νεκρώσιμον', '2027-06-19': 'Νεκρώσιμον', '2027-03-13': 'Των Οσίων',
    '2027-04-03': 'Του Αγίου', '2027-04-17': 'Της Θεοτόκου', '2027-05-02': 'Του Πάσχα', '2027-05-05': 'Του Πάσχα', '2027-05-06': 'Του Πάσχα',
    '2027-05-07': 'Του Πάσχα', '2027-06-09': 'Του Πάσχα',
}
# Ημέρες χωρίς φυλλάδα του 2020–21: η φυλλάδα άλλου έτους για την ίδια εορτή.
OTHER = {'2027-03-09': '03-09_agiwn_40', '2027-05-25': '05-25.*g_eyr', '2027-06-24': '06-24_genesion'}


GREAT_CANON = '2027-04-15'


def great_canon(lines, odes):
    """Ο Μέγας Κανών: η θ΄ ωδή μετά την «Τιμιωτέρα», και το όνομα κάθε τροπαρίου από τον στίχο του."""
    a = max(k for k, x in enumerate(lines) if x[0] == 'r' and 'δὴ θ' in x[1] and 'πλ. δ' in x[1])
    b = max(k for k, x in enumerate(lines) if x[1].startswith('Ἀσπόρου συλλήψεως'))
    odes['θ'] = B.parse(lines[a:b + 1], 'Του Τριωδίου', lambda n: 'Τριώδιον', None, False)['odes']['θ']
    odes['θ'][-1].update(_h='end', label='Ο Ειρμός')
    names = (('Ἀπόστολοι', 'Των Αποστόλων'), ('Ὁσία', 'Της Οσίας Μαρίας'), ('Ἅγιε', 'Του Αγίου Ανδρέου'), ('Ἐλέησόν', 'Του Τριωδίου'))
    for v in odes.values():
        for p, i in zip(v, v[1:]):
            if p['kind'] == 'verse' and i['kind'] == 'hymn' and not i.get('_h') and i['label'] not in LABEL_VERSE:
                i['label'] = next((b for a, b in names if p['text'].startswith(a)), i['label'])

PROPAT = '2026-12-13'


def propatoron(odes, meso):
    """Κυριακή των Προπατόρων: μετά τον αναστάσιμο και οι κανόνες της Θεοτόκου (Παρακλητική) και των Τριών Παίδων (Μηναίο),
    και μετά τον αναστάσιμο οίκο το κάθισμα «Ὑμνήσωμεν πιστοί», όπως ψάλθηκαν στην ενορία (13/12/2026)."""
    tone = tone_of(D.date.fromisoformat(PROPAT))
    nfc = lambda f: unicodedata.normalize('NFC', open(os.path.join(ROOT, '.cache/greek-texts', f), encoding='utf-8', errors='replace').read())
    fix = {'ὁραθὲντα': 'ὁραθέντα', 'Ἱεσσαί': 'Ἰεσσαί', 'ἑπτώχευσας': 'ἐπτώχευσας', 'θεοϋπόστατος,σάρξ': 'θεοϋπόστατος, σάρξ', 'λαος ὑπερ': 'λαὸς ὑπερ',
           'Υἱὸν σε ': 'Υἱόν σε ', 'Δανιὴλ σε ': 'Δανιήλ σε ', 'νοός καθ': 'νοὸς καθ', 'πνευματικόν προσ': 'πνευματικὸν προσ', '•': '·'}

    def clean(x):
        for a, b in fix.items():
            x = x.replace(a, b)
        return K.clean(x)
    lines = [x.strip() for x in re.sub(r'\s*\n\s*', '\n', html.unescape(re.sub(r'<[^>]+>', '\n', nfc(f'pages/texts/Och/Tone{tone}Sun.html')))).split('\n')]
    theo, mel, cur, mine = {}, {}, None, False
    for n, x in enumerate(lines):
        ode = re.match(r"ᾨδὴ (.)'(?:, (Κανὼν .*?)\.)?", x)
        if ode:
            mine = ode[2] == 'Κανὼν τῆς Θεοτόκου' if ode[2] else mine
            cur = ode[1].replace('ς', 'ϛ') if mine else None
        elif re.match(r'Κανὼν', x):
            cur, mine = None, 'τῆς Θεοτόκου' in x
        elif re.match(r'Κοντάκιον|ΑΙΝΟΙ|Αἶνοι|Εἰς|Ἐξαποστ|Καταβ', x):
            cur, mine = None, False
        elif cur and x == 'ΤΟ ΑΚΟΥΤΕ':
            mel['Της Θεοτόκου', cur], theo[cur] = B.mono(lines[n - 1]), []
        elif cur in theo:
            theo[cur].append(x)
    # Το εφύμνιο («Εὐλογητὸς εἶ…», «Εὐλογοῦμεν…») ανήκει στο ίδιο τροπάριο.
    theo = {o: [clean(t) for t in re.split(r'(?<=[.;]) (?!Εὐλογ)', ' '.join(v))] for o, v in theo.items()}
    psalmody = nfc('propat/p.txt').split('\n')
    kids, cur = {}, None
    for n, x in enumerate(psalmody):
        m = re.match(r"Κανών α', ᾨδὴ (.)', τῶν Ἁγίων τριῶν Παίδων", x)
        if m or x.startswith('Ὁ Κανὼν τῶν Ἁγίων τριῶν Παίδων'):
            cur, lab = (m[1].replace('ς', 'ϛ') if m else 'α'), 'Των Αγίων Τριών Παίδων'
            kids[cur] = []
        elif re.match(r'Κανών|Ὁ Κανὼν|Καταβασία', x):
            cur = None
        elif x in ('Θεοτοκίον', 'Τριαδικόν'):
            lab = x
        elif cur and x.startswith('«'):
            mel['Των Αγίων Τριών Παίδων', cur] = B.mono(re.split('[,·.]', x[1:])[0])
        elif cur and len(x) > 60 and 'Θεοφάνους' not in x:
            kids[cur].append((lab, clean(x)))
    saints = 'Ἅγιοι τοῦ Θεοῦ, πρεσβεύσατε ὑπὲρ ἡμῶν.'
    hymn = lambda lab, tone, text, book: {'kind': 'hymn', 'label': lab, 'tone': tone, 'text': text, 'book': book, 'role': 'X'}
    for o, v in odes.items():
        at = next(k for k, i in enumerate(v) if i.get('label') == 'Των Προπατόρων') - 1
        add = []
        for t in theo[o]:
            add += [{'kind': 'verse', 'text': THEO}, hymn('Της Θεοτόκου', TN[tone], t, 'Παρακλητική')]
        for lab, t in kids[o]:
            add += [{'kind': 'verse', 'text': LABEL_VERSE.get(lab, saints)}, hymn(lab, 'πλ. δ΄', t, 'Μηναίον')]
        for i in add:
            if (i.get('label'), o) in mel:
                i['melody'] = mel.pop((i['label'], o))
        v[at:at] = add
    k = next(k for k, x in enumerate(psalmody) if x.startswith('Ὑμνήσωμεν πιστοί'))
    meso.append({**hymn('Κάθισμα', 'α΄', K.clean(psalmody[k]), 'Μηναίον'), 'melody': 'Τον τάφον σου Σωτήρ'})


def by_booklet(day, f):
    NOW[0] = day
    d = D.date.fromisoformat(day)
    lent, pent = -70 <= (d - PASCHA).days < 0, 0 <= (d - PASCHA).days <= 56
    default = DEFAULT.get(day) or ('Του Τριωδίου' if lent and day != '2027-03-25' else 'Της εορτής')
    r = booklet(f, default, day != '2027-04-15', 'Μηναίον' if day in OTHER or day == '2027-03-25' else 'Τριώδιον' if lent else 'Πεντηκοστάριον' if pent else 'Μηναίον')
    for o, v in r['odes'].items():
        if day in OTHER:
            keep = [k for k, i in enumerate(v) if i['kind'] == 'hymn' and i['_c'] != 'Του Τριωδίου']
            v[:] = v[:keep[-1] + 1]
        if d.weekday() == 6 and d < PASCHA:
            own = [k for k, i in enumerate(v) if i.get('_n') == 0 and i.get('_c') == 'Αναστάσιμον']
            if own:
                v[:own[-1] + 1] = copy.deepcopy(sunday_octo(tone_of(d))[o])
        # Διακαινήσιμος: η τρίτη επανάληψη του τροπαρίου (μετά το «Και νυν», χωρίς στίχο) δεν ψάλλεται.
        if 0 <= (d - PASCHA).days <= 38:
            k = next((k for k in range(1, len(v)) if v[k - 1]['kind'] == 'bothnow' and v[k]['kind'] == 'hymn'), None)
            while k is not None:
                if k + 1 < len(v) and v[k + 1]['kind'] == 'hymn' and not v[k + 1].get('_h') and 'Ειρμός' not in v[k + 1]['label']:
                    del v[k + 1]
                k = next((j for j in range(k + 1, len(v)) if v[j - 1]['kind'] == 'bothnow' and v[j]['kind'] == 'hymn'), None)
    if day == GREAT_CANON:
        great_canon(BOOK[f], r['odes'])
    odes = {o: strip_items(v, o) for o, v in r['odes'].items()}
    meso = [{a: b for a, b in i.items() if not a.startswith('_')} for i in r['meso'] if i['kind'] != 'litany']
    if day == PROPAT:
        propatoron(odes, meso)
    p9 = next((p for p in DAYS[day]['matins']['full'] if p['section'] == 'ninth-ode'), None)
    n = sum(i['kind'] == 'hymn' for i in odes.get('θ', []))
    head = lambda v: any(i['kind'] == 'heading' for i in v)
    install(day, odes, meso, theta=n >= 3 and not head(odes['θ']) and (len(theta_hymns(p9['items'])) <= n or head(p9['items'])) if p9 else False)
    done[day] = f


def put(day, per_ode, meso, nine=None):
    """Σύνθεση από κανόνες-αντικείμενα: per_ode(ωδή) → λίστα κανόνων."""
    NOW[0] = day
    install(day, {o: compose(per_ode(o), o) for o in 'αβγδεϛζηθ'}, meso)
    done[day] = 'σύνθεση'


def afterfeast(day, f, i, name, verse, feast=None):
    """Μεθέορτα: ο i-οστός κανόνας της εορτής και του Μηναίου (§59)."""
    c = from_booklet(booklet(f, name), i, name, verse)
    if feast:
        h, t, trops = ninth_of(feast)[i]
        c['odes']['θ'] = {'heir': h, 'mel': '', 'tone': t or c['odes']['η']['tone'], 'trops': [(None, None, x, None) for x in trops]}
    cs, meso = menaion(day)
    # (Το Μηναίο τυπώνει και τον κανόνα της εορτής, κάποτε χωρίς τίτλο: τον βάζει ήδη η σύνθεση.)
    own = {B.bare(i['text'])[:30] for v in booklet(f, name)['odes'].values() for i in v if i['kind'] == 'hymn'}
    cs = [x for x in cs if sum(B.bare(t[2])[:30] in own for a in x['odes'].values() for t in a['trops']) < 5]
    put(day, lambda o: [c] + cs, meso)


def ordinary(day, cs):
    """Οι κανόνες της Παρακλητικής πριν από του Μηναίου (§18· Σάββατο με δύο του Μηναίου: ο μαρτυρικός)."""
    d = D.date.fromisoformat(day)
    t, w = tone_of(d), d.weekday()
    n = len(OCTO[t][w])
    if len(cs) >= 2:
        # Σάββατο: ο μαρτυρικός «ἄνευ τοῦ νεκρωσίμου τροπαρίου» (Δίπτυχα 2026, 19/12).
        i = next((i for i, c in enumerate(OCTO[t][w]) if c[0] == 'Μαρτυρικόν'), 0) if w == 5 else 0
        c = from_octo(t, w, i)
        for a in c['odes'].values():
            a['trops'] = [x for x in a['trops'] if w != 5 or x[0] != 'Νεκρώσιμον']
        return [c] + cs[:2]
    return [from_octo(t, w, i) for i in range(min(n, 2))] + cs


def triodia(page, n):
    """Τα τριώδια μιας ημέρας: (ο πλήρης κανόνας του Τριωδίου αν υπάρχει, [α΄ τριώδιο, β΄ τριώδιο])."""
    odes, _ = K.parse(K.orthros(TRI % page, n), 'Του Τριωδίου')
    whole = len(odes) >= 7
    pick = lambda j: {o: [v[j]] for o, v in odes.items() if len(v) > j and (not whole or len(v) >= 3)}
    tri = [from_book(pick(1 if whole else 0), 0, 'Του Τριωδίου', 'Τριώδιον', GOD), from_book(pick(2 if whole else 1), 0, 'Του Τριωδίου', 'Τριώδιον', GOD)]
    return from_book({o: v[:1] for o, v in odes.items()}, 0, 'Του Τριωδίου', 'Τριώδιον', GOD) if whole else None, tri


for days in DAYS.values():
    for svc in days.values():
        for p in (svc.get('full') or []) if isinstance(svc, dict) else []:
            KNOWN += [x['text'] for x in p.get('items', []) if x.get('kind') == 'hymn' and re.search('Ειρμός|Καταβασία', x.get('label', '')) and x.get('text')]
KNOWN.append('Ὅτι ἐποίησέ μοι μεγαλεῖα ὁ Δυνατός, καὶ ἅγιον τὸ Ὄνομα αὐτοῦ, καὶ τὸ ἔλεος αὐτοῦ, εἰς γενεὰν καὶ γενεὰν τοῖς φοβουμένοις αὐτόν.')  # (Μηναίον, 22/4)
OCTO = {t: O.parse(t) for t in range(1, 9)}
KNOWN += [x[3] for days in OCTO.values() for cs in days.values() for c in cs for v in c[2].values() for x in v if x[0] == 'heirmos']

# Το αναστάσιμο κοντάκιο και ο οίκος κάθε ήχου, όπως τα έχει ήδη η εφαρμογή τις Κυριακές.
ANASTASIMA = {}
for day in DAYS:
    for p in (DAYS[day].get('matins') or {}).get('full') or []:
        its = p['items']
        k = next((k for k, i in enumerate(its) if i.get('label') == 'Κοντάκιον Αναστάσιμον'), None) if p['section'] in ('anavathmoi', 'psalm-50', 'kontakion', 'canon-1') else None
        if k is not None:
            e = k + 1
            while e < len(its) and (its[e]['kind'] == 'refrain' or its[e].get('label') == 'Ο Οίκος'):
                e += 1
            ANASTASIMA.setdefault(tone_of(D.date.fromisoformat(day)), copy.deepcopy(its[k:e]))

for o, x in zip('αγδεϛζη', [x[1] for x in BOOK['2021-05-02_kyriakh_pasxa_agioy_gewrgioy'] if re.match('Ὅτι σὸν|Ὅτι σὺ εἶ|Ὅτι ἀγαθὸς|Ὅτι ἡγίασται|Σὺ γὰρ εἶ|Εἴη τὸ|Ὅτι ηὐλ', x[1])]):
    EKPH[o] = x

for days in DAYS.values():
    for p in (days.get('matins') or {}).get('full') or []:
        for i in p['items']:
            if p['section'] == 'katavasiai' and i.get('label', '').startswith('Ωδή θ΄'):  # (τυπογραφικό, 8/6: ο ειρμός της η΄)
                i['label'] = i['label'].replace('Ωδή θ΄', 'Ωδή η΄')
            if i.get('label', '').startswith('Κοντάκον'):  # (τυπογραφικό, Παρασκευή της Διακαινησίμου)
                i['label'] = i['label'].replace('Κοντάκον', 'Κοντάκιον.').replace('. της', '. Της')

# 1. Φυλλάδες
for day in sorted(DAYS):
    if not (DAYS[day].get('matins') or {}).get('full'):
        continue
    if day in OTHER:
        fs = [f for f in sorted(BOOK, reverse=True) if re.match(r'\d{4}-' + OTHER[day], f)]
    else:
        fs = [f for f in sorted(BOOK) if f.startswith(f'{int(day[:4]) - 6}{day[4:]}') and not re.search(r'_sin$|eyxelaion|katanyktikoi', f)]
    fs = [f for f in fs if B.parse(BOOK[f], '—', lambda n: '')['odes']]
    if fs and day != '2027-05-05':
        by_booklet(day, fs[0])

# Τετάρτη της Διακαινησίμου: ο κανόνας του Πάσχα και του Αγίου Αθανασίου, που μετατίθεται από τις 2/5 (Δίπτυχα 2027, σ. 188).
pasxa = from_booklet(booklet('2021-05-05_tetarth_pasxa', 'Του Πάσχα'), 0, 'Του Πάσχα', RES)
for a in pasxa['odes'].values():
    tr = a['trops']
    a['trops'] = [t for k, t in enumerate(tr) if k < 2 or not t[2] == tr[k - 1][2] == tr[k - 2][2]]
athan = from_book(K.menaion('05-02', 'Του Αγίου')[0], 0, 'Του Αγίου')
for a in athan['odes'].values():
    a['tone'] = 'γ΄'
put('2027-05-05', lambda o: [pasxa, athan], [])

# 2. Μεθέορτα χωρίς φυλλάδα
XR, FO, YP = '2020-12-25_xristoygenna', '2021-01-06_agia_8eofaneia', '2021-02-02_ypapanth_toy_kyrioy'
EIS = next(f for f in BOOK if f.startswith('2020-11-25') and not f.endswith('_sin'))
for args in [
    ('2026-11-23', EIS, 1, 'Της εορτής', THEO), ('2026-11-24', EIS, 0, 'Της εορτής', THEO),
    ('2026-12-28', XR, 1, 'Της εορτής', GOD, '2026-12-25'), ('2026-12-29', XR, 0, 'Της εορτής', GOD, '2026-12-25'), ('2026-12-30', XR, 1, 'Της εορτής', GOD, '2026-12-25'),
    ('2027-01-08', FO, 1, 'Της εορτής', GOD, '2027-01-06'), ('2027-01-09', FO, 0, 'Της εορτής', GOD, '2027-01-06'),
    ('2027-01-12', FO, 1, 'Της εορτής', GOD, '2027-01-06'), ('2027-01-13', FO, 0, 'Της εορτής', GOD, '2027-01-06'),
    *[(f'2027-02-0{n}', YP, 0, 'Της εορτής', GOD, '2027-02-02') for n in (3, 4, 5, 6, 8)],
]:
    afterfeast(*args)

# 3. Τριώδιο, καθημερινές
d = D.date(2027, 2, 22)
while d < D.date(2027, 4, 24):
    day = d.isoformat()
    week = (d - D.date(2027, 3, 8)).days // 7
    if day in DAYS and day not in done and d.weekday() != 6:
        cs, meso = ([], []) if day == '2027-04-23' else menaion(day)  # (23/4: του Αγίου Γεωργίου τη Δευτέρα του Πάσχα.)
        if d < D.date(2027, 3, 8):
            o2 = ordinary(day, cs)
            put(day, lambda o: o2, meso)
        else:
            whole, tri = triodia(4 + week, d.weekday())
            inTri = {o for t in tri for o in t['odes']}
            if week == 0:
                o2 = ordinary(day, cs)
                put(day, lambda o: cs + tri if o in inTri else o2[:1] + cs[:1] + [whole] if whole else o2, meso)
            else:
                feast = []
                if day == '2027-03-26':
                    f = next(x for x in BOOK if x.startswith('2021-03-25'))
                    c = from_booklet(booklet(f, 'Της εορτής'), 0, 'Της εορτής', THEO)
                    h, t, trops = ninth_of('2027-03-25')[0]
                    c['odes']['θ'] = {'heir': h, 'mel': '', 'tone': t or c['odes']['η']['tone'], 'trops': [(None, None, x, None) for x in trops]}
                    feast = [c]
                for c in cs:
                    c['plain'] = not feast
                put(day, lambda o: feast + cs + ([whole] if whole else []) + [t for t in tri], meso)
    d += D.timedelta(1)

# 4. Πεντηκοστάριο, καθημερινές
d = D.date(2027, 5, 10)
while d < D.date(2027, 6, 27):
    day = d.isoformat()
    if day in DAYS and day not in done and d.weekday() != 6:
        off = (d - D.date(2027, 5, 9)).days
        odes, _ = K.parse(K.orthros(PEN % (3 + off // 7), off % 7), 'Της εορτής')
        fc = [from_book(odes, i, None, 'Πεντηκοστάριον') for i in range(max(len(v) for v in odes.values()))]
        if day in ('2027-06-23', '2027-06-25'):
            # Ο ιαμβικός της Πεντηκοστής: το βιβλίο τον τυπώνει κομμένο σε στίχους· από τη φυλλάδα ολόκληρος.
            fc = [{**from_booklet(booklet(next(f for f in BOOK if f.startswith('2021-06-21')), 'Της εορτής'), 1, 'Της εορτής', GOD), 'book': 'Πεντηκοστάριον'}]
        cs, meso = menaion(day)
        put(day, lambda o: fc + cs, meso)
    d += D.timedelta(1)

# 5. Οι άλλες καθημερινές: μένουν όπως είναι, χωρίς τις ακροστιχίδες και τα κομμάτια που είχαν περάσει για τροπάρια.
for day in ('2026-11-02', '2026-11-03', '2026-11-19', '2026-12-15'):
    cs, meso = menaion(day)
    for c in cs:
        c['name'] = {'2026-11-02': 'Των Αγίων', '2026-11-03': c['name'].split(' Γε')[0].replace('Μαρτύρων', 'Αγίων')}.get(day, 'Του Αγίου')
        c['verse'] = verse_for(c['name'])
    o2 = ordinary(day, cs) if day == '2026-11-19' else cs
    put(day, lambda o: o2, meso)
for day in DAYS:
    if day in done:
        continue
    for p in (DAYS[day].get('matins') or {}).get('full') or []:
        if p['section'] not in ('canon-1', 'canon-2', 'ninth-ode'):
            continue
        p['items'] = tidy(p['items'])

print(len(done), 'ημέρες· αναστάσιμα κοντάκια:', {t: g[0]['text'][:20] for t, g in sorted(ANASTASIMA.items())})
for m in MISSING:
    print('  ειρμός που λείπει:', *m)
if WRITE:
    json.dump(data, open(TEXTS, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, separators=(',', ':'))
