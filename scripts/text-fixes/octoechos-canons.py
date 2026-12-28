# Οι κανόνες της Παρακλητικής στον Όρθρο των καθημερινών, πριν από του Μηναίου.
#
# Τυπικὸν Ἐνοριῶν, τόμ. Α΄ (analogion.gr/typikon/enorion), «Καθημερινή (καὶ Σάββατον μὲ Θεὸς Κύριος)», σ. 59–60:
#   «Κανόνες λέγομεν ἐκ τῆς Παρακλητικῆς καὶ ἐκ τοῦ Μηναίου. Ἂν ἡ ἀκολουθία τοῦ Μηναίου ἔχει ἕναν κανόνα, τότε
#   λέγονται πρῶτα οἱ δύο κανόνες τῆς Παρακλητικῆς, καὶ τελευταῖος τοῦ Ἁγίου ἐκ τοῦ Μηναίου. Ἂν ἡ ἀκολουθία τοῦ Μηναίου
#   ἔχει δύο κανόνας, τότε ἀπὸ Δευτέρα ἕως Παρασκευή, λέγεται μόνον ὁ πρῶτος κανὼν τῆς Παρακλητικῆς, καὶ μετὰ οἱ δύο
#   κανόνες τοῦ Μηναίου. Ἐὰν τύχει Σάββατον, λέγεται ὁ β΄ κανὼν τῆς Παρακλητικῆς (ἤτοι ὁ νεκρώσιμος, ἐνῶ ὁ α΄
#   παραλείπεται)». Ὁ πρῶτος κανὼν μὲ τὸν εἱρμὸν αὐτοῦ, οἱ ἄλλοι ἄνευ εἱρμοῦ.
# Στα προεόρτια και μεθέορτα (σ. 116): «Κανόνες λέγομεν μόνον ἐκ τοῦ Μηναίου». Στους εορταζόμενους Αγίους (Μεγάλη
# Δοξολογία) και στο Τριώδιο/Πεντηκοστάριο: όχι από εδώ. (Ενορία, 10/12/2026: ψάλθηκαν και οι δύο της Παρακλητικής·
# 8/12, προεόρτια: μόνο του Μηναίου.)
# Οι στίχοι των τροπαρίων: «Προψαλλόμενοι Στίχοι τῶν Κανόνων», σ. 161.
#
# Κείμενα: η Οκτώηχος στα ελληνικά του azbyka.ru (.cache/azbyka-books/oktoih-na-grecheskom-jazyke/1–8.html, ήχος α΄–πλ. δ΄).
# Τρέχει μετά το matins-extras.py και πριν από το polytonic_norm.py. Ξανατρέχει χωρίς διπλοεγγραφές.
# Χρήση: python scripts/text-fixes/octoechos-canons.py [--write]
import collections, datetime as D, html as H, json, os, re, sys, unicodedata

ROOT = os.path.join(os.path.dirname(__file__), '../..')
WRITE = '--write' in sys.argv
BOOK = 'Παρακλητική'
ODES = 'αγδεϛζηθ'
ODE_NAME = {o: o.replace('ϛ', 'ς') + '΄' for o in ODES}
TONE_NAMES = ['α΄', 'β΄', 'γ΄', 'δ΄', 'πλ. α΄', 'πλ. β΄', 'βαρύς', 'πλ. δ΄']
DAYS = ['ΔΕΥΤΕΡΑ', 'ΤΡΙΤΗ', 'ΤΕΤΑΡΤΗ', 'ΠΕΜΠΤΗ', 'ΠΑΡΑΣΚΕΥΗ', 'ΣΑΒΒΑΤΟΝ']

