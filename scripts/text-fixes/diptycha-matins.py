# Οι Όρθροι όπως τους ορίζουν τα Δίπτυχα 2026 και 2027, ημέρα προς ημέρα. Ξανατρέχει χωρίς διπλοεγγραφές.
#  1. Μεσώδια (μετά τη γ΄ ωδή), όλες οι ημέρες: «Δόξα. Καὶ νῦν» πριν από το θεοτοκίο· ένα θεοτοκίο (Τετάρτη και Παρασκευή το
#     σταυροθεοτοκίο)· από τη Δευτέρα του Θωμά έως την Πεντηκοστή αντί θεοτοκίου το κάθισμα της εορτής (Δίπτυχα 2027, 1 Ιουνίου)·
#     όχι το ίδιο κάθισμα τρεις φορές· όχι οδηγίες των βιβλίων σαν ύμνοι.
#  2. Καθίσματα, κοντάκια, εξαποστειλάρια και αίνοι των ημερών όπου διέφεραν· κανόνες 25/5, 14/6, 16/6 και 24/6/2027.
# Χρήση: python scripts/text-fixes/diptycha-matins.py [--write]   (μετά το parish-sunday.py, πριν από το polytonic_norm.py)
import collections, copy, datetime as D, glob, html, json, os, re, sys, unicodedata

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
TEXTS = os.path.join(ROOT, '.cache/texts.json')
data = json.load(open(TEXTS, encoding='utf-8'))
DAYS = data['days']
done = collections.Counter()
RUBRIC = re.compile(r'Ἰστέον ὅτι|Γίνεται δὲ καὶ αὖθις|Μετὰ ταῦτα ψάλλομεν|Σημείωσις\.')


def bare(s):
    return re.sub(r'[^α-ω]', '', ''.join(c for c in unicodedata.normalize('NFD', (s or '').lower()) if not unicodedata.combining(c)).replace('ς', 'σ'))


def full(day):
    return DAYS[day]['matins']['full']


def part(day, section):
    return next(p['items'] for p in full(day) if p['section'] == section)


def item(day, section, start, **kw):
    """Αντίγραφο του ύμνου μιας άλλης ημέρας από την αρχή του."""
    i = next(i for i in part(day, section) if i['kind'] == 'hymn' and bare(i['text']).startswith(bare(start)))
    i = {**copy.deepcopy(i), **kw}
    return {k: v for k, v in i.items() if v is not None}


def hymn(label, tone, melody, text, book='Μηναίον'):
    out = {'kind': 'hymn', 'label': label, 'tone': tone, 'text': text, 'book': book, 'role': 'X'}
    if melody:
        out['melody'] = melody
    return out


def booklet(pattern, start):
    """Ο ύμνος από φυλλάδα, από την αρχή του έως την κενή γραμμή."""
    for f in sorted(glob.glob(os.path.join(ROOT, '.cache/booklets/keimena', pattern))):
        for p in re.split(r'\n\s*\n', open(f, encoding='utf-8', errors='replace').read()):
            for k, line in enumerate(p.split('\n')):
                if bare(line).startswith(bare(start)):
                    return re.sub(r'\s+', ' ', ' '.join(p.split('\n')[k:])).strip()
    raise SystemExit(f'Δεν βρέθηκε: {start}')


def page(path, start):
    """Ο ύμνος από σελίδα (Μηναίο, Πεντηκοστάριο) από την αρχή του."""
    raw = open(os.path.join(ROOT, '.cache', path), encoding='utf-8', errors='replace').read()
    for p in re.split(r'<[^>]+>', html.unescape(raw)):
        p = re.sub(r'\s+', ' ', p).strip()
        if len(p) > 60 and bare(p).startswith(bare(start)):
            return p
    raise SystemExit(f'Δεν βρέθηκε: {start}')


def replace(day, section, start, *new):
    its = part(day, section)
    k = next((k for k, i in enumerate(its) if i['kind'] == 'hymn' and bare(i['text']).startswith(bare(start))), None)
    if k is None:
        # (Δεύτερη εκτέλεση: το νέο κείμενο υπάρχει ήδη.)
        assert not new or any(bare(i.get('text')) == bare(new[0]['text']) for i in its), (day, section, start)
        return
    its[k:k + 1] = new
    done[day] += 1


def meso_range(its):
    """Θέση των μεσωδίων στο 'canon-1': μετά την αίτηση της γ΄ ωδής έως τη δ΄ (η επικεφαλίδα μαζί)."""
    b = next((k for k, i in enumerate(its) if str(i.get('label')).startswith('Ωδή δ΄') or str(i.get('text')).startswith('Ωδή δ΄')), None)
    if b is None:
        return None
    a = max((k for k in range(b) if its[k]['kind'] == 'say'), default=None)
    return None if a is None else (a + 1, b)


