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


# ── Το ελληνικό Μηναίο του azbyka.ru (.cache/azbyka/ΜΜ-ΗΗ.html, scripts/dcs/azbyka-fetch.sh): οι κανόνες ολόκληροι ──
# (Η άδεια: 8/12/2026, «λογικά για όλα»: ό,τι λείπει από τους κανόνες των φυλλάδων, π.χ. δεύτεροι κανόνες.)
import html as H

SAINT_VERSE = {
    'Του Οσίου': 'Όσιε του Θεού, πρέσβευε υπέρ ημών.',
    'Της Οσίας': 'Οσία του Θεού, πρέσβευε υπέρ ημών.',
    'Των Οσίων': 'Όσιοι του Θεού, πρεσβεύσατε υπέρ ημών.',
    'Του Αγίου': 'Άγιε του Θεού, πρέσβευε υπέρ ημών.',
    'Της Αγίας': 'Αγία του Θεού, πρέσβευε υπέρ ημών.',
    'Των Αγίων': 'Άγιοι του Θεού, πρεσβεύσατε υπέρ ημών.',
}


GREAT_FEASTS = {'09-08', '09-14', '11-21', '12-25', '01-01', '01-06', '02-02', '03-25', '08-06', '08-15'}


def az_tokens(page):
    """Τα κόκκινα (R) και μαύρα (b) κομμάτια της σελίδας, με τη σειρά τους."""
    t = page.replace('<span class="break"> </span>', '¶').replace('pl.', 'πλ.')
    toks, last = [], 0
    for m in re.finditer(r'<span class="color-red">([\s\S]*?)</span>', t):
        for part in re.split(r'¶|\n\s*\n', H.unescape(re.sub(r'<[^>]+>', ' ', t[last:m.start()]))):
            part = re.sub(r'\s+', ' ', part).strip()
            if part:
                toks.append(('b', part))
        r = re.sub(r'\s+', ' ', H.unescape(re.sub(r'<[^>]+>', ' ', m.group(1))).replace('¶', ' ')).strip()
        if r:
            toks.append(('R', r))
        last = m.end()
    return toks


def saint_label(red, day):
    """Η ετικέτα των τροπαρίων του Αγίου: από το κόκκινο του κανόνα, ή (γενικό «τοῦ Ἁγίου») από το απολυτίκιο της ημέρας."""
    r = bare(red)
    if 'οσιασ' in r:
        return 'Της Οσίας'
    if 'οσιων' in r:
        return 'Των Οσίων'
    if 'οσιου' in r:
        return 'Του Οσίου'
    if 'αγιασ' in r or 'μαρτυροσ' in r and 'τησ' in r:
        return 'Της Αγίας'
    if 'αγιων' in r or 'μαρτυρων' in r:
        return 'Των Αγίων'
    for lab in re.findall(r'"label": ?"Απολυτίκιον\.? ([^"]*)', json.dumps(day, ensure_ascii=False)):
        m = re.match(r'(Του Οσίου|Της Οσίας|Των Οσίων|Της Αγίας|Των Αγίων)', lab[:1].upper() + lab[1:])
        if m:
            return m.group(1)
    return 'Του Αγίου'