THEOTOKOS = 'Ὑπεραγία Θεοτόκε, σῶσον ἡμᾶς.'
GLORY_TO_GOD = 'Δόξα σοι, ὁ Θεὸς ἡμῶν, δόξα σοι.'
MARTYRS = 'Ἅγιοι Μάρτυρες τοῦ Χριστοῦ, πρεσβεύσατε ὑπὲρ ἡμῶν.'
MARTYRS_SAT = 'Πρεσβείαις τῶν Μαρτύρων σου, Χριστὲ ὁ Θεός, ἀνάπαυσον τὰς ψυχὰς τῶν δούλων σου.'
DEPARTED = 'Αἱ ψυχαὶ αὐτῶν ἐν ἀγαθοῖς αὐλισθήσονται.'
TRINITY = 'Ἁγία Τριὰς ὁ Θεός, ἐλέησον καὶ σῶσον ἡμᾶς.'

# Ο κανόνας → (ετικέτα των τροπαρίων, στίχος).
CANONS = [
    (r'Κατανυκτικ', 'Κατανυκτικόν', GLORY_TO_GOD),
    (r'Ἀσωμάτων', 'Των Ασωμάτων', 'Ἀρχάγγελοι τοῦ Θεοῦ, πρεσβεύσατε ὑπὲρ ἡμῶν.'),
    (r'Προδρόμου', 'Του Προδρόμου', 'Προφῆτα καὶ Βαπτιστὰ τοῦ Χριστοῦ, πρέσβευε ὑπὲρ ἡμῶν.'),
    (r'Σταυρώσιμος', 'Σταυρώσιμον', GLORY_TO_GOD),
    (r'Θεοτόκου', 'Της Θεοτόκου', THEOTOKOS),
    (r'Ἀποστόλων', 'Των Αποστόλων', 'Ἀπόστολοι τοῦ Χριστοῦ, πρεσβεύσατε ὑπὲρ ἡμῶν.'),
    (r'Νικολάου', 'Του Αγίου Νικολάου', 'Ἅγιε τοῦ Θεοῦ, πρέσβευε ὑπὲρ ἡμῶν.'),
    (r'πάντας τοὺς Ἁγίους|Ὁσίους', 'Των Αγίων', 'Ἅγιοι τοῦ Θεοῦ, πρεσβεύσατε ὑπὲρ ἡμῶν.'),
    (r'Μάρτυρ', 'Μαρτυρικόν', MARTYRS_SAT),
    (r'Νεκρώσιμος|Κοιμηθέντας', 'Νεκρώσιμον', DEPARTED),
]


def tokens(page):
    """Τα κόκκινα (R) και μαύρα (b) κομμάτια της σελίδας, με τη σειρά τους (όπως το az_tokens του canons.py)."""
    t = page.replace('<span class="break"> </span>', '¶').replace('</p>', '¶')
    toks, last = [], 0
    for m in re.finditer(r'<span class="color-red">([\s\S]*?)</span>', t):
        for part in H.unescape(re.sub(r'<[^>]+>', ' ', t[last:m.start()])).split('¶'):
            part = re.sub(r'\s+', ' ', part).strip()
            if part:
                toks.append(('b', part))
        r = re.sub(r'\s+', ' ', H.unescape(re.sub(r'<[^>]+>', ' ', m.group(1))).replace('¶', ' ')).strip()
        if r:
            toks.append(('R', r))
        last = m.end()
    return toks


def clean(x):
    x = re.sub(r'^Υπ(?=[ὲέ]ρ)', 'Ὑπ', x)  # (τυπογραφικό της πηγής)
    return re.sub(r'(?<=\w)[ˊ\'’](?=\s|$)', '᾽', x).replace('«', '').replace('»', '').strip()


ENDS = re.compile(r'[.;!·]$')


def canon_of(red):
    for rx, label, verse in CANONS:
        if re.search(rx, red, re.I):
            return label, verse
    return None