def meso(day):
    its = part(day, 'canon-1')
    a, b = meso_range(its)
    return its[a:b]


def set_meso(day, items, head='Κάθισμα'):
    its = part(day, 'canon-1')
    a, b = meso_range(its)
    new = [{'kind': 'heading', 'text': head}] + items
    if [(i['kind'], i.get('label'), bare(i.get('text'))) for i in its[a:b]] != [(i['kind'], i.get('label'), bare(i.get('text'))) for i in new]:
        its[a:b] = new
        done[day] += 1


GB = {'kind': 'glorybothnow'}
G, N = {'kind': 'glory'}, {'kind': 'bothnow'}
# Το κάθισμα της εορτής αντί θεοτοκίου στις καθημερινές του Πεντηκοσταρίου: (από, έως, ημέρα, βιβλίο, αρχή, όνομα).
FEAST = [
    ('2027-05-10', '2027-05-15', '2027-05-09', 'kathismata', 'Ἰδών μου τὴν πλευράν', 'Της Εορτής'),
    ('2027-05-17', '2027-05-20', '2027-05-16', 'canon-1', 'Τῶν Μαθητῶν σου ὁ χορός', 'Των Μυροφόρων'),
    ('2027-05-22', '2027-05-22', '2027-05-16', 'canon-1', 'Τῶν Μαθητῶν σου ὁ χορός', 'Των Μυροφόρων'),
    ('2027-05-24', '2027-05-24', '2027-05-24', 'kathismata', 'Πάρεσιν εὕραντο', 'Του Παραλύτου'),
    ('2027-05-27', '2027-06-01', '2027-05-26', 'canon-1', 'Τῆς σοφίας τὸ ὕδωρ', 'Της Εορτής'),
    ('2027-06-03', '2027-06-05', '2027-05-30', 'canon-1', 'Ἀγαλλιάσθω οὐρανός', 'Της Σαμαρείτιδος'),
    ('2027-06-07', '2027-06-08', '2027-06-06', 'canon-1', 'Ὁ τῶν ὅλων Δεσπότης', 'Του Τυφλού'),
    ('2027-06-11', '2027-06-17', '2027-06-10', 'canon-1', 'Ἐπιβὰς ἐν νεφέλαις', 'Της Εορτής'),
    ('2027-06-22', '2027-06-23', '2027-06-21', 'canon-1', 'Τὸ πανάγιον Πνεῦμα νῦν', 'Της Εορτής'),
]
SAME = {'2026-12-26', '2026-12-31', '2027-02-03', '2027-03-24', '2027-03-26'}  # «Δόξα. Καὶ νῦν. Τὸ αὐτό.»


def mesodia(day):
    its = part(day, 'canon-1')
    r = meso_range(its)
    if not r or r[0] == r[1]:
        return
    seg = its[r[0]:r[1]]
    old = copy.deepcopy(seg)
    seg = [i for i in seg if i['kind'] != 'verse' and not (i['kind'] == 'hymn' and RUBRIC.match(i['text']))]
    wd = D.date.fromisoformat(day).weekday()
    # Θεοτοκίο ή σταυροθεοτοκίο
    k = next((k for k, i in enumerate(seg) if i.get('melody', '').startswith('Ή Σταυροθεοτοκίον')), None)
    if k is not None:
        if wd in (2, 4) and k and str(seg[k - 1].get('label')).startswith('Θεοτοκίον'):
            seg[k]['label'] = 'Σταυροθεοτοκίον'
            seg[k].pop('melody')
            del seg[k - 1]
        else:
            del seg[k]
    last = seg[-1] if seg else {}
    if re.match('Θεοτοκίον|Σταυροθεοτοκίον', last.get('label', '')) and seg[-2]['kind'] == 'hymn':
        seg.insert(-1, dict(N if any(i['kind'] == 'glory' for i in seg) else GB))
    # Το ίδιο κάθισμα μία φορά και άλλη μία στο «Δόξα. Καὶ νῦν»
    hs = [k for k, i in enumerate(seg) if i['kind'] == 'hymn']
    if len(hs) >= 3 and seg[hs[-2] - 1]['kind'] == 'glorybothnow' and (
            bare(seg[hs[-1]]['text'])[:60] == bare(seg[hs[-2]]['text'])[:60] or day == '2027-06-26'):
        del seg[hs[-1]]
    if day in SAME and not any(i['kind'] in ('glorybothnow', 'bothnow') for i in seg):
        # (Το «(δίς)» της φυλλάδας είναι ακριβώς αυτό: μία φορά, «Δόξα. Καὶ νῦν.» και πάλι το ίδιο.)
        seg[-1]['text'] = re.sub(r'\s*\(δίς\)$', '', seg[-1]['text'])
        seg += [dict(GB), {**copy.deepcopy(seg[-1]), 'label': 'Το αυτό'}]
    for a, b, d, section, start, name in FEAST:
        if a <= day <= b:
            new = item(d, section, start, label=name)
            n = next((k for k, i in enumerate(seg) if i['kind'] in ('glorybothnow', 'bothnow')), None)
            seg = seg[:n] if n is not None else seg
            seg += [dict(N if any(i['kind'] == 'glory' for i in seg) else GB), new]
    if seg != old:
        its[r[0]:r[1]] = seg
        done['μεσώδια'] += 1


