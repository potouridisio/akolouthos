# Ο εορτάσιμος Όρθρος της 17/12 (Προφήτης Δανιήλ, Τρεις Παίδες, Άγιος Διονύσιος Αιγίνης), όπως τον έχει το ελληνικό
# Μηναίο (.cache/menaion/12-17.html) με «Μεγάλη Δοξολογία». Ο Εσπερινός είναι ήδη Μέγας (menaion-fixes.cjs) και η
# πηγή του 2026 έχει «Όρθρο–Λειτουργία του Αγίου Διονυσίου». Η σειρά, όπως στους άλλους εορτάσιμους Ιεράρχες (12/12):
#  - Θεὸς Κύριος: απολυτίκια Προφήτου β΄ και Αγίου α΄ (όπως στον Εσπερινό), Και νυν «Τοῦ Γαβριὴλ» (α΄)·
#  - καθίσματα του Μηναίου (α΄ «Τὸν τάφον σου Σωτήρ», δ΄ «Ὁ ὑψωθεὶς»)· αναβαθμοί, προκείμενον «Τὸ στόμα μου»,
#    Εωθινό Ευαγγέλιο Λουκ. 11:47–12:1 (το Ευαγγέλιο του Μηναίου στις 17/12: «Εἰς τὸν Ὄρθρον»), ν΄, «Ταῖς τοῦ
#    Ἱεράρχου», ιδιόμελο «Ἀγάλλεται σήμερον»·
#  - οι τρεις κανόνες (υπάρχουν ήδη): ο του Αγίου σε ήχο α΄, χωρίς την ακροστιχίδα, πριν από τις μικρές συναπτές· όχι οι
#    ειρμοί-καταβασίες των Παίδων· καταβασίαι «Χριστὸς γεννᾶται»·
#  - κοντάκιο και οίκος του Αγίου μετά των Παίδων· εξαποστειλάρια Προφήτου, Αγίου και προεόρτιο·
#  - Αίνοι: τα 4 στιχηρά του Αγίου (δ΄ «Ὡς γενναῖον»), Δόξα «Ἑορτὴν χαρμόσυνον», Και νυν «Βηθλεὲμ ἑτοιμάζου»·
#  - Μεγάλη Δοξολογία και το απολυτίκιο.
# Τρέχει μετά το octoechos-canons.py και πριν από το polytonic_norm.py. Ξανατρέχει χωρίς διπλά (σημάδι: το κομμάτι anavathmoi).
# Χρήση: python scripts/text-fixes/menaion-matins.py [--write]
import copy
import importlib.util
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', '..')
TEXTS = os.path.join(ROOT, '.cache/texts.json')
WRITE = '--write' in sys.argv

spec = importlib.util.spec_from_file_location('octoechos_canons', os.path.join(HERE, 'octoechos-canons.py'))
oc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(oc)
bare = oc.bare

data = json.load(open(TEXTS, encoding='utf-8'))
days = data['days']


def part(full, section):
    return next((p for p in full if p['section'] == section), None)


def find(text_start, svc='matins'):
    """Ένα στοιχείο του texts.json (από οποιαδήποτε ημέρα) που αρχίζει έτσι."""
    k = bare(text_start)
    for day in days.values():
        for p in (day.get(svc) or {}).get('full') or []:
            for x in p['items']:
                if bare(x.get('text') or '').startswith(k):
                    return copy.deepcopy(x)
    raise SystemExit('Δεν βρέθηκε: ' + text_start)


TOKS = oc.tokens(open(os.path.join(ROOT, '.cache/menaion/12-17.html'), encoding='utf-8').read())


def menaion(start, fix=()):
    k = bare(start)
    for kind, x in TOKS:
        if kind == 'b' and bare(x).startswith(k):
            x = oc.clean(x)
            for a, b in fix:
                x = x.replace(a, b)
            return re.sub(r'\s+(?=[,.·;])', '', x)
    raise SystemExit('Δεν βρέθηκε στο Μηναίο: ' + start)


def hymn(text, label, tone, melody=None, book='Μηναίον'):
    x = {'kind': 'hymn', 'label': label, 'tone': tone}
    if melody:
        x['melody'] = melody
    x.update({'book': book, 'role': 'X', 'text': text})
    return x