def parse(tone):
    """{ημέρα (0=Δευτέρα…5=Σάββατο): [(ετικέτα, στίχος, {ωδή: [(είδος, ετικέτα, στίχος, κείμενο)]})]}"""
    page = open(os.path.join(ROOT, f'.cache/azbyka-books/oktoih-na-grecheskom-jazyke/{tone}.html'), encoding='utf-8').read()
    toks = tokens(page)
    out = {}
    starts = [i for i, (k, x) in enumerate(toks) if re.match(r'(%s) .*ΗΧΟΣ' % '|'.join(DAYS), x)]
    for n, s in enumerate(starts):
        day = next(i for i, d in enumerate(DAYS) if toks[s][1].startswith(d))
        end = starts[n + 1] if n + 1 < len(starts) else len(toks)
        sec = toks[s:end]
        # Ο Όρθρος: από τα καθίσματα της στιχολογίας ως το εξαποστειλάριο.
        a = next((i for i, (k, x) in enumerate(sec) if k == 'R' and 'Στιχολογ' in x), None)
        if a is None:
            continue
        canons = collections.OrderedDict()
        cur = ode = None
        kind = None  # ετικέτα του επόμενου τροπαρίου (Θεοτοκίον, Μαρτυρικόν…)
        buf = []
        heirmos = False
        def flush():
            nonlocal heirmos, buf
            if heirmos and buf:
                canons[cur[0]][2][ode].append(('heirmos', '', '', clean(' '.join(buf))))
            heirmos, buf = False, []

        for k, x in sec[a:]:
            if k == 'R':
                flush()
                if re.search(r'Ἐξαποστειλάρ|Φωταγωγικ|Ἀπόστιχα|Εἰς τοὺς Αἴνους|^Στίχ|^Στιχ', x) and canons:
                    break
                c = re.search(r'^[Κκ]αν[ὼώ]ν|^Ἕτερος', x) and canon_of(x)
                m = re.search(r'ᾨδὴ ([α-θϚϛς])', x)
                if c:
                    # (Σάββατο: «εἰς πάντας τοὺς Ἁγίους» στην α΄ ωδή, «εἰς Μάρτυρας» στις άλλες: ο ίδιος κανόνας.)
                    key = 'Μαρτυρικόν' if c[0] == 'Των Αγίων' else c[0]
                    canons.setdefault(key, (c[0], c[1], collections.defaultdict(list)))
                    cur = (key, *canons[key][:2])
                if m:
                    ode = m.group(1).replace('ς', 'ϛ').replace('Ϛ', 'ϛ')
                    kind = None
                elif c:
                    ode = None  # (η ακροστιχίδα του κανόνα, ως την α΄ ωδή)
                if c or m:
                    continue
                if re.match(r'Ὁ Εἱρμ', x):
                    heirmos, buf = True, []
                elif re.search(r'Σταυροθεοτοκίον|Θεοτοκίον', x):
                    kind = ('Θεοτοκίον', THEOTOKOS)
                elif re.search(r'Τριαδικ', x):
                    kind = ('Τριαδικόν', TRINITY)
                elif re.search(r'Μαρτυρικ', x):
                    kind = ('Μαρτυρικόν', MARTYRS_SAT if day == 5 else MARTYRS)
                elif re.search(r'Νεκρώσιμ', x):
                    kind = ('Νεκρώσιμον', DEPARTED)
                elif cur and ode and not re.match(r'Ἦχος|Ἕτερ|Ποίημα|ποίημα', x) and not canons[cur[0]][2][ode]:
                    # Η αρχή του ειρμού άλλου κανόνα («Χριστὸς γεννᾶται»): ο κανόνας ψάλλεται στο μέλος του.
                    canons[cur[0]][2][ode].append(('melody', '', '', clean(x)))
                continue
            if not cur or not ode or re.match(r'(Δόξα|Καὶ νῦν)\W*$|Δόξα\.\.\.|Καὶ νῦν\.\.\.', x):
                continue
            odes = canons[cur[0]][2]
            if heirmos:
                # Ο ειρμός σε στίχους (σύντομες γραμμές) ή ολόκληρος σε μία.
                if len(x) < 60 or not buf:
                    buf.append(x)
                    if len(x) >= 60:
                        flush()
                    continue
                flush()
            label, verse = kind or cur[1:]
            # (Τροπάριο σε περισσότερες γραμμές: ως την τελεία.)
            if odes[ode] and odes[ode][-1][0] == 'open':
                _, l, v, t = odes[ode].pop()
                label, verse, x = l, v, t + ' ' + x
            odes[ode].append(('troparion' if ENDS.search(x) else 'open', label, verse, clean(x)))
            if kind and kind[0] == 'Θεοτοκίον':
                kind = None
        flush()
        if canons:
            out[day] = list(canons.values())
    return out


