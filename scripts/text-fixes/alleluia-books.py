# Τα αλληλουιάρια των 39 ημερών που δεν έβγαλε το alleluia.py (γράφει κατευθείαν στο texts.json· ξανατρέχει χωρίς διπλοεγγραφές).
# Ποιο λέγεται κάθε ημέρα:
#   - απλή Τετάρτη: «Ἀνάστηθι, Κύριε» (Ἀπόστολος, Προκείμενα και Αλληλουιάρια των καθημερινών)·
#   - Κυριακή με Απόστολο εορτής (8/11, 6/12) ή χωρίς εορτή (11/4): του ήχου (φυλλάδες 8/11/2020, 6/12/2020, 6/12/2015)·
#   - 2/6 απόδοση Μεσοπεντηκοστής: προκείμενο και αλληλουιάριο της εορτής (Δίπτυχα 2027, σ. 217), όπως στις 26/5·
#   - 6/2 και 4/6: ο Απόστολος της 13ης Νοεμβρίου με το αλληλουιάριό του (Δίπτυχα 2027, σ. 218)·
#   - οι υπόλοιπες: φυλλάδα της ίδιας ημέρας, αλλιώς ο Απόστολος.
# Οι στίχοι ολόκληροι από τις φυλλάδες (.cache/uoa/keimena).
# Χρήση: python -X utf8 scripts/text-fixes/alleluia-books.py [--write]
import collections, copy, json, os, re, sys, unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
TEXTS = os.path.join(HERE, '..', '..', '.cache/texts.json')
src = open(os.path.join(HERE, 'alleluia.py'), encoding='utf-8').read()
lib = {'__file__': os.path.join(HERE, 'alleluia.py')}
exec(compile(src[:src.index('dcs = json.load')], 'alleluia.py', 'exec'), lib)  # (μόνο η ανάγνωση των φυλλάδων)
words = lib['words']


def tone_of(head):
    return lib['tone'](head).replace('\u1ffd', '΄').replace('\u00b4', '΄')


PALM = 'Δίκαιος ὡς φοῖνιξ ἀνθήσει'
PICK = {
    '2026-11-08': ('πλ. β΄', 'Ὁ κατοικῶν ἐν βοηθείᾳ'),
    '2026-12-06': ('β΄', 'Ἐπακούσαι σου Κύριος'),
    '2027-04-11': ('δ΄', 'Ἔντεινε καὶ κατευοδοῦ'),
    '2026-12-09': ('β΄', PALM),
    '2027-01-07': ('δ΄', PALM),
    '2027-01-20': ('πλ. β΄', 'Μακάριος ἀνὴρ ὁ φοβούμενος'),
    '2027-01-25': ('β΄', 'Προσέχετε, λαός μου'),
    '2027-02-01': ('δ΄', PALM),
    '2027-02-10': ('δ΄', PALM),
    '2027-02-24': ('δ΄', PALM),
    '2027-03-13': ('β΄', 'Ἀγαλλιᾶσθε, δίκαιοι'),
    '2027-03-20': ('β΄', PALM),
    '2027-03-27': ('πλ. β΄', 'Μακάριοι οὓς ἐξελέξω'),
    '2027-04-03': ('πλ. β΄', 'Μακάριοι οὓς ἐξελέξω'),
    '2027-05-03': ('β΄', PALM),
    '2027-05-06': ('δ΄', 'Περίζωσαι τὴν ῥομφαῖάν'),
    '2027-05-25': ('δ΄', PALM),
}
for d in ('2026-11-13', '2027-01-27', '2027-02-06', '2027-06-04'):
    PICK[d] = ('β΄', 'Στόμα δικαίου μελετήσει')
for d in ('2026-11-04', '2026-11-11', '2026-11-18', '2026-12-02', '2026-12-16', '2026-12-23', '2026-12-30', '2027-01-13',
          '2027-02-17', '2027-03-03', '2027-05-12', '2027-05-19', '2027-06-16', '2027-06-23'):
    PICK[d] = ('πλ. δ΄', 'Ἀνάστηθι, Κύριε, εἰς τὴν ἀνάπαυσίν')
# Μόνο στον Απόστολο: οι στίχοι ένας ένας (ολόκληροι, όπως στις φυλλάδες ή στο Ψαλτήρι).
OWN = {
    '2026-11-24': ('πλ. β΄', ['Ὅτι ἐξελέξατο Κύριος τὴν Σιών', 'Ὁ Θεός, ἐν τοῖς ὠσὶν ἡμῶν']),
    '2027-06-22': ('πλ. δ΄', ['Τὰ ἐλέη σου, Κύριε', 'Ὅτι εἶπας· εἰς τὸν αἰῶνα']),
    '2027-02-03': ('βαρύς', ['Φῶς ἀνέτειλε τῷ δικαίῳ', 'Ἐσκόρπισεν, ἔδωκε τοῖς πένησιν']),
}
# (Στις φυλλάδες 1/1/2020 και 24/6/2020, στους στίχους του πολυελέου, όχι σε αλληλουιάριο.)
TEXT = {
    'Φῶς ἀνέτειλε τῷ δικαίῳ': 'Φῶς ἀνέτειλε τῷ δικαίῳ καὶ τοῖς εὐθέσι τῇ καρδίᾳ εὐφροσύνη',
    'Ἐσκόρπισεν, ἔδωκε τοῖς πένησιν': 'Ἐσκόρπισεν, ἔδωκε τοῖς πένησιν, ἡ δικαιοσύνη αὐτοῦ μένει εἰς τὸν αἰῶνα τοῦ αἰῶνος',
}