G, N, GN = {'kind': 'glory'}, {'kind': 'bothnow'}, {'kind': 'glorybothnow'}
SAINT_VERSE = 'Ἅγιε τοῦ Θεοῦ, πρέσβευε ὑπὲρ ἡμῶν.'

# Ο κανόνας του Αγίου (Κανὼν γ΄, ἦχος α΄): τα κείμενά του, για να διορθωθεί ο ήχος.
SAINT_CANON, cur = set(), False
for kind, x in TOKS:
    if kind == 'R' and x.startswith('Κανών'):
        cur = 'τοῦ Ἁγίου' in x
    elif kind == 'R' and x.startswith(('Κάθισμα', 'Κοντάκιον', 'Ἐξαποστειλάριον', 'Σ Υ Ν')):
        cur = False
    elif kind == 'b' and cur:
        SAINT_CANON.add(bare(x)[:40])
# Η ωδή α΄ του Αγίου (δεν έχει «Κανών γ΄» πριν από αυτήν στη σελίδα).
for s in ('Νοός μου τὴν ζόφωσιν', 'Ἰδοὺ συνευφραίνονται', 'Κλεινῶν γεννητόρων', 'Οἱ Μάγοι σκοπούμενοι'):
    SAINT_CANON.add(bare(menaion(s))[:40])


def is_ektenia(x):
    return x.get('kind') == 'say'


def fix_canon(items):
    """Ο κανόνας του Αγίου σε ήχο α΄, πριν από τη συναπτή· χωρίς ακροστιχίδα και ειρμούς-καταβασίες."""
    out = []
    i = 0
    while i < len(items):
        x = items[i]
        t = bare(x.get('text') or '')
        # η ακροστιχίδα («Τρεῖς Παῖδας ὑμνῶ, Δανιήλ τε τὸν μέγαν.») με τον στίχο της
        if x.get('kind') == 'hymn' and t.startswith(bare('Τρεῖς Παῖδας ὑμνῶ, Δανιήλ')):
            if out and out[-1].get('kind') == 'verse':
                out.pop()
            i += 1
            continue
        # ο ειρμός στο τέλος της ωδής των Παίδων (καταβασία των καθημερινών)
        if x.get('kind') == 'hymn' and (x.get('label') or '').startswith('Ο Ειρμός'):
            i += 1
            continue
        if x.get('kind') == 'hymn' and t[:40] in SAINT_CANON:
            x['tone'] = 'α΄'
        out.append(x)
        i += 1
    # συναπτή που ακολουθείται από τροπάρια του Αγίου: πάει μετά από αυτά
    res, i = [], 0
    while i < len(out):
        if is_ektenia(out[i]) and (i == 0 or not is_ektenia(out[i - 1])):
            j = i
            while j < len(out) and is_ektenia(out[j]):
                j += 1
            k = j
            while k < len(out) and out[k].get('kind') in ('verse', 'hymn', 'glory', 'bothnow') and not (out[k].get('label') or '').startswith(('Ωδή', 'Ο Ειρμός')) and not (out[k].get('kind') == 'hymn' and out[k].get('melody')):
                if out[k].get('kind') == 'hymn' and bare(out[k]['text'])[:40] not in SAINT_CANON:
                    break
                k += 1
            if k > j:
                res += out[j:k] + out[i:j]
                i = k
                continue
        res.append(out[i])
        i += 1
    return res