def theotokia(day, *new):
    """Τα «Καὶ νῦν» των δύο πρώτων καθισμάτων."""
    its = part(day, 'kathismata')
    for k, n in zip([k for k, i in enumerate(its) if i['kind'] == 'bothnow'], new):
        if bare(its[k + 1]['text']) != bare(n['text']):
            its[k + 1] = n
            done[day] += 1


def first_canon(day, donor, saint, rename=None, sections=('canon-1', 'canon-2', 'ninth-ode')):
    """Στη θέση του α΄ κανόνα της ημέρας (έως τον κανόνα saint) ο α΄ κανόνας της ημέρας donor, με τους ειρμούς του."""
    head = re.compile(r'Ωδή .΄\. Ο Ειρμός$')

    def odes(d, section):
        its = part(d, section)
        return [(i['label'], k) for k, i in enumerate(its) if head.match(str(i.get('label')))]

    def cut(d, section, k, names):
        its = part(d, section)
        n = next(n for n in range(k + 1, len(its)) if its[n].get('label') in names)
        return n - 1 if its[n - 1]['kind'] in ('verse', 'glory') else n
    for section in sections:
        for lab, k in reversed(odes(day, section)):
            src = next(n for m, n in odes(donor, section) if m == lab)
            b = cut(donor, section, src, ('Του Αγίου', 'Των Αγίων', 'Του Οσίου Ονουφρίου'))
            new = copy.deepcopy(part(donor, section)[src:b])
            its = part(day, section)
            if bare(its[k]['text']) == bare(new[0]['text']):
                continue
            its[k:cut(day, section, k, saint) if saint else k + 1] = new
            done[day] += 1