def pascha(y):
    a, b, c = y % 4, y % 7, y % 19
    d = (19 * c + 15) % 30
    e = (2 * a + 4 * b - d + 34) % 7
    month, day = divmod(d + e + 114, 31)
    return D.date(y, month, day + 1) + D.timedelta(days=13)


def week_tone(d):
    """Ο ήχος της εβδομάδας (1–8), όπως το toneOfWeek: από την Κυριακή του Θωμά (ήχος α΄)· None στο Τριώδιο/Πεντηκοστάριο."""
    p = pascha(d.year)
    if p - D.timedelta(days=70) <= d <= p + D.timedelta(days=56):
        return None
    if d < p:
        p = pascha(d.year - 1)
    n = (d - p).days // 7
    return (n - 1) % 8 + 1


def ode_anchor(items, o):
    """Η θέση του ειρμού της ωδής του Μηναίου («Ωδή α΄. Ο Ειρμός») σε μια ενότητα."""
    for i, x in enumerate(items):
        if x.get('label', '').startswith(f'Ωδή {ODE_NAME[o]}') or x.get('kind') == 'heading' and x.get('text', '').startswith(f'Ωδή {ODE_NAME[o]}'):
            return i
    return None


def bare(s):
    s = unicodedata.normalize('NFD', s)
    return re.sub(r'[^α-ω]', '', ''.join(c for c in s if not unicodedata.combining(c)).lower().replace('ς', 'σ'))


HEIRMOI = collections.Counter()


def full_heirmos(incipit):
    """Ο ειρμός ολόκληρος από την αρχή του («Χριστὸς γεννᾶται»): ο συχνότερος από όσους ξέρουμε."""
    key = bare(incipit)
    best = [(n, t) for t, n in HEIRMOI.items() if len(key) >= 6 and bare(t).startswith(key)]
    return max(best)[1] if best else None


def octoechos_items(o, canons, tone, skip=()):
    out = []
    for n, (_, _, odes) in enumerate(canons):
        for kind, label, verse, text in odes.get(o, []):
            if kind in ('heirmos', 'melody'):
                if n == 0:
                    full = text if kind == 'heirmos' else full_heirmos(text)
                    if full:
                        out.append({'kind': 'hymn', 'label': f'Ωδή {ODE_NAME[o]}. Ο Ειρμός', 'tone': tone, 'text': full, 'book': BOOK, 'role': 'X'})
                    else:
                        out.append({'kind': 'heading', 'text': f'Ωδή {ODE_NAME[o]}. Ο Ειρμός: «{text}…»'})
                continue
            # (Τροπάριο με κομμένη αρχή στην πηγή, π.χ. «ίων οἱ Ἀθλοφόροι…»: όχι, δεν συμπληρώνουμε κείμενο.)
            if kind != 'troparion' or not text[:1].isupper() or label in skip:
                continue
            out.append({'kind': 'verse', 'text': verse})
            out.append({'kind': 'hymn', 'label': label, 'tone': tone, 'text': text, 'book': BOOK, 'role': 'X'})
    return out


SAINT = 'Ἅγιε τοῦ Θεοῦ, πρέσβευε ὑπὲρ ἡμῶν.'
TONE_OF = {'α': 'α΄', 'β': 'β΄', 'γ': 'γ΄', 'δ': 'δ΄', 'πλ. α': 'πλ. α΄', 'πλ. β': 'πλ. β΄', 'βαρύς': 'βαρύς', 'πλ. δ': 'πλ. δ΄'}