def az_canon(mmdd, day):
    """Οι ωδές από το azbyka, στη μορφή του canon(): {ωδή: [(είδος, ετικέτα, κείμενο)]}, με τους στίχους της ενορίας.
    None όταν ο κανόνας είναι εορτής (τους στίχους τους δεν τους έχουμε ακούσει) ή δεν βρίσκεται."""
    path = os.path.join(ROOT, '.cache/azbyka', mmdd + '.html')
    if mmdd in GREAT_FEASTS or not os.path.exists(path):
        return None
    toks = az_tokens(open(path, encoding='utf-8').read())
    start = next((i for i, (k, x) in enumerate(toks) if k == 'R' and re.search(r'Κανὼν|Κανών|ᾨδὴ α', x)), None)
    if start is None:
        return None
    odes = collections.defaultdict(list)
    ode, name, kind, skip, tone_now, kath = None, saint_label('', day), None, False, '', None  # (χωρίς επικεφαλίδα κανόνα: του Αγίου της ημέρας)
    for k, x in toks[start:]:
        if k == 'R':
            if re.search(r'Ἐξαποστειλάριον|Εἰς τοὺς Αἴνους|Ἡ Τιμιωτέρα|ΕΞΑΠΟΣΤΕΙΛ', x):
                break
            other = re.search(r'Κάθισμα|Κοντάκιον|Οἶκος|Σ Υ Ν Α Ξ Α Ρ Ι Ο Ν|ΣΥΝΑΞΑΡΙΟΝ|Καταβασία|Στίχοι|Ἐξαποστειλ', x)
            is_canon = not other and (re.search(r'Κανὼν|Κανών|Ἕτερος', x) or ode and re.search(r'Προεόρτιος|τοῦ Ἁγίου|τῆς Ἁγίας|τοῦ Ὁσίου', x))
            if kath is not None:
                if re.search(r"ᾨδὴ ([α-θϚϛς])['΄´]", x):
                    kath = None
                else:
                    if re.search(r'Θεοτοκίον', x):
                        kath['label'] = 'Θεοτοκίον'
                    elif re.search(r'Προεόρτ', x):
                        kath['label'] = 'Προεόρτιον'
                    tm = TONE.search(x)
                    if tm:
                        kath['tone'], kath['melody'] = tm.group(1), x[tm.end():].strip(" .'΄´")
                    elif not re.search(r'Θεοτοκίον|Προεόρτ', x):
                        kath['melody'] = x.strip(" .")
                    continue
            if ode == 'γ' and re.match(r'Κάθισμα', x):
                # Το κάθισμα (μεσώδιο) μετά την γ΄ ωδή και τη συναπτή (ενορία, 8/12/2026: «Πάθη τοῦ σώματος…», Δόξα…).
                kath = {'label': saint_label(x, day), 'tone': '', 'melody': ''}
                continue
            if not is_canon and re.search(r'Κάθισμα|Κοντάκιον|Οἶκος|Σ Υ Ν Α Ξ Α Ρ Ι Ο Ν|ΣΥΝΑΞΑΡΙΟΝ|Καταβασία|Στίχοι', x):
                skip = True
                continue
            m = re.search(r"ᾨδὴ ([α-θϚϛς])['΄´]", x)
            if m:
                ode, skip, kind = m.group(1).replace('ς', 'ϛ').replace('Ϛ', 'ϛ'), False, None
            if is_canon:
                fore = re.search(r'Προεό[ρ]?τ', x)  # (και «Προεότιος», όπως τυπώθηκε στις 8/12)
                if re.search(r'Ἑορτ|ἑορτ|Ἐορτ|Μεθέορτ|Δεσποτ|τοῦ Κυρίου|Ἰαμβικ', x) and not fore:
                    return None
                # (Ο κανόνας της Θεοτόκου πριν από του Αγίου, π.χ. 17/1: δεν τον λέμε στην ενορία.)
                name = 'Προεόρτιον' if fore else '' if re.search(r'τῆς Θεοτόκου|Θεοτόκου', x) else saint_label(x, day)
                skip = False
                continue
            if re.match(r'Ὁ Εἱρμὸς|Ὁ Εἱρμός', x):
                kind = 'heirmos'
                continue
            if re.match(r'Θεοτοκίον|Σταυροθεοτοκίον|Τριαδικόν', x):
                kind = 'theotokion'
                continue
            tone = TONE.search(x)
            if tone:
                tone_now = tone.group(1)
            if tone and ode and name and not any(e[0] == 'heirmos' for e in odes[ode]):
                odes[ode].append(('heirmos', tone.group(1), ''))
            elif not tone and ode and name and odes[ode] and odes[ode][0][0] == 'heirmos' and not odes[ode][0][2]:
                odes[ode][0] = ('heirmos', odes[ode][0][1], x)  # (μόνο η αρχή του ειρμού, π.χ. «Δεῦτε λαοί»)
            continue
        if kath is not None:
            if re.match(r'Δόξα.*Καὶ νῦν', x):
                odes[ode].append(('glorybothnow', '', ''))
            elif re.match(r'Δόξα', x):
                odes[ode].append(('glory!', '', ''))
            elif re.match(r'Καὶ νῦν', x):
                odes[ode].append(('bothnow!', '', ''))
            else:
                odes[ode].append(('kath', json.dumps(kath, ensure_ascii=False), re.sub(r"(?<=\w)'", '᾽', x)))
                kath['melody'] = ''
            continue
        if skip or not ode or not name:
            continue
        text = re.sub(r"(?<=\w)'", '᾽', x.replace('«', '').replace('»', '')).strip()
        if kind == 'heirmos':
            kind = None
            if odes[ode] and odes[ode][0][0] == 'heirmos' and not odes[ode][0][2]:
                odes[ode][0] = ('heirmos', odes[ode][0][1], text)
            elif ode in ('γ', 'ϛ'):
                # Ο ειρμός στο τέλος της γ΄ και της ϛ΄ ωδής: η καταβασία (ενορία, 8/12/2026: «Ἐξήνθησεν ἡ ἔρημος»), και μετά η
                # μικρή συναπτή.
                odes[ode] = [e for e in odes[ode] if e[0] != 'katavasia'] + [('katavasia', tone_now, text)]  # (ο τελευταίος)
            continue
        if kind == 'theotokion':
            kind = None
            odes[ode] += [('verse', '', 'Ὑπεραγία Θεοτόκε, σῶσον ἡμᾶς.'), ('troparion', 'Θεοτοκίον', text)]
            continue
        verse = 'Ὑπεραγία Θεοτόκε, σῶσον ἡμᾶς.' if name == 'Προεόρτιον' else SAINT_VERSE[name]
        odes[ode] += [('verse', '', verse), ('troparion', name, text)]
    c = {o: v for o, v in odes.items() if any(e[0] == 'troparion' for e in v)}
    # Στον τελευταίο κανόνα της ωδής: «Δόξα Πατρί…» πριν από το τελευταίο τροπάριο και «Καὶ νῦν…» πριν από το θεοτοκίο
    # (ενορία, 8/12/2026: «Αἰγυπτίους…», Δόξα, «Τῆς σαρκὸς…», Καὶ νῦν, θεοτοκίο). Στην η΄ ωδή το «Εὐλογοῦμεν» αντί για το «Δόξα».
    for o, v in c.items():
        last = max((i for i, e in enumerate(v) if e[0] == 'troparion' and e[1] != 'Θεοτοκίον'), default=0)
        if last and v[last - 1][0] == 'verse':
            v[last - 1] = ('verse', '', 'Εὐλογοῦμεν Πατέρα, Υἱὸν καὶ Ἅγιον Πνεῦμα, τὸν Κύριον· ὑμνοῦμεν καὶ ὑπερυψοῦμεν αὐτὸν εἰς τοὺς αἰῶνας.') if o == 'η' else ('glory!', '', '')
        t = max((i for i, e in enumerate(v) if e[0] == 'troparion' and e[1] == 'Θεοτοκίον'), default=0)
        if t > last and v[t - 1][0] == 'verse':
            v[t - 1] = ('bothnow!', '', '')
    # (Στη Σαρακοστή το Μηναίο δίνει μόνο ειρμό και θεοτοκίο: όχι από εδώ.)
    full = [o for o, v in c.items() if sum(e[0] == 'troparion' and e[1] != 'Θεοτοκίον' for e in v) >= 2]
    return c if len(c) >= 7 and len(full) == len(c) else None