def days():
    plain = lambda d, new: (copy.deepcopy([i for i in part(d, 'kathismata') if i['kind'] != 'say']) + new)
    # 8/11 και 6/12 (Κυριακές): τα αναστάσιμα με τα δικά τους Δόξα και θεοτοκία, και μετά τα δύο καθίσματα του Αγίου.
    for day, src, a, b, c, name in (
            ('2026-11-08', '2027-01-03', 'Τὰ Χερουβίμ', 'Τῶν οὐρανίων ἀρχηγοί', 'Θεοχαρίτωτε', 'Των Ασωμάτων'),
            ('2026-12-06', '2027-01-31', 'Τῶν πιστῶν προΐστασαι', 'Προστάτης θερμότατος', 'Ταχὺ δέξαι', 'Του Αγίου')):
        new = [item(day, 'kathismata', a, label=f'Κάθισμα Γ΄. {name}'), dict(G), item(day, 'kathismata', b, label=name), dict(N), item(day, 'kathismata', c)]
        its = part(day, 'kathismata')
        want = plain(src, new)
        if its != want:
            its[:] = want
            done[day] += 1

    # 19/11 και 28/6: έλειπαν τα μεσώδια.
    P = 'menaion/11-19.html'
    set_meso('2026-11-19', [
        hymn('Του Προφήτου', 'α΄', 'Τον τάφον σου Σωτήρ', page(P, 'Ὁ μέγας Ἀβδιού')), dict(G),
        hymn('Του Μάρτυρος', 'δ΄', 'Ο υψωθείς εν τω Σταυρώ', page(P, 'Ὡς στρατιώτης τοῦ Χριστοῦ ἀκατάπληκτος')), dict(N),
        hymn('Θεοτοκίον', 'δ΄', 'Ο υψωθείς εν τω Σταυρώ', page(P, 'Οὐ σιωπήσομεν ποτὲ Θεοτόκε'))])
    P = 'menaion/06-28.html'
    set_meso('2027-06-28', [
        hymn('Των Αγίων', 'δ΄', 'Ο υψωθείς εν τω Σταυρώ', page(P, 'Τὰς χαμαιζήλους ἡδονάς')), dict(GB),
        hymn('Θεοτοκίον', 'δ΄', 'Ο υψωθείς εν τω Σταυρώ', page(P, 'Τῶν ἀκαθάρτων λογισμῶν μου'))])

    # 22/11
    B = '2020/2020-11-22*.txt'
    theotokia('2026-11-22', item('2026-11-20', 'kathismata', 'Αἰνέσατε παρθένοι', label='Της Εορτής'), item('2026-11-20', 'kathismata', 'Δαυῒδ προοδοποίησον', label='Της Εορτής'))
    dik = hymn('Της Εορτής', 'α΄', 'Τον τάφον σου Σωτήρ', booklet(B, 'Δικαίων ὁ καρπός'))
    set_meso('2026-11-22', [dik, dict(GB), {**dik, 'label': 'Το αυτό'}])
    replace('2026-11-22', 'exaposteilaria', 'Ἣν πάλαι προκατήγγειλε', hymn('Της Εορτής', 'γ΄', 'Εν πνεύματι τω ιερώ', booklet(B, 'Ἡ δάμαλις ἡ ἄμωμος')))
    for day, start in (('2026-11-22', 'Ὁ καθαρώτατος ναός'), ('2026-11-25', 'Ὁ καθαρώτατος ναός'), ('2027-05-25', 'Τὴν ψυχήν μου Κύριε'), ('2027-06-24', 'Ὅτε καταβὰς τὰς γλώσσας')):
        # Μετά την ϛ΄ μόνο το κοντάκιο και ο οίκος του Αγίου (ή τα αναστάσιμα).
        its = part(day, 'kontakion')
        if bare(its[0]['text']).startswith(bare(start)):
            kontakion = its[0]
            n = next(k for k in range(1, len(its)) if str(its[k].get('label')).startswith('Κοντάκιον'))
            del its[:n]
            done[day] += 1
            if day > '2027-05' :
                KONT[day] = {**kontakion, 'role': 'An'}

    # 20/12, 27/12, 3/1, 17/1, 7/2
    B = '2020/2020-12-20*.txt'
    theotokia('2026-12-20', hymn('Προεόρτιον', 'α΄', 'Τον τάφον σου Σωτήρ', booklet(B, 'Ὁ κλίνας οὐρανούς')), item('2026-12-24', 'canon-1', 'Ἀγάλλου ἡ Σιών', label='Προεόρτιον'))
    B = '2020/2020-12-27*.txt'
    theotokia('2026-12-27', hymn('Της Εορτής', 'α΄', 'Του λίθου σφραγισθέντος', booklet(B, 'Ὁ θρόνῳ πυριμόρφῳ')), hymn('Της Εορτής', 'δ΄', 'Κατεπλάγη Ιωσήφ', booklet(B, 'Ὁ ἀχώρητος παντί')))
    M, W = 'Τοις Μαθηταίς συνέλθωμεν', 'Γυναίκες ακουτίσθητε'
    replace('2026-12-27', 'exaposteilaria', 'Στέφανος σοι', hymn('Του Αγίου Στεφάνου', 'β΄', M, booklet(B, 'Ὁ πλήρης θείας χάριτος')))
    replace('2026-12-27', 'exaposteilaria', 'Ἐπεσκέψατο ἡμᾶς', hymn('Της Εορτής', 'β΄', M, booklet(B, 'Ὁ τῷ Πατρὶ καὶ Πνεύματι')))
    replace('2027-01-03', 'exaposteilaria', 'Πῶς ῥεῖθρά σε', hymn('Προεόρτιον', 'γ΄', 'Εν πνεύματι τω ιερώ', booklet('2021/2021-01-03*.txt', 'Τὴν Βηθλεὲμ ἀφέμενοι')))
    replace('2027-01-17', 'exaposteilaria', 'Ἐν σώματι διατελῶν', hymn('Του Οσίου', 'β΄', W, booklet('2021/2021-01-17*.txt', 'Καινὴν ὁδὸν καὶ ἄτριπτον')))
    replace('2027-02-07', 'exaposteilaria', 'Ἐν πνεύματι τῷ ἱερῷ', hymn('Της Εορτής', 'β΄', W, booklet('2021/2021-02-07*.txt', 'Πληρῶν σου τὴν ἀπό')))

    # 7/3: χωρίς το θεοτοκίο ανάμεσα στα μεσώδια του Τριωδίου.
    its = part('2027-03-07', 'canon-1')
    its[:] = [i for i in its if not str(i.get('text')).startswith('Τὸν πάντων ποιητήν')]
    # 3/4
    replace('2027-04-03', 'kathismata', 'Ἀπόστολοι, Μάρτυρες', item('2027-05-17', 'kathismata', 'Σὲ τὸν περιβάλλοντα', label='Κάθισμα Α΄', book=None, melody=None))
    replace('2027-04-03', 'kathismata', 'Μήτηρ ἁγία, ἡ τοῦ ἀφράστου', item('2027-01-31', 'kathismata', 'Πάντα ὑπὲρ ἔννοιαν', label='Θεοτοκίον'))

    # 17/4 (Ακάθιστος): το κάθισμα πριν από τον κανόνα, μία φορά μετά τη γ΄ ωδή, και ο γ΄ ύμνος των αίνων.
    day = '2027-04-17'
    st = item(day, 'canon-1', 'Ὁ μέγας Στρατηγός')
    set_meso(day, [st])
    if not any(p['section'] == 'kathismata' for p in full(day)):
        k = next(k for k, p in enumerate(full(day)) if p['section'] == 'god-is-the-lord')
        full(day).insert(k + 1, {'section': 'kathismata', 'items': [{**st, 'label': 'Κάθισμα Α΄'}, dict(GB), {**st, 'label': 'Το αυτό'}]})
        shift(day, k + 1)
    its = part(day, 'lauds')
    hs = [k for k, i in enumerate(its) if i['kind'] == 'hymn']
    if bare(its[hs[2]]['text']).startswith(bare('Κεκρυμμένον')):
        its[hs[2]] = its[hs[3]]
        its[hs[3]] = {**its[hs[2]], 'text': booklet('2025/2025-04-05*.txt', 'Γαβριὴλ ὁ Ἀρχάγγελος, ἐπὶ σε')}
        done[day] += 1

    # Μεγάλη Δευτέρα–Πέμπτη: το εξαποστειλάριο ως ύμνος με το όνομα και τον ήχο του.
    for day in ('2027-04-26', '2027-04-27', '2027-04-28', '2027-04-29'):
        for i in part(day, 'ninth-ode'):
            if i['kind'] == 'say' and i['text'].startswith('Τὸν νυμφῶνά σου βλέπω'):
                i.update(kind='hymn', label='Εξαποστειλάριον', tone='γ΄', melody='Αυτόμελον', book='Τριώδιον')
                done[day] += 1

    # 9/5: η υπακοή μετά την αίτηση, με το όνομα και τον ήχο της.
    its = part('2027-05-09', 'canon-1')
    k = next(k for k, i in enumerate(its) if str(i.get('text')).startswith('Ὡς ἐν μέσῳ τῶν'))
    if its[k]['label'] != 'Υπακοή':
        hyp = {**its.pop(k), 'label': 'Υπακοή', 'tone': 'πλ. β΄'}
        set_meso('2027-05-09', [hyp], 'Υπακοή')

    # Η υπακοή δεν είναι τροπάριο του κανόνα: τις ημέρες μετά του Θωμά δεν λέγεται μέσα στη γ΄ ωδή.
    for day in ('2027-05-10', '2027-05-11', '2027-05-12', '2027-05-13', '2027-05-14', '2027-05-15'):
        its = part(day, 'canon-1')
        k = next((k for k, i in enumerate(its) if i.get('label') == 'Της εορτής' and i['text'].startswith('Ὡς ἐν μέσῳ τῶν μαθητῶν')), None)
        if k:
            del its[k - 1:k + 1]
            done[day] += 1
    # 25/12 και 25/4 (Κυριακή των Βαΐων): η υπακοή μετά τη γ΄ ωδή, όχι (και) πριν από τον κανόνα.
    for day in ('2026-12-25', '2027-04-25'):
        its = part(day, 'psalm-50')
        n = len(its)
        its[:] = [i for i in its if not str(i.get('label')).startswith('Υπακοή')]
        done[day] += n - len(its)
    set_meso('2027-04-25', [{**hymn('Υπακοή', 'πλ. β΄', None, booklet('2021/2021-04-25*.txt', 'Μετὰ κλάδων ὑμνήσαντες'), 'Τριώδιον'), 'role': 'An'}], 'Υπακοή')

    # 21/5
    its = part('2027-05-21', 'kathismata')
    for n, (start, d, mel) in enumerate((('Πρὸς τὸ μνῆμά σου', '2027-05-19', 'Ευσπλαγχνίας υπάρχουσα'), ('Τὰ μύρα Σωτήρ', '2027-05-20', 'Τα άνω ζητών'))):
        ks = [k for k, i in enumerate(its) if i['kind'] == 'glorybothnow']
        new = item(d, 'kathismata', start, label='Των Μυροφόρων', tone='β΄', melody=mel)
        if bare(its[ks[n + 1] + 1]['text']) != bare(new['text']):
            its[ks[n + 1] + 1] = new
            done['2027-05-21'] += 1
    replace('2027-05-21', 'lauds', 'Μετὰ φόβου ἦλθον', hymn('Των Μυροφόρων', 'β΄', None, booklet('2021/2021-05-21*.txt', 'Μυροφόροι γυναῖκες, τῷ τάφῳ'), 'Πεντηκοστάριον'))

    # 25/5: του Παραλύτου (της προηγούμενης Κυριακής), όχι της Μεσοπεντηκοστής.
    day = '2027-05-25'
    par = item('2027-05-24', 'kathismata', 'Πάρεσιν εὕραντο', label='Του Παραλύτου')
    its = part(day, 'kathismata')
    if any(str(i.get('text')).startswith('Σὲ τὴν μεσιτεύσασαν') for i in its):
        rest = [i for i in its if i['kind'] == 'say']
        its[:] = [item(day, 'kathismata', 'Ἐκ γῆς ἀνατείλασα'), dict(GB), par, item(day, 'kathismata', 'Ἀναδοθεῖσα'), dict(GB), item(day, 'kathismata', 'Ῥῆμα Παράλυτον'),
                  item(day, 'kathismata', 'Ὁ Ἡρῴδης Πρόδρομε'), dict(GB),
                  hymn('Του Παραλύτου', 'δ΄', 'Επεφάνης σήμερον', 'Ὡς Θεὸς καὶ Κύριος ἐξαναστήσας, τὸν ποτὲ Παράλυτον, εἰπὼν τό· Ἆρον τὸν σαυτοῦ κράβατον, Λόγε, διέγειρον '
                       'κἀμέ, ἐν πταίσμασι πολλοῖς κατακείμενον.', 'Πεντηκοστάριον')] + rest
        done[day] += 1
    if day in KONT:
        its = part(day, 'canon-1')
        ep = {**next(i for i in its if str(i.get('text')).startswith('Ἐπεφάνη')), 'label': 'Του Προδρόμου'}
        its[:] = [i for i in its if not str(i.get('text')).startswith('Ἐπεφάνη')]
        set_meso(day, [KONT[day], ep, dict(GB), par])
    first_canon(day, '2027-05-24', ('Του Προδρόμου',))
    its = part(day, 'canon-1')
    its[:] = [i for i in its if not re.match('Τῆς Ἑορτῆς τῆς νομικῆς|Τῆς σοφίας τὸ ὕδωρ', i.get('text') or '')]
    for section in ('canon-1', 'canon-2', 'ninth-ode'):
        for i in part(day, section):
            if i.get('label') == 'Της εορτής':
                i['label'] = 'Του Παραλύτου'

    # 14/6 και 16/6: ο β΄ κανόνας της Αναλήψεως πριν από του Αγίου.
    first_canon('2027-06-14', '2027-06-12', ('Του Προφήτου',))
    if not any(str(i.get('label')).startswith(('Της Αναλήψεως', 'Της εορτής')) for i in part('2027-06-16', 'ninth-ode')):
        first_canon('2027-06-16', '2027-06-12', ('Του Αγίου',), sections=('ninth-ode',))

    # 24/6
    day = '2027-06-24'
    its = part(day, 'kathismata')
    P = 'greek-texts/pages/texts/Pen/p53.html'
    for n, (start, mel) in enumerate((('Ἰδοὺ προφητικαὶ', None), ('Ἡ τοῦ Πνεύματος αἴγλη', None))):
        ks = [k for k, i in enumerate(its) if i['kind'] == 'glorybothnow']
        old = its[ks[n + 1] + 1]
        new = {**old, 'text': page(P, start), **PEN53[n]}
        if bare(old['text']) != bare(new['text']):
            its[ks[n + 1] + 1] = new
            done[day] += 1
    if day in KONT:
        set_meso(day, [KONT[day], item(day, 'canon-1', 'Ὥσπερ ἥλιος φαιδρός', label='Του Προδρόμου'), dict(GB), item('2027-06-21', 'kathismata', 'Ἡ τοῦ Πνεύματος πηγή', label='Της Εορτής')])
    if not any(i.get('label') == 'Του Προδρόμου' for i in part(day, 'canon-2')):
        for section in ('canon-1', 'canon-2', 'ninth-ode'):
            for i in part(day, section):
                if i.get('label') == 'Της εορτής':
                    i['label'] = 'Του Προδρόμου'
        first_canon(day, '2027-06-22', None)
    replace(day, 'lauds', 'Βασιλεῦ οὐράνιε', item('2027-06-21', 'lauds', 'Ἐν τοῖς Προφήταις ἀνήγγειλας', label='Της Εορτής'))