sets, single = collections.defaultdict(collections.Counter), collections.Counter()
for r in lib['recs']:
    for a in r['als']:
        if a['verses']:
            sets[tone_of(a['head'])][tuple(a['verses'])] += 1
    for v in [v for a in r['als'] for v in a['verses']] + [v for p in r['proks'] for v in [lib['clean'](p['ref']), *p['verses']]]:
        single[v] += 1


def starts(v, head):
    w = words(head)
    return words(v)[:len(w)] == w


def whole(head):
    c = [(n, v) for v, n in single.items() if starts(v, head)]
    return max(c)[1] if c else TEXT.get(head)


# Τυπογραφικά των φυλλάδων (και σε στίχους που μπήκαν παλιότερα).
TYPOS = [('Δαβὶδ', 'Δαυῒδ'), ('ἐν ὀδῷ', 'ἐν ὁδῷ'), ('εὐθέσιν ἐλεήμων καὶ οἰκτιρμῶν', 'εὐθέσιν, ἐλεήμων καὶ οἰκτίρμων'), ('οὔκ ἐστιν', 'οὐκ ἔστιν')]


def typos(v):
    for a, b in TYPOS:
        v = v.replace(a, b)
    return v


def norm(v):
    v = v.replace('᾿', '᾽').replace('ἑξανθήσουσιν', 'ἐξανθήσουσιν')
    v = re.sub(r'\s*\([^)]*\d\s*\)?\.?\s*$', '', re.sub(r'\s+([,.·;])', r'\1', v)).strip()
    return typos(unicodedata.normalize('NFC', v if v[-1] in '.;·' else v + '.'))


def main():
    data = json.load(open(TEXTS, encoding='utf-8'))
    days, done = data['days'], 0
    todo = {}
    for d, (t, head) in PICK.items():
        c = [(n, len(vs), vs) for vs, n in sets[t].items() if starts(vs[0], head)]
        if not c:
            sys.exit(f'{d}: δε βρέθηκε {t} {head}')
        todo[d] = (t, [norm(v) for v in max(c)[2]])
    for d, (t, heads) in OWN.items():
        vs = [whole(h) for h in heads]
        if None in vs:
            sys.exit(f'{d}: λείπει στίχος {heads}, {vs}')
        todo[d] = (t, [norm(v) for v in vs])
    for d, (t, vs) in sorted(todo.items()):
        rd = days[d]['liturgy']['readings']
        i = next(i for i, x in enumerate(rd) if x['kind'] == 'refrain' and x['text'].startswith('Ἀλληλούϊα'))
        if rd[i - 1]['kind'] == 'heading':
            continue
        rd[i:i + 1] = [
            {'kind': 'heading', 'text': f'Αλληλουιάριον. Ήχος {t}', 'role': 'X', 'src': 'prokeimenon'},
            {**rd[i], 'src': 'liturgical.verses'},
            *({'kind': 'verse', 'text': v, 'src': 'liturgical.verses'} for v in vs),
        ]
        done += 1
        print(d, t, '|', ' / '.join(vs))
    # 2/6: ό,τι και στις 26/5, με τα αναγνώσματα της ημέρας.
    feast, rd = days['2027-05-26']['liturgy']['readings'], days['2027-06-02']['liturgy']['readings']
    al = lambda r: next(i for i, x in enumerate(r) if x['kind'] == 'refrain' and x['text'].startswith('Ἀλληλούϊα'))
    if rd[al(rd) - 1]['kind'] != 'heading':
        i, j = al(rd), al(feast)
        end = next(k for k in range(j + 1, len(feast)) if feast[k]['kind'] != 'verse')
        rd[i:i + 1] = copy.deepcopy(feast[j - 1:end])
        wise = lambda r: next(k for k, x in enumerate(r) if x['kind'] == 'say' and x['text'] == 'Σοφία.')
        head = lambda r: next(k for k, x in enumerate(r) if x['kind'] == 'heading')
        rd[head(rd):wise(rd)] = copy.deepcopy(feast[head(feast):wise(feast)])
        done += 1
        print('2027-06-02', [x['text'][:50] for x in rd if x['kind'] in ('heading', 'refrain', 'verse')])
    for d, day in days.items():
        for x in (day.get('liturgy') or {}).get('readings') or []:
            if x['kind'] in ('verse', 'refrain') and typos(x['text']) != x['text']:
                x['text'] = typos(x['text'])
                print(d, 'τυπογραφικό:', x['text'][:70])
    print(done, 'ημέρες')
    if '--write' in sys.argv:
        with open(TEXTS, 'w', encoding='utf-8', newline='') as f:
            json.dump(data, f, ensure_ascii=False, separators=(',', ':'))


main()
