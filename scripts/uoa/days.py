# Τρίτο στάδιο (πρώτη μορφή): οι ακολουθίες κάθε ημέρας της εφαρμογής από τη φυλλάδα της ίδιας ημέρας ενός έτους με
# το ίδιο ημερολόγιο (ίδια ημέρα της 1ης Ιανουαρίου, ίδιο δίσεκτο, ίδιο Πάσχα· και ίδιο Πάσχα του προηγούμενου έτους
# πριν από το Τριώδιο, όπου από αυτό εξαρτώνται οι ήχοι και τα Ευαγγέλια των Κυριακών), π.χ. 2015 ≡ 2026, 2021 ≡ 2027.
# Γράφει το src/data/uoa/days.json: {ημερομηνία: {file, vespers?, matins?, liturgy?}}, κάθε ακολουθία λίστα ενοτήτων
# [τίτλος, [[είδος, κείμενο], …]] (είδη: r οδηγία/ετικέτα, p κείμενο).
# Χρήση: python scripts/uoa/days.py 2026-11-01 2027-06-30
import collections, datetime as D, json, os, re, sys, unicodedata
from fixed import Fixed

ROOT = os.path.join(os.path.dirname(__file__), '../..')


def pascha(y):
    """Ορθόδοξο Πάσχα (Ιουλιανός υπολογισμός, σε Γρηγοριανή ημερομηνία)."""
    a, b, c = y % 4, y % 7, y % 19
    d = (19 * c + 15) % 30
    e = (2 * a + 4 * b - d + 34) % 7
    month, day = divmod(d + e + 114, 31)
    return D.date(y, month, day + 1) + D.timedelta(days=13)


def same_calendar(y, z, before_triodion):
    if D.date(y, 1, 1).weekday() != D.date(z, 1, 1).weekday():
        return False
    if (y % 4 == 0) != (z % 4 == 0):
        return False
    if (pascha(y).month, pascha(y).day) != (pascha(z).month, pascha(z).day):
        return False
    if before_triodion and (pascha(y - 1).month, pascha(y - 1).day) != (pascha(z - 1).month, pascha(z - 1).day):
        return False
    return True


def bare(w):
    """Χωρίς τόνους και πνεύματα, κεφαλαία (για σύγκριση λέξεων)."""
    w = unicodedata.normalize('NFD', w)
    return ''.join(c for c in w if not unicodedata.combining(c)).upper()


VOWELS = re.compile(r'(αι|ει|οι|υι|ου|αυ|ευ|ηυ|[αεηιουωϊϋ])')


def mono(s):
    """Πολυτονικό → μονοτονικό (όπως το src/lib/mono.ts)."""
    x = unicodedata.normalize('NFD', s)
    x = re.sub('[̓̔ͅ]', '', x)
    x = re.sub('[̀͂]', '́', x)
    x = unicodedata.normalize('NFC', x).replace('´', '΄').replace('᾿', '᾽')

    def word(m):
        w = m.group(0)
        b = unicodedata.normalize('NFC', re.sub('[̀́͂]', '', unicodedata.normalize('NFD', w)))
        if len(VOWELS.findall(re.sub('[^α-ωϊϋΐΰ]', '', b.lower()))) == 1 and w.lower() not in ('ή', 'πού', 'πώς'):
            return b
        return w
    return re.sub(r'[^\W\d_]+', word, x)


def lexicon(docs):
    """Για κάθε λέξη (κεφαλαία χωρίς τόνους) η γραφή της στα κείμενα: η συχνότερη, με κεφαλαίο αρχικό μόνο αν στο μέσο
    της πρότασης γράφεται συνήθως έτσι (κύρια ονόματα: Θεός, Κύριος, Πάσχα)."""
    c = collections.defaultdict(collections.Counter)  # στα κείμενα (ύμνοι, αναγνώσματα): κεφαλαίο = κύριο όνομα
    r = collections.defaultdict(collections.Counter)  # στις οδηγίες: μόνο για τον τονισμό
    for x in docs:
        for s in x['services']:
            for sec in s['sections']:
                for b in sec['items']:
                    if b['t'] == 'r':
                        for w in re.findall(r'[^\W\d_]+', b['x']):
                            if w != w.upper():
                                r[bare(w)][w.lower()] += 1
                        continue
                    prev = '.'
                    for m in re.finditer(r'[^\W\d_]+|[.;·!«»:]', b['x']):
                        w = m.group(0)
                        if not w[0].isalpha():
                            prev = w
                            continue
                        if w != w.upper() and prev not in '.;·!«:':
                            c[bare(w)][w] += 1
                        prev = w

    def best(v):
        lower = sum(n for w, n in v.items() if w[0] == w[0].lower())
        upper = sum(v.values()) - lower
        pool = [(n, w) for w, n in v.items() if (w[0] != w[0].lower()) == (upper > lower)]
        return max(pool)[1]
    out = {k: v.most_common(1)[0][0] for k, v in r.items()}
    out.update({k: best(v) for k, v in c.items()})
    return out