TONES = {'α': 'α΄', 'β': 'β΄', 'γ': 'γ΄', 'δ': 'δ΄', 'πλ. α': 'πλ. α΄', 'πλ. β': 'πλ. β΄', 'βαρύς': 'βαρύς', 'πλ. δ': 'πλ. δ΄'}
ODE_NAME = {o: o.replace('ϛ', 'ς') + '΄' for o in ODES}


LITANY_END = {
    'γ': 'Ότι συ ει ο Θεός ημών και σοι την δόξαν αναπέμπομεν, τω Πατρί και τω Υιώ και τω αγίω Πνεύματι, νυν και αεί και εις τους αιώνας των αιώνων.',
    'ϛ': 'Συ γαρ ει ο βασιλεύς της ειρήνης και σωτήρ των ψυχών ημών, και σοι την δόξαν αναπέμπομεν, τω Πατρί και τω Υιώ και τω αγίω Πνεύματι, νυν και αεί και εις τους αιώνας των αιώνων.',
}


HEARD_GLORY_TO_GOD = ('Άνθη τερπνά, σήμερον πιστοί', 'Σαλπίσωμεν φαιδρώς')
HEARD_SAINT_VERSE = ('Εκοίμισας, ηδονών',)
HEARD_LITANY_AFTER = ('Εξέλαμψας, εκ Παρθένου νεφέλης',)