def menaion_odes(mmdd, canon_rx):
    """Ένας κανόνας του Μηναίου (azbyka, .cache/azbyka/ΜΜ-ΗΗ.html): ({ωδή: [(είδος, κείμενο)]}, ήχος)·
    είδος: heirmos, trop, triad (μετά το «Δόξα»), theo."""
    toks = tokens(open(os.path.join(ROOT, '.cache/azbyka', mmdd + '.html'), encoding='utf-8').read())
    odes, on, ode, kind, tone = collections.defaultdict(list), False, None, None, ''
    for k, x in toks:
        if k == 'R':
            if re.search(r'Ἐξαποστειλάρ|Εἰς τοὺς Αἴνους', x):
                break
            if re.search(r'Κανὼν|Κανών', x):
                on = bool(re.search(canon_rx, x))
            elif re.search(r'Κάθισμα|Κοντάκιον|Οἶκος|Συναξάρ|Καταβασ', x):
                on = False
            m = re.search(r"ᾨδὴ ([α-θςϛ])", x)
            if m:
                ode, kind = m.group(1).replace('ς', 'ϛ'), None
            t = re.search(r"Ἦχος (πλ\. [α-δ]|βαρύς|[α-δ])", x)
            if on and t and not tone:
                tone = TONE_OF[t.group(1)]
            if re.match(r'Ὁ Εἱρμ', x):
                kind = 'heirmos' if on and ode and not odes[ode] else 'skip'
            elif re.search(r'Θεοτοκίον', x):
                kind = 'theo'
            elif re.search(r'Τριαδικ', x):
                kind = 'triad'
            continue
        if not on or not ode:
            continue
        if x.startswith('Δόξα'):
            kind = 'triad'
            continue
        if x.startswith('Καὶ νῦν'):
            continue
        if kind != 'skip':
            odes[ode].append((kind or 'trop', clean(x)))
        kind = None
    return odes, tone


def moved_saint(d):
    """ΤΜΕ, 20ή Δεκεμβρίου §2–3 (Δίπτυχα 2026, 19/12): όταν η 20/12 είναι Κυριακή, η ακολουθία του Αγίου Ιγνατίου
    προψάλλεται το Σάββατο 19/12· από τον κανόνα του «τὰ 3 πρῶτα τροπάρια καὶ εὐθὺς τὸ θεοτοκίον»."""
    if (d.month, d.day) == (12, 19) and D.date(d.year, 12, 20).weekday() == 6:
        return menaion_odes('12-20', r'τοῦ Ἁγίου')
    return None


def moved_items(o, moved):
    odes, tone = moved
    v = odes.get(o, [])
    out = []
    for kind, text in [e for e in v if e[0] == 'trop'][:3] + [e for e in v if e[0] == 'theo'][:1]:
        out.append({'kind': 'verse', 'text': THEOTOKOS if kind == 'theo' else SAINT})
        out.append({'kind': 'hymn', 'label': 'Θεοτοκίον' if kind == 'theo' else 'Του Αγίου', 'tone': tone, 'text': text, 'book': 'Μηναίον', 'role': 'X'})
    return out


def last_canon_items(o, odes, tone):
    """Οι ωδές του τελευταίου κανόνα (του Μηναίου): «Δόξα» πριν από το τελευταίο τροπάριο (στην η΄ το «Εὐλογοῦμεν»)
    και «Καὶ νῦν» πριν από το θεοτοκίο, όπως στο canons.py."""
    v = [e for e in odes.get(o, []) if e[0] in ('trop', 'theo')]
    out = []
    last = max((i for i, e in enumerate(v) if e[0] == 'trop'), default=-1)
    for i, (kind, text) in enumerate(v):
        if kind == 'theo':
            out.append({'kind': 'bothnow'})
        elif i == last:
            out.append({'kind': 'verse', 'text': 'Εὐλογοῦμεν Πατέρα, Υἱὸν καὶ Ἅγιον Πνεῦμα, τὸν Κύριον· ὑμνοῦμεν καὶ ὑπερυψοῦμεν αὐτὸν εἰς τοὺς αἰῶνας.'} if o == 'η' else {'kind': 'glory'})
        else:
            out.append({'kind': 'verse', 'text': SAINT})
        out.append({'kind': 'hymn', 'label': 'Θεοτοκίον' if kind == 'theo' else 'Του Αγίου', 'tone': tone, 'text': text, 'book': 'Μηναίον', 'role': 'X'})
    return out