KONT = {}
PEN53 = [{'label': 'Της Εορτής', 'tone': 'α΄', 'melody': 'Τον τάφον σου Σωτήρ', 'book': 'Πεντηκοστάριον'},
         {'label': 'Της Εορτής', 'tone': 'πλ. α΄', 'melody': 'Τον συνάναρχον Λόγον', 'book': 'Πεντηκοστάριον'}]


VERSE = lambda t: {'kind': 'verse', 'text': t}
SAINT, GLORY_GOD = 'Ἅγιε τοῦ Θεοῦ, πρέσβευε ὑπὲρ ἡμῶν.', 'Δόξα σοι, ὁ Θεὸς ἡμῶν, δόξα σοι.'


def at(its, start):
    return next((k for k, i in enumerate(its) if i['kind'] == 'hymn' and bare(i['text']).startswith(bare(start))), None)


def relabel(day, section, start, **kw):
    i = part(day, section)[at(part(day, section), start)]
    if any(i.get(k) != v for k, v in kw.items()):
        i.update(kw)
        done[day] += 1


def ninth():
    """Θ΄ ωδή: ο κανόνας της εορτής ή του Αγίου όπου έλειπε, και τα ονόματα και οι ήχοι όπως στις άλλες ωδές."""
    # Μεθέορτα της Μεσοπεντηκοστής: ο α΄ κανόνας της εορτής πριν από του Αγίου.
    mid = [item('2027-05-26', 'ninth-ode', 'Λίθος ἀχειρότμητος', label='Ωδή θ΄. Ο Ειρμός', tone='δ΄')]
    for start, lab, v in (('Νέαν καὶ καινήν', 'Της εορτής', GLORY_GOD), ('Σύ μου τὸ θνητόν', 'Της εορτής', GLORY_GOD), ('Ὡς ῥίζαν', 'Θεοτοκίον', 'Ὑπεραγία Θεοτόκε, σῶσον ἡμᾶς.')):
        mid += [VERSE(v), item('2027-05-26', 'ninth-ode', start, label=lab, tone='δ΄')]
    for day in ('2027-05-27', '2027-05-28', '2027-05-29', '2027-06-01'):
        its = part(day, 'ninth-ode')
        if at(its, 'Νέαν καὶ καινήν') is None:
            k = next(k for k, i in enumerate(its) if i.get('label') == 'Ωδή θ΄. Ο Ειρμός')
            its[k:k + 1] = copy.deepcopy(mid)
            done[day] += 1
    # 7/2: της Υπαπαντής.
    day, its = '2027-02-07', part('2027-02-07', 'ninth-ode')
    if at(its, 'Τοῖς πρὶν νεογνῶν') is None:
        k = at(its, 'Ναὸς καὶ θρόνος ὤφθης') + 1
        f = lambda start: item('2027-02-02', 'ninth-ode', start, label='Της εορτής', tone='γ΄')
        its[k:k] = [VERSE(GLORY_GOD), f('Τοῖς πρὶν νεογνῶν'), dict(G), f('Ἀπέδωκάς μοι'), dict(N), f('Ἱεροπρεπῶς ἀνθωμολογεῖτο')]
        done[day] += 1
    # 23/11 και 24/11: ο κανόνας του α΄ Αγίου.
    for day, before, verses, name, real, starts in (
            ('2026-11-23', 'Ἴδε λαμπρὰ πανήγυρις', ('Μίαν τρισυπόστατον', 'Ἔχων πρὸς Θεὸν', 'Νέμοις μοι τὴν ἄφθονον'), 'Του Αγίου Αμφιλοχίου', 'Του Αγίου Γρηγορίου', 'Ἀδὰμ μὲν ἀπόγονος'),
            ('2026-11-24', 'Τὸν προορισθέντα', ('Ἰδοὺ σε χοροὶ', 'Ὥριμὸν σε βότρυν', 'Σοφίας καὶ χάριτος', 'Ἡ θεοφεγγὴς'), 'Του Αγίου Κλήμεντος', 'Του Αγίου Πέτρου', 'Φέρεις ἐν ἀγκάλαις')):
        its = part(day, 'ninth-ode')
        if at(its, starts) is None:
            for i in its:
                if i.get('label') == name:
                    i['label'] = real
            k, P, new = at(its, before) - 1, f'menaion/{day[5:]}.html', []
            for v in verses:
                new += [VERSE(SAINT), hymn(name, 'δ΄', None, page(P, v))]
            its[k:k] = new + [VERSE('Ὑπεραγία Θεοτόκε, σῶσον ἡμᾶς.'), hymn('Θεοτοκίον', 'δ΄', None, page(P, starts))]
            done[day] += 1
    # 24/12 και 5/1: το τριώδιο είναι των προεορτίων.
    for day in ('2026-12-24', '2027-01-05'):
        its = part(day, 'ninth-ode')
        for k, i in enumerate(its):
            if i.get('label') == 'Του Αγίου':
                i['label'] = 'Προεόρτιον'
                done[day] += 1
                if its[k - 1].get('text') == SAINT:
                    its[k - 1]['text'] = GLORY_GOD
    tone = None
    for i in part('2027-01-05', 'ninth-ode'):
        if i['kind'] != 'hymn':
            continue
        tone = 'α΄' if i['text'].startswith('Ἀπόῤῥητον') else 'β΄' if i.get('label') == 'Της Οσίας' else 'βαρύς' if i.get('label') in ('Των Αγίων', 'Των Μαρτύρων') else tone
        if tone and not i['label'].startswith('Ο Ειρμός'):
            i['tone'] = tone
        if i['label'] == 'Των Αγίων':
            i['label'] = 'Των Μαρτύρων'
    # 5/1: η γ΄ και η θ΄ ωδή των Μαρτύρων είχαν μπει μέσα στην α΄.
    its = part('2027-01-05', 'canon-1')
    a, b = at(its, 'Τῆς εὐσεβείας καὶ τῆς'), next(k for k, i in enumerate(its) if str(i.get('label')).startswith('Ωδή γ΄'))
    if a < b:
        seg, e = its[a - 1:b], at(its, 'Ὁ Λόγος σαρκωθεὶς ἐκ σοῦ')
        its[e + 1:e + 1] = seg[:at(seg, 'Ἐστερεώθη ἡ καρδία') + 1]
        del its[a - 1:b]
        done['2027-01-05'] += 1
    # Ονόματα.
    relabel('2026-11-24', 'canon-1', 'Πρὸ συλλήψεως Ἁγνή', label='Της Εορτής')
    relabel('2026-12-29', 'canon-1', 'Ἐνθέως εὐφραίνεται', label='Της Εορτής')
    relabel('2027-01-05', 'canon-2', 'Τὸν μόνον εὔσπλαγχνον, προαιώνιον', label='Θεοτοκίον')
    relabel('2027-03-31', 'canon-1', 'Ἰδοὺ αἱ προῤῥήσεις', label='Θεοτοκίον')
    relabel('2027-06-25', 'canon-1', 'Ὁ νεύματι πάντα', label='Θεοτοκίον')
    for day in ('2027-06-12', '2027-06-14', '2027-06-16'):
        relabel(day, 'ninth-ode', 'Ὢ τῶν δωρεῶν', label='Της εορτής')
    # Πεντηκοστή: ο ειρμός της θ΄ ωδής μία φορά.
    for day in ('2027-06-22', '2027-06-24'):
        its = part(day, 'ninth-ode')
        k = next((k for k, i in enumerate(its) if i.get('label') == 'Της εορτής' and i['text'].startswith('Μὴ τῆς φθορᾶς')), None)
        if k:
            del its[k - 1:k + 1]
            done[day] += 1