def small_litany(end):
    """Η μικρή συναπτή, όπως μετά την θ΄ ωδή στα δεδομένα."""
    return [
        {'kind': 'say', 'role': 'I', 'text': 'Έτι και έτι εν ειρήνη του Κυρίου δεηθώμεν.'},
        {'kind': 'say', 'role': 'X', 'text': 'Κύριε, ελέησον.'},
        {'kind': 'say', 'role': 'I', 'text': 'Αντιλαβού, σώσον, ελέησον και διαφύλαξον ημάς, ο Θεός, τη ση χάριτι.'},
        {'kind': 'say', 'role': 'X', 'text': 'Κύριε, ελέησον.'},
        {'kind': 'say', 'role': 'I', 'text': 'Της παναγίας, αχράντου, υπερευλογημένης, ενδόξου, δεσποίνης ημών Θεοτόκου και αειπαρθένου Μαρίας μετά πάντων των αγίων μνημονεύσαντες, εαυτούς και αλλήλους και πάσαν την ζωήν ημών Χριστώ τω Θεώ παραθώμεθα.'},
        {'kind': 'say', 'role': 'X', 'text': 'Σοι, Κύριε.'},
        {'kind': 'say', 'role': 'I', 'text': end},
        {'kind': 'say', 'role': 'X', 'text': 'Αμήν.'},
    ]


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
        elif kind == 'kath':
            k = json.loads(extra)
            h = {'kind': 'hymn', 'label': k['label'], 'tone': TONES.get(k['tone'], k['tone']), 'text': plain(text), 'book': 'Μηναίον', 'role': 'X'}
            if k['melody']:
                h['melody'] = mono(k['melody'])
            if not any(y.get('text') == 'Κάθισμα' for y in out):
                out.append({'kind': 'heading', 'text': 'Κάθισμα'})
            out.append(h)
        elif kind == 'katavasia':
            out.append({'kind': 'hymn', 'label': 'Ο Ειρμός', 'tone': TONES.get(extra, extra), 'text': plain(text), 'book': 'Μηναίον', 'role': 'X'})
            out += small_litany(LITANY_END[o])
        elif kind in ('glory', 'bothnow', 'glorybothnow'):
            out.append({'kind': kind})
        elif kind in ('glory!', 'bothnow!'):
            out.append({'kind': kind[:-1], 'keep': True})
        elif kind == 'troparion':
            # Χωρίς το «(δίς)» των φυλλάδων της Κυριακής (ο κανόνας εκεί «εἰς δ´» δίπλα στον αναστάσιμο): στην καθημερινή
            # οι επαναλήψεις είναι άλλες (ενορία, 8/12/2026: «Χαράς ημίν» μία φορά).
            text = re.sub(r'\s*\((δίς|δις|τρίς|τρις)\)\s*$', '', text)
            out.append({'kind': 'hymn', 'label': extra or 'Τροπάριον', 'tone': tone, 'text': plain(text), 'book': 'Μηναίον', 'role': 'X'})
    # Ο στίχος πριν από τα προεόρτια τροπάρια: «Υπεραγία Θεοτόκε», όπως στο βιβλίο. Το «Δόξα σοι, ο Θεός ημών» μόνο όπου
    # ακούστηκε (ενορία, 8/12/2026: «Άνθη τερπνά», «Σαλπίσωμεν»· στη δ΄ ωδή και τα δύο «Υπεραγία»).
    for i, x in enumerate(out):
        nxt = out[i + 1] if i + 1 < len(out) else None
        if x['kind'] == 'verse' and nxt and nxt.get('label') == 'Προεόρτιον' and nxt['text'].startswith(HEARD_GLORY_TO_GOD):
            x['text'] = 'Δόξα σοι, ο Θεός ημών, δόξα σοι.'
    # Όπου ακούστηκε ο στίχος του Αγίου αντί για το «Δόξα» του τελευταίου κανόνα (ενορία, 8/12/2026: «Εκοίμισας»).
    for i, x in enumerate(out):
        nxt = out[i + 1] if i + 1 < len(out) else None
        if x['kind'] == 'glory' and x.get('keep') and nxt and nxt.get('text', '').startswith(HEARD_SAINT_VERSE):
            verse = next((y for y in reversed(out[:i]) if y['kind'] == 'verse'), None)
            if verse:
                out[i] = {'kind': 'verse', 'text': verse['text']}
                # (Και τότε πριν από το θεοτοκίο «Υπεραγία Θεοτόκε», όχι «Και νυν»: «Εξέλαμψας».)
                k = next((j for j in range(i + 1, len(out)) if out[j]['kind'] == 'bothnow'), None)
                if k is not None:
                    out[k] = {'kind': 'verse', 'text': 'Υπεραγία Θεοτόκε, σώσον ημάς.'}
    # Το «Δόξα» πριν από τροπάριο (όχι θεοτοκίο): ο στίχος του προηγούμενου τροπαρίου, και το «Δόξα… Και νυν…» μαζί πριν
    # από το θεοτοκίο (ενορία, 8/12/2026: «Ρώμην σοφέ», «Όσιε του Θεού…», «Αποβαλών»).
    for i, x in enumerate(out):
        nxt = out[i + 1] if i + 1 < len(out) else None
        if x['kind'] == 'glory' and not x.get('keep') and nxt and nxt['kind'] == 'hymn' and nxt.get('label') != 'Θεοτοκίον':
            verse = next((y for y in reversed(out[:i]) if y['kind'] == 'verse'), None)
            if verse:
                out[i] = {'kind': 'verse', 'text': verse['text']}
                k = next((j for j in range(i + 1, len(out)) if out[j]['kind'] == 'bothnow'), None)
                if k is not None:
                    out[k] = {'kind': 'glorybothnow'}
    # Πριν από το θεοτοκίο ο στίχος «Υπεραγία Θεοτόκε, σώσον ημάς», όχι «Δόξα… Και νυν…» (ενορία, 8/12/2026).
    for i, x in enumerate(out):
        nxt = out[i + 1] if i + 1 < len(out) else None
        if x['kind'] in ('glory', 'bothnow', 'glorybothnow') and not x.get('keep') and nxt and nxt.get('label') == 'Θεοτοκίον':
            out[i] = {'kind': 'verse', 'text': 'Υπεραγία Θεοτόκε, σώσον ημάς.'}
    # (Ό,τι δεν είναι τροπάριο στο τέλος, π.χ. στίχος χωρίς τροπάριο: όχι.)
    while out and out[-1]['kind'] not in ('hymn', 'say'):
        out.pop()
    # Η μικρή συναπτή και μετά τη δ΄ ωδή όπου ακούστηκε (ενορία, 8/12/2026: μετά το «Εξέλαμψας»· η εκφώνηση προσωρινά της ϛ΄).
    if o == 'δ' and any(x['kind'] == 'hymn' and x['text'].startswith(HEARD_LITANY_AFTER) for x in out):
        out += small_litany(LITANY_END['ϛ'])
    # Η μικρή συναπτή μετά την γ΄ και την ϛ΄ ωδή και όταν το βιβλίο δεν γράφει καταβασία (πριν από το κάθισμα).
    if o in LITANY_END and out and not any(x['kind'] == 'say' for x in out):
        at = next((i for i, x in enumerate(out) if x['kind'] == 'heading' and x.get('text') == 'Κάθισμα'), len(out))
        out[at:at] = small_litany(LITANY_END[o])
    for x in out:
        x.pop('keep', None)
    return out