if __name__ == '__main__':
    BOOKS = {t: parse(t) for t in range(1, 9)}
    if '--dump' in sys.argv:
        for t, days in BOOKS.items():
            for d, cs in days.items():
                print(TONE_NAMES[t - 1], DAYS[d], [(c[0], {o: sum(k == 'troparion' for k, *_ in v) for o, v in c[2].items()}, sum(k == 'heirmos' for v in c[2].values() for k, *_ in v)) for c in cs])
        sys.exit()

    TEXTS = os.path.join(ROOT, '.cache/texts.json')
    data = json.load(open(TEXTS, encoding='utf-8'))
    for days in BOOKS.values():
        for cs in days.values():
            for c in cs:
                for v in c[2].values():
                    HEIRMOI.update(t for k, _, _, t in v if k == 'heirmos')
    for day in data['days'].values():
        for svc in day.values():
            for p in (svc.get('full') or []) if isinstance(svc, dict) else []:
                HEIRMOI.update(x['text'] for x in p.get('items', []) if x.get('kind') == 'hymn' and 'Ειρμός' in x.get('label', '') and x.get('text'))
    done, skipped = [], collections.Counter()
    for date, day in data['days'].items():
        d = D.date.fromisoformat(date)
        tone = week_tone(d)
        full = day.get('matins', {}).get('full') or []
        blocks = {p.get('section'): p for p in full}
        if d.weekday() == 6 or tone is None or 'canon-1' not in blocks:
            continue
        hymns = [x for p in full for x in p['items'] if x.get('kind') == 'hymn']
        if any(x.get('book') == BOOK for x in hymns):
            skipped['ήδη'] += 1
            continue
        # Προεόρτια/μεθέορτα και εορταζόμενοι Άγιοι (Μεγάλη Δοξολογία): μόνο του Μηναίου.
        canon_labels = {x.get('label') for p in full if p.get('section', '').startswith('canon') for x in p['items']}
        if canon_labels & {'Προεόρτιον', 'Μεθέορτον', 'Της Εορτής'}:
            skipped['προεόρτια/μεθέορτα'] += 1
            continue
        # Η Δοξολογία χύμα («Σοὶ δόξα πρέπει…»), όχι η Μεγάλη, και κανόνες Αγίου (όχι Δεσποτικής εορτής).
        dox = next((x.get('text', '') for x in blocks.get('doxology', {}).get('items', []) if x.get('text')), '')
        if not bare(dox).startswith('σοιδοξαπρεπει'):
            skipped['Μεγάλη Δοξολογία'] += 1
            continue
        # (Ή όταν το ίδιο το Μηναίο γράφει «Μεγάλη Δοξολογία», π.χ. 17/12 με τον Άγιο Διονύσιο και τρεις κανόνες.)
        page = os.path.join(ROOT, '.cache/azbyka', date[5:] + '.html')
        if os.path.exists(page) and any(k == 'R' and re.search(r'Μεγάλη Δοξολογία|Δοξολογία μεγάλη', x) for k, x in tokens(open(page, encoding='utf-8').read())):
            skipped['Μεγάλη Δοξολογία (Μηναίο)'] += 1
            continue
        if not any(re.match(r'(Του|Της|Των) ', l or '') for l in canon_labels):
            skipped['όχι κανόνας Αγίου'] += 1
            continue
        god = ' '.join(x.get('text', '') for x in blocks.get('god-is-the-lord', {}).get('items', []))
        if 'Ἀλληλούϊα' in god or 'Αλληλούια' in god:
            skipped['Αλληλούια'] += 1
            continue
        # Πόσους κανόνες έχει το Μηναίο: τα θεοτοκία της α΄ ωδής.
        c1 = blocks['canon-1']['items']
        a = ode_anchor(c1, 'α')
        g = ode_anchor(c1, 'γ')
        if a is None or g is None:
            skipped['χωρίς ωδή α΄/γ΄'] += 1
            continue
        menaion = max(1, sum(x.get('label') == 'Θεοτοκίον' for x in c1[a:g]))
        moved = moved_saint(d)
        if moved:
            menaion += 1
        oct_ = BOOKS[tone].get(d.weekday())
        if not oct_ or len(oct_) < 2:
            skipped['χωρίς Παρακλητική'] += 1
            continue
        # Με δύο κανόνες του Μηναίου ο πρώτος της Παρακλητικής· το Σάββατο ο μαρτυρικός «ἄνευ τοῦ νεκρωσίμου
        # τροπαρίου» (Δίπτυχα 2026, 19/12).
        canons = oct_[:2] if menaion == 1 else [next((c for c in oct_ if c[0] == 'Μαρτυρικόν'), oct_[0]) if d.weekday() == 5 else oct_[0]]
        skip = ('Νεκρώσιμον',) if d.weekday() == 5 and menaion > 1 else ()
        tname = TONE_NAMES[tone - 1]
        # Οι ωδές ζ΄–η΄ που λείπουν (19/12/2026: χωρίς το «Αἰνοῦμεν»): από το Μηναίο, μετά το Συναξάριο.
        if 'canon-2' not in blocks and 'katavasiai' not in blocks and 'synaxarion' in blocks:
            mo, mt = menaion_odes(date[5:], r'.')
            if mo.get('ζ') and mo.get('η'):
                heirmos = next((t for k, t in mo['η'] if k == 'heirmos'), None)
                items = []
                for o in 'ζη':
                    items += [{'kind': 'hymn', 'label': f'Ωδή {ODE_NAME[o]}. Ο Ειρμός', 'tone': mt, 'text': next(t for k, t in mo[o] if k == 'heirmos'), 'book': 'Μηναίον', 'role': 'X'}]
                    items += last_canon_items(o, mo, mt)
                i6 = full.index(blocks['synaxarion'])
                full[i6 + 1:i6 + 1] = [{'section': 'canon-2', 'items': items}, {'section': 'katavasiai', 'items': [
                    {'kind': 'verse', 'text': 'Αἰνοῦμεν, εὐλογοῦμεν καὶ προσκυνοῦμεν τὸν Κύριον.'},
                    {'kind': 'hymn', 'label': f'Ωδή η΄. Ο Ειρμός. Ήχος {mt}', 'text': heirmos, 'book': 'Μηναίον', 'role': 'X'}]}]
                blocks = {p.get('section'): p for p in full}
        n = 0
        for section, odes in (('canon-1', 'αγδεϛ'), ('canon-2', 'ζη'), ('ninth-ode', 'θ')):
            p = blocks.get(section)
            if not p:
                continue
            for o in odes:
                i = ode_anchor(p['items'], o)
                if i is None:
                    continue
                new = octoechos_items(o, canons, tname, skip) + (moved_items(o, moved) if moved else [])
                if not new:
                    continue
                # Ο ειρμός του Μηναίου δεν λέγεται (ο πρώτος κανόνας με τον ειρμό του, οι άλλοι χωρίς).
                p['items'][i:i + 1] = new
                n += 1
        if n:
            done.append((date, tname, [c[0] for c in canons], n))
    for x in done:
        print(*x)
    print('Ημέρες:', len(done), dict(skipped))
    if WRITE:
        json.dump(data, open(TEXTS, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