def tidy():
    """Σε κάθε κομμάτι: «Δόξα. Καὶ νῦν» μαζί όταν ακολουθεί ένας ύμνος· όχι ο ίδιος στίχος ή ο ίδιος ειρμός δύο φορές στη σειρά."""
    for day in DAYS:
        for p in (DAYS[day].get('matins') or {}).get('full', []):
            its, out = p['items'], []
            for i in its:
                q = out[-1] if out else {}
                if i['kind'] == 'bothnow' and q.get('kind') == 'glory':
                    out[-1] = dict(GB)
                elif i['kind'] == q.get('kind') == 'verse' and i['text'] == q['text']:
                    pass
                elif p['section'] == 'ninth-ode' and q.get('label') == 'Ο Ειρμός' and str(i.get('label')).startswith('Ο Ειρμός. ') and bare(i['text']) == bare(q['text']):
                    out[-1] = i
                else:
                    out.append(i)
            if len(out) != len(its):
                p['items'] = out
                done['διπλά'] += 1


def shift(day, at):
    """Οι καρτέλες δείχνουν σε θέση του Όρθρου: +1 μετά από νέο κομμάτι."""
    def walk(o):
        if isinstance(o, dict):
            if isinstance(o.get('part'), int) and o['part'] >= at:
                o['part'] += 1
            for v in o.values():
                walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)
    walk({k: v for k, v in DAYS[day]['matins'].items() if k != 'full'})


def main():
    for day in sorted(DAYS):
        for p in (DAYS[day].get('matins') or {}).get('full', []):
            n = len(p['items'])
            p['items'] = [i for i in p['items'] if not (i['kind'] == 'hymn' and RUBRIC.match(i['text']))]
            done['οδηγίες ως ύμνοι'] += n - len(p['items'])
            for i in p['items']:
                if p['section'] == 'canon-1' and i.get('label') == 'Κάθισμα' and re.match(r'Τὴν ἀπαρχὴν τῶν Ἐθνῶν|Ὅτε τῇ Ἐπιφανείᾳ σου', i['text']):
                    i['label'] = 'Υπακοή'
    days()
    ninth()
    for day in sorted(DAYS):
        if any(p['section'] == 'canon-1' for p in (DAYS[day].get('matins') or {}).get('full', [])):
            mesodia(day)
    tidy()
    print({k: v for k, v in done.items() if v} or 'καμία αλλαγή')
    if '--write' in sys.argv:
        open(TEXTS, 'w', encoding='utf-8', newline='').write(json.dumps(data, ensure_ascii=False, separators=(',', ':')))


main()