done = []
for date, day in data['days'].items():
    d = D.date.fromisoformat(date)
    if d.weekday() == 6 or movable(d):
        continue
    full = day.get('matins', {}).get('full')
    if not full or any(p.get('bk', '').startswith('canon') for p in full):
        continue
    az = az_canon(date[5:], day)
    if az and date[5:] in canons:
        # (Τα κείμενα που υπάρχουν και στην προηγούμενη πηγή μένουν όπως ήταν: μόνο τα υπόλοιπα από το azbyka.)
        import difflib
        key = lambda t: bare(t).replace(' ', '')[:40]
        known = []
        for v in canons[date[5:]][1].values():
            for k, _, t in v:
                t = (t if len(t) > 40 else full_heirmos(t) or '') if k == 'heirmos' else t
                if t:
                    known.append((key(t), t))

        def same(t):
            # (Ίδιο τροπάριο με άλλη γραφή, π.χ. «Ἱδρυθεὶς»/«Ἱδρυνθεὶς»: το κείμενο της προηγούμενης πηγής.)
            if not t:
                return t
            best = max(known, key=lambda kt: difflib.SequenceMatcher(None, kt[0], key(t)).ratio(), default=None)
            return best[1] if best and difflib.SequenceMatcher(None, best[0], key(t)).ratio() >= 0.85 else t
        az = {o: [(k, l, same(t)) for k, l, t in v] for o, v in az.items()}
    if az:
        src, c = 'azbyka ' + date[5:], az
    elif date[5:] in canons:
        src, c = canons[date[5:]]
    else:
        continue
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