done = []
for date, day in days.items():
    if not date.endswith('-12-17'):
        continue
    full = day['matins']['full']
    if part(full, 'anavathmoi'):
        continue
    ref = days[date[:4] + '-12-12']['matins']['full']  # ο εορτάσιμος Ιεράρχης του ίδιου μήνα, για τα σταθερά

    # Θεὸς Κύριος
    b02 = part(full, 'god-is-the-lord')['items']
    first = next(i for i, x in enumerate(b02) if x.get('kind') == 'hymn')
    last = max(i for i, x in enumerate(b02) if x.get('kind') == 'hymn')
    vesp = [x for p in day['vespers']['full'] for x in p['items'] if x.get('kind') == 'hymn']
    ap1 = copy.deepcopy(next(x for x in vesp if bare(x['text']).startswith(bare('Μεγάλα τὰ τῆς πίστεως'))))
    ap2 = copy.deepcopy(next(x for x in vesp if bare(x['text']).startswith(bare('Τῆς Ζακύνθου τὸν γόνον'))))
    th = copy.deepcopy(next(x for x in vesp if bare(x['text']).startswith(bare('Τοῦ Γαβριὴλ φθεγξαμένου'))))
    b02[first:last + 1] = [ap1, G, ap2, N, th]
    b02[:] = [x for x in b02 if x.get('kind') != 'kathisma']  # (όχι στιχολογία, όπως στις άλλες εορτές)

    # Καθίσματα
    ektenia2 = copy.deepcopy(part(ref, 'kathismata')['items'][13:])
    assert ektenia2[0]['text'].startswith('Ἔτι καὶ ἔτι') and ektenia2[-1]['text'] == 'Ἀμήν.'
    part(full, 'kathismata')['items'] = [
        hymn(menaion('Ἀγάπης τῷ δεσμῷ'), 'Κάθισμα Α΄', 'α΄', 'Τον τάφον σου Σωτήρ'),
        G, hymn(menaion('Οὐκ ἔγνω τὸν Θεόν'), 'Δοξαστικόν', 'α΄', 'Τον τάφον σου Σωτήρ'),
        N, hymn(menaion('Μεγάλως ὁ Θεός'), 'Θεοτοκίον', 'α΄', 'Τον τάφον σου Σωτήρ'),
        hymn(menaion('Προσενεχθεὶς ἀπὸ παιδὸς'), 'Κάθισμα Β΄', 'δ΄', 'Ο υψωθείς εν τω Σταυρώ'),
        G, hymn(menaion('Οἱ τῶν Στροφάδων'), 'Δοξαστικόν', 'δ΄', 'Ο υψωθείς εν τω Σταυρώ'),
        N, hymn(menaion('Ὁ δι᾽ ἀγάπην πατρικῆς'), 'Θεοτοκίον', 'δ΄', 'Ο υψωθείς εν τω Σταυρώ'),
    ] + ektenia2

    # Αναβαθμοί, προκείμενον (όπως τη 12/12: «Τὸ στόμα μου»)
    b05 = {'section': 'anavathmoi', 'items': copy.deepcopy(part(ref, 'anavathmoi')['items'])}
    assert bare(b05['items'][7]['text']).startswith(bare('Τὸ στόμα μου λαλήσει'))
    full.insert(full.index(part(full, 'kathismata')) + 1, b05)

    # Ευαγγέλιο, ν΄, ιδιόμελο
    b08 = copy.deepcopy(part(ref, 'psalm-50')['items'])
    reads = days[date[:4] + '-11-05']['liturgy']['readings']
    h = next(i for i, x in enumerate(reads) if x.get('text') == 'Λουκ. 11:47 – 54, 12:1')
    b08[0]['text'] = 'Ἐκ τοῦ κατὰ Λουκᾶν ἁγίου Εὐαγγελίου τὸ ἀνάγνωσμα.'
    b08[3] = copy.deepcopy(reads[h])
    b08[4]['text'] = reads[h + 1]['text']
    assert b08[13]['label'].startswith('Ιδιόμελον')
    b08[13]['text'] = menaion('Ἀγάλλεται σήμερον ἡ Ἐκκλησία')
    part(full, 'psalm-50')['items'] = b08

    # Κανόνες
    for section in ('canon-1', 'canon-2', 'ninth-ode'):
        part(full, section)['items'] = fix_canon(part(full, section)['items'])
    c1 = part(full, 'canon-1')['items']
    k = next(i for i, x in enumerate(c1) if x.get('kind') == 'heading' and x.get('text') == 'Κάθισμα')
    c1[k + 1]['label'] = 'Του Προφήτου'
    c1[k + 2]['label'] = 'Του Αγίου'
    c1[k + 4]['label'] = 'Των τριών Παίδων'
    c1[k + 4].pop('melody', None)
    # Καταβασίαι «Χριστὸς γεννᾶται» (όπως 12/12), στην ωδή θ΄ στη θέση του «Ἄξιόν ἐστιν»
    part(full, 'katavasiai')['items'] = copy.deepcopy(part(ref, 'katavasiai')['items'])
    b09 = part(full, 'ninth-ode')['items']
    ax = next(i for i, x in enumerate(b09) if (x.get('text') or '').startswith('Ἄξιόν ἐστιν'))
    b09[ax] = copy.deepcopy(next(x for x in part(ref, 'ninth-ode')['items'] if 'Καταβασία' in (x.get('label') or '')))
    # Μεγαλυνάριο: ως την ωδή θ΄ λέγεται «Τὴν τιμιωτέραν» (όπως 12/12, χωρίς τον τελευταίο στίχο εκεί)

    # Κοντάκιο και οίκος του Αγίου
    k8 = part(full, 'kontakion')['items']
    ref_k = 'Τὸ κοινὸν κλέος, νῦν Διονύσιον.'
    k8 += [
        hymn(menaion('Ἑορτάζει σήμερον, τῶν Ζακυνθίων'), 'Κοντάκιον του Αγίου', 'γ΄', 'Η Παρθένος σήμερον'),
        {'kind': 'refrain', 'role': 'X', 'source': 'ephymnion', 'text': ref_k},
        hymn(menaion('Σιγησάτωσαν, ἤδη σιγησάτωσαν'), 'Ο Οίκος', 'γ΄', 'Η Παρθένος σήμερον'),
        {'kind': 'refrain', 'role': 'X', 'source': 'ephymnion', 'text': ref_k},
    ]
    assert all(bare(x['text']).endswith(bare(ref_k)) for x in k8[-4::2])

    # Εξαποστειλάρια
    b10 = part(full, 'exaposteilaria')['items']
    b10[1:] = [
        hymn(menaion('Ἡ Ζάκυνθος καὶ Αἴγινα'), 'Του Αγίου', 'β΄', 'Γυναίκες ακουτίσθητε'),
        hymn(menaion('Ἡ Οἰκουμένη χόρευε', fix=[('μέτ᾽', 'μετ᾽')]), 'Προεόρτιον', 'β΄', 'Γυναίκες ακουτίσθητε'),
    ]

    # Αίνοι
    b11 = copy.deepcopy(part(ref, 'lauds')['items'])
    st = [i for i, x in enumerate(b11) if x.get('kind') == 'hymn']
    assert len(st) == 6
    for i, s in zip(st[:4], ('Κατὰ χρέος συνέλθωμεν', 'Θησαυρὸς ὃν κεκτήμεθα', 'Τῆς Αἰγίνης τὸ ποίμνιον', 'Ἐντολῶν τοῦ Κυρίου σου')):
        b11[i] = hymn(menaion(s, fix=[('ἐλαμπρυνας', 'ἐλάμπρυνας'), ('Θησαυρὸς ὂν', 'Θησαυρὸς ὃν')]), 'Στιχηρά. Του Αγίου', 'δ΄', 'Ως γενναίον εν Μάρτυσι')
    # Δόξα: όπως στα απόστιχα της σελίδας (καθαρότερο από το πρώτο, με τα ίδια λόγια)
    dox = [oc.clean(x) for kind, x in TOKS if kind == 'b' and bare(x).startswith(bare('Ἑορτὴν χαρμόσυνον'))][-1]
    dox = dox.replace('τόν θαυματουργὸν', 'τὸν θαυματουργὸν').replace('θαυμαστός Κύριος', 'θαυμαστὸς Κύριος')
    b11[st[4]] = hymn(dox, 'Δοξαστικόν', 'πλ. δ΄')
    b11[st[5]] = hymn(find('Βηθλεὲμ ἑτοιμάζου, εὐτρεπιζέσθω', 'vespers')['text'], 'Προεόρτιον', 'πλ. δ΄')
    part(full, 'lauds')['items'] = b11

    # Μεγάλη Δοξολογία και το απολυτίκιο
    b12 = copy.deepcopy(part(ref, 'doxology')['items'])
    assert b12[-1]['label'] == 'Απολυτίκιον'
    b12[-1] = copy.deepcopy(ap1)
    part(full, 'doxology')['items'] = b12
    done.append(date)

print('Εορτάσιμος Όρθρος:', ', '.join(done) or '—')
if WRITE and done:
    with open(TEXTS, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