def title_case(t, lex):
    """«ΚΟΝΤΑΚΙΟΝ, ΟΙΚΟΣ, ΣΥΝΑΞΑΡΙΟΝ» → «Κοντάκιον, οίκος, συναξάριον» (μονοτονικό, η γραφή από τα κείμενα)."""
    t = t.translate(str.maketrans('ABEZHIKMNOPTYX', 'ΑΒΕΖΗΙΚΜΝΟΡΤΥΧ'))
    if t != t.upper():
        return mono(t)
    first = [True]

    def word(m):
        w = m.group(0)
        after_quote = m.start() > 0 and t[m.start() - 1] == '«'
        if re.fullmatch(r'[Α-ΩΪΫ]{1,3}', w) and m.end() < len(t) and t[m.end()] in "´΄'":
            return w  # αριθμός (Α´, ΙΒ´)
        out = lex.get(bare(w), w.lower())
        if first[0] or after_quote:
            out = out[:1].upper() + out[1:]
            first[0] = False
        return out
    return mono(re.sub(r'[^\W\d_]+', word, t))


def compact(sections, lex):
    return [[title_case(s['title'], lex), [[b['t'], b['x']] for b in s['items']]] for s in sections]


if __name__ == '__main__':
    start, end = (D.date.fromisoformat(x) for x in sys.argv[1:3])
    docs = json.load(open(os.path.join(ROOT, '.cache/uoa/services.json'), encoding='utf-8'))
    lex = lexicon(docs)
    fixed = Fixed(docs)
    by = {}
    for x in docs:
        if x['date']:
            by.setdefault(x['date'], []).append(x)
    out = {}
    evening = {}
    day = start
    def build(found, day, evening_ok=True):
        """Οι ακολουθίες της ημέρας από τις φυλλάδες της (και ο Εσπερινός του απογεύματος για την επομένη)."""
        entry = {'file': [x['file'] for x in found]}
        for x in found:
            after_matins = False
            for s in x['services']:
                # οι μνήμες: η πρώτη παράγραφος της αρχής που δεν είναι η ημερομηνία
                if s['id'] == 'head' and 'memory' not in entry:
                    texts = [b['x'] for sec in s['sections'] for b in sec['items'] if b['t'] == 'p']
                    memo = next((t for t in texts if not re.fullmatch(r'([Α-ΩΪΫ]+ )?\d+ [Α-ΩΪΫ]+ \d{4}', t)), None)
                    if memo:
                        entry['memory'] = memo
                sid = 'matins' if s['id'] == 'matins-gospel' else s['id']
                if sid == 'vespers' and after_matins:
                    # ο Εσπερινός του απογεύματος (μετά τον Όρθρο και τη Λειτουργία): της επομένης ημέρας
                    if evening_ok:
                        evening.setdefault((day + D.timedelta(days=1)).isoformat(), (x['file'], compact(fixed.service('vespers', s['sections'], False), lex)))
                    continue
                if sid in ('matins', 'liturgy'):
                    after_matins = True
                if sid in ('vespers', 'matins', 'liturgy'):
                    secs = fixed.service(s['id'], s['sections'], day.weekday() == 6)
                    entry.setdefault(sid, []).extend(compact(secs, lex))
        return entry if any(k in entry for k in ('vespers', 'matins', 'liturgy')) else None

    def movable(d):
        """Από το Τριώδιο ως την Κυριακή των Αγίων Πάντων."""
        p = pascha(d.year)
        return p - D.timedelta(days=70) <= d <= p + D.timedelta(days=56)

    # φυλλάδες που ισχύουν μόνο σε ορισμένη ημέρα της εβδομάδας (Σάββατο/Κυριακή πριν ή μετά από εορτή, Ώρες, παραμονές)
    WEEKDAY_BOUND = re.compile(r'kyriakh|sabbaton|wrai|paramonh|_pro_|_meta_')
    years = sorted({int(k[:4]) for k in by}, reverse=True)
    day = start
    while day <= end:
        before = day < pascha(day.year) - D.timedelta(days=70)
        entry = None
        # 1. η ίδια ημέρα έτους με το ίδιο ημερολόγιο
        for z in years:
            if not same_calendar(day.year, z, before):
                continue
            try:
                found = by.get(day.replace(year=z).isoformat())
            except ValueError:
                continue
            if found and (entry := build(found, day)):
                break
        # 2. καθημερινή εκτός Τριωδίου και Πεντηκοσταρίου: η ίδια ημερομηνία άλλου έτους, όταν ήταν επίσης καθημερινή
        #    (η ακολουθία του Μηναίου), από φυλλάδα που δεν δένεται με ημέρα της εβδομάδας
        if not entry and day.weekday() != 6 and not movable(day):
            for z in years:
                try:
                    other = day.replace(year=z)
                except ValueError:
                    continue
                if other.weekday() == 6 or movable(other):
                    continue
                found = [x for x in by.get(other.isoformat(), []) if not WEEKDAY_BOUND.search(x['file']) or other.weekday() == day.weekday()]
                if found and (entry := build(found, day, evening_ok=False)):
                    break
        if entry:
            out[day.isoformat()] = entry
        day += D.timedelta(days=1)
    for d, (f, secs) in evening.items():
        if D.date.fromisoformat(d) > end:
            continue
        entry = out.setdefault(d, {'file': []})
        if 'vespers' not in entry:
            entry['vespers'] = secs
            entry['file'].append(f)
    out = dict(sorted(out.items()))
    os.makedirs(os.path.join(ROOT, 'src/data/uoa'), exist_ok=True)
    json.dump(out, open(os.path.join(ROOT, 'src/data/uoa/days.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    print(len(out), 'ημέρες')
