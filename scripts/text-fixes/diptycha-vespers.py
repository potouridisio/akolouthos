# Οι Εσπερινοί όπως τους ορίζουν το Τριώδιο, το Πεντηκοστάριο, η Οκτώηχος και το Μηναίο, ημέρα προς ημέρα.
# Ξανατρέχει χωρίς διπλοεγγραφές.
#  1. Κατανυκτικός Εσπερινός της Κυριακής Γ΄ Νηστειών (4/4/2027 βράδυ, ημέρα 2027-04-05): έλειπε. Ύμνοι από
#     τη φυλλάδα «Κατανυκτικοί Εσπερινοί» 2021 (ίδιο Πάσχα, 2 Μαΐου, ίδιο ημερολόγιο), δομή της Κυριακής Α΄.
#  2. Εσπερινός της Πέμπτης της Τυρινής (11/3/2027 βράδυ, ημέρα 2027-03-12): έλειπε. Οκτώηχος βαρύς της
#     Παρασκευής, Μηναίο 12/3 (Θεοφάνης), απόστιχα Τριωδίου (Παρασκευή της Τυρινής), δομή της 2027-03-10.
#  3. Κατανυκτικοί: σειρά «Δάκρυά μοι» πριν από «Ὅταν λάβω» (14/3 βράδυ)· «Πάντων προστατεύεις» πριν από
#     το «Δι᾽ εὐχῶν» σε όλους (η φυλλάδα: «Πρὸ δὲ τοῦ Δι᾽ εὐχῶν ψάλλει ὁ χορὸς τὸ παρὸν θεοτοκίον»).
#  4. Μεθεόρτια της Μεσοπεντηκοστής: απολυτίκιο «Μεσούσης τῆς ἑορτῆς», όχι το αναστάσιμο της Κυριακής.
#  5. Μικρά: ανάγνωσμα 13/6, διπλό «Δόξα» 4/6, αγκύλες 26/4, τίτλοι ύμνων.
#  6. Προηγιασμένη της Τετάρτης της Ε΄ εβδομάδος (14/4/2027, ημέρα 2027-04-15): στο «Κύριε ἐκέκραξα» είχε ψαλμούς της
#     Προηγιασμένης. Δίπτυχα 2027 σ. 159: από τον στίχο «Πεσοῦνται» το ιδιόμελο «Τοῖς τῶν ἐμῶν λογισμῶν» (δίς), το
#     μαρτυρικό, τα 3 προσόμοια του Τριωδίου και όλα τα «κατ᾽ ἀλφάβητον» («Ἅπας ὁ βίος μου») με τους στίχους τους
#     όπως στο Τριώδιο, Δόξα, Καὶ νῦν, «Ὢ τῇ ἀρρήτῳ συγκαταβάσει». Κείμενα: Τριώδιον, Πέμπτη της Ε΄ εβδομάδος.
#  7. Λειτουργία, μετά την Είσοδο, τα απολυτίκια του «Θεὸς Κύριος»: 17/12 και του Αγίου Διονυσίου («Τῆς Ζακύνθου»)·
#     25/6/2027 (απόδοση του Γενεσίου του Προδρόμου) «Εὐλογητὸς εἶ», «Προφῆτα καὶ Πρόδρομε», όπως στις 24/6 (Δίπτυχα 2027 σ. 232).
#  8. 19/12 (Δίπτυχα 2026 σ. 323-324), του Μηναίου: μόνο του Αγίου Ιγνατίου «Καὶ τρόπων μέτοχος» — στο «Θεὸς Κύριος»
#     «Δόξα, τὸ αὐτό», στη Λειτουργία με του Ναού· όχι το κοινό «Ὁ Μάρτυς σου» του Βονιφατίου (το δικό του στην καρτέλα
#     του Αγίου). Το προηγούμενο μένει στο original / entranceOriginal, για να ξανατρέχει το own-apolytikia.cjs.
# Χρήση: python scripts/text-fixes/diptycha-vespers.py [--write]   (μετά το diptycha-matins.py, πριν από το polytonic_norm.py)
import collections, copy, glob, html, json, os, re, sys, unicodedata

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
TEXTS = os.path.join(ROOT, '.cache/texts.json')
data = json.load(open(TEXTS, encoding='utf-8'))
DAYS = data['days']
done = collections.Counter()
BOOKLET = '2021/2021-03-14_katanyktikoi_esperinoi.txt'


def bare(s):
    return re.sub(r'[^α-ω]', '', ''.join(c for c in unicodedata.normalize('NFD', (s or '').lower()) if not unicodedata.combining(c)).replace('ς', 'σ'))


def part(day, section):
    return next(p['items'] for p in DAYS[day]['vespers']['full'] if p['section'] == section)


def find(its, start, kind='hymn'):
    return next((k for k, i in enumerate(its) if i['kind'] == kind and bare(i.get('text')).startswith(bare(start))), None)


def booklet(start):
    """Ο ύμνος από τη φυλλάδα, από την αρχή του έως την κενή γραμμή."""
    raw = open(os.path.join(ROOT, '.cache/booklets/keimena', BOOKLET), encoding='utf-8', errors='replace').read()
    for p in re.split(r'\n\s*\n', raw):
        lines = p.split('\n')
        for k, line in enumerate(lines):
            if bare(line).startswith(bare(start)):
                return re.sub(r'\s+', ' ', ' '.join(lines[k:])).strip()
    raise SystemExit(f'Δεν βρέθηκε: {start}')


def page(path, start):
    """Ο ύμνος από σελίδα (Μηναίο, Οκτώηχος, Τριώδιο) από την αρχή του."""
    raw = open(os.path.join(ROOT, '.cache', path), encoding='utf-8', errors='replace').read()
    for p in re.split(r'<[^>]+>', html.unescape(raw)):
        p = re.sub(r'\s+', ' ', p).strip()
        if len(p) > 60 and bare(p).startswith(bare(start)):
            return p
    raise SystemExit(f'Δεν βρέθηκε: {start}')


def hymn(label, tone, melody, text, book):
    out = {'kind': 'hymn', 'text': text, 'label': label, 'book': book, 'role': 'X'}
    if tone:
        out['tone'] = tone
    if melody:
        out['melody'] = melody
    return out


def refill(day, section, hymns):
    """Βάζει τους ύμνους στη σειρά, στις θέσεις των ύμνων του αντιγράφου (στίχοι και Δόξα μένουν)."""
    its = part(day, section)
    slots = [k for k, i in enumerate(its) if i['kind'] == 'hymn']
    assert len(slots) == len(hymns), (day, section, len(slots), len(hymns))
    for k, h in zip(slots, hymns):
        its[k] = h


def build(day, model, fills):
    if DAYS[day].get('vespers'):
        return
    DAYS[day]['vespers'] = copy.deepcopy(DAYS[model]['vespers'])
    for section, hymns in fills.items():
        if callable(hymns):
            hymns(day)
        else:
            refill(day, section, hymns)
    done[day] += 1


# 1. Κυριακή Γ΄ Νηστειών ἑσπέρας (ἦχος γ΄ τῆς ἑβδομάδος, Μηναίο 5/4).
T, M = 'Τριώδιον', 'Μηναίον'
kat = [hymn('Στιχηρά. Κατανυκτικά', 'γ΄', None, booklet(s), T) for s in (
    'Ἑσπερινὸν ὕμνον προσφέρομέν σοι Χριστέ', 'Σῶσόν με Κύριε, ὁ Θεός μου· σὺ γὰρ πάντων',
    'Τὸν διεσπαρμένον μου νοῦν', 'Πολλάκις τὴν ὑμνῳδίαν ἐκτελῶν')]
tri = [hymn('Του Τριωδίου', 'πλ. δ΄', 'Κύριε, ει και κριτηρίω', booklet(s), T) for s in (
    'Κύριε, ὁ ἐπὶ Σταυροῦ ἑκουσίως', 'Κύριε, τῶν ἁμαρτιῶν μου τὰ πλήθη')]
tri.append(hymn('Του Τριωδίου', 'γ΄', 'Μέγιστον θαύμα', booklet('Μέγιστον θαῦμα! τὸ Ξύλον ὁρᾶται'), T))
men = [hymn('Στιχηρά του Μηναίου', 'δ΄', 'Ως γενναίον εν Μάρτυσι', booklet(s), M) for s in (
    'Ὀφθαλμοὺς ἐκκεντούμενοι', 'Σὺν Κλαυδίῳ τιμήσωμεν', 'Οἱ τὸ πάθος τὸ ἅγιον')]
men.append(hymn('Θεοτοκίον', 'δ΄', 'Ως γενναίον εν Μάρτυσι', booklet('Τὴν σκηνὴν τὴν ἀμόλυντον'), M))
idio = hymn('Ιδιόμελον. Ήχος πλ. δ΄', None, None, booklet('Ἀτενίσαι τὸ ὄμμα εἰς οὐρανόν'), T)
aposticha = [idio, copy.deepcopy(idio)] + [copy.deepcopy(i) for i in part('2027-03-29', 'aposticha') if i['kind'] == 'hymn'][2:]
build('2027-04-05', '2027-03-22', {'lord-i-have-cried': kat + tri + men, 'aposticha': aposticha})

# 2. Πέμπτη τῆς Τυρινῆς ἑσπέρας (ἦχος βαρὺς τῆς ἑβδομάδος).
O, FRI, MEN = 'Οκτώηχος', 'greek-texts/pages/texts/Och/Tone7Fri.html', 'menaion/03-12.html'
stix = [hymn('Στιχηρά Σταυρώσιμα', 'βαρύς', 'Ουκ έτι κωλυόμεθα', page(FRI, s), O) for s in ('Ἵνα Θεὸν τὸν ἄνθρωπον', 'Ὅτε Σταυρῷ σε δῆμος')]
stix.append(hymn('Της Θεοτόκου', 'βαρύς', 'Σήμερον γρηγορεί ο Ιούδας', page(FRI, 'Κλῖνόν μοι τὸ φιλάγαθον'), O))
stix += [hymn('Του Αγίου', 'πλ. δ΄', 'Ω του παραδόξου θαύματος', page(MEN, s), M) for s in (
    'Πάτερ θέοφρον Θεόφανες, θεοφανείας', 'Πάτερ θέοφρον Θεόφανες, ὑπερορίας', 'Ὄντως ἀμοιβὰς τῶν πόνων σου')]
stix.append(hymn('Σταυροθεοτοκίον', 'πλ. δ΄', 'Ω του παραδόξου θαύματος', page(MEN, 'Σὲ καθηλούμενον βλέπουσα'), M))
TRI = 'greek-texts/pages/texts/Tri/t51.html'
idio = hymn('Ιδιόμελον. Ήχος β΄', None, None, page(TRI, 'Ὁ τοῦ Κυρίου Σταυρός'), T)
apo = [idio, copy.deepcopy(idio), hymn('Μαρτυρικόν', 'β΄', None, page(TRI, 'Οἱ τὴν ἐπίγειον ἀπόλαυσιν'), T),
       hymn('Σταυροθεοτοκίον', 'β΄', 'Ότε εκ του ξύλου', page(TRI, 'Βότρυν, τὸν παμπέπειρον'), T)]


def prokeimenon(day):
    """Προκείμενον τῆς Πέμπτης ἑσπέρας («Ἡ βοήθειά μου»), όπως στην 2027-03-05."""
    p = next(p for p in DAYS[day]['vespers']['full'] if p['section'] == 'prokeimenon')
    p['items'] = copy.deepcopy(part('2027-03-05', 'prokeimenon'))


build('2027-03-12', '2027-03-10', {'lord-i-have-cried': stix, 'prokeimenon': prokeimenon, 'aposticha': apo})

# 3. Κατανυκτικοί Εσπερινοί.
its = part('2027-03-15', 'lord-i-have-cried')
a, b = find(its, 'Ὅταν λάβω κατὰ νοῦν'), find(its, 'Δάκρυά μοι δὸς ὁ Θεός')
if a < b:
    its[a], its[b] = its[b], its[a]
    done['2027-03-15'] += 1
PANTON = next(i for i in part('2027-03-15', 'apolytikia') if bare(i.get('text')).startswith('παντωνπροστατευεισ'))
PANTON = {**PANTON, 'label': 'Θεοτοκίον', 'tone': 'β΄', 'melody': 'Ότε εκ του ξύλου', 'book': 'Ωρολόγιον'}
for day in ('2027-03-15', '2027-03-22', '2027-03-29', '2027-04-05', '2027-04-12', '2027-04-19'):
    its = part(day, 'apolytikia')
    k = find(its, 'Πάντων προστατεύεις')
    if k is not None and its[k] == PANTON:
        continue
    if k is not None:
        del its[k]
    end = find(its, 'Δι᾽ εὐχῶν τῶν ἁγίων', 'say')
    its.insert(end, copy.deepcopy(PANTON))
    done[day] += 1

# 4. Μεθεόρτια της Μεσοπεντηκοστής.
FEAST = next(i for i in part('2027-06-02', 'apolytikia') if i['kind'] == 'hymn')
for day in ('2027-05-27', '2027-05-28', '2027-05-31', '2027-06-01'):
    its = part(day, 'apolytikia')
    k = find(its, 'Εὐφραινέσθω τὰ οὐράνια')
    if k is None:
        continue
    t = find(its, 'Σὲ τὴν μεσιτεύσασαν')
    its[k:t + 1] = [copy.deepcopy(FEAST)]
    done[day] += 1
# Και στα απολυτίκια που διαβάζει ο Εσπερινός των ημερών χωρίς «Κύριε ἐκέκραξα» στο 01 (Πεντηκοστάριο).
for day in ('2027-05-27', '2027-05-28', '2027-05-31', '2027-06-01'):
    v = data['days'][day]['vespers']
    if v.get('apolytikia') != [FEAST]:
        v['apolytikia'] = [copy.deepcopy(FEAST)]
        done[day] += 1

# 5. Μικρά.
good = next(i for i in part('2026-12-20', 'prokeimenon') if i['kind'] == 'read' and i['text'].startswith('Εἶπε Μωσῆς πρὸς τοὺς υἱοὺς Ἰσραήλ· Ἴδετε'))
its = part('2027-06-13', 'prokeimenon')
k = find(its, 'Ἔλιπε Μωσῆς', 'read')
if k is not None:
    its[k] = {**its[k], 'text': good['text']}
    done['2027-06-13'] += 1
its = part('2027-06-04', 'aposticha')
for k in range(len(its) - 1):
    if its[k]['kind'] == 'glory' and its[k + 1]['kind'] == 'glory':
        del its[k]
        done['2027-06-04'] += 1
        break
its = data['days']['2027-06-04']['vespers'].get('aposticha', [])
for k in range(len(its) - 1):
    if its[k]['kind'] == 'glory' and its[k + 1]['kind'] == 'glory':
        del its[k]
        done['2027-06-04'] += 1
        break
for i in part('2027-04-26', 'aposticha'):
    if '[' in (i.get('text') or ''):
        i['text'] = re.sub(r'\s*[\[\]]\s*', lambda m: ' ' if m.group().strip() == '[' else '', i['text']).replace(' ·', '·')
        done['2027-04-26'] += 1
LABELS = [('2027-03-16', 'lord-i-have-cried', 'Στιχηρά του Τριωδίου'), ('2027-03-17', 'lord-i-have-cried', 'Στιχηρά του Τριωδίου'),
          ('2027-03-25', 'lord-i-have-cried', 'Στιχηρά της Εορτής'), ('2027-02-10', 'apolytikia', 'Απολυτίκιον. Του Ιερομάρτυρος')]
for day, section, label in LABELS:
    for i in part(day, section):
        if i['kind'] == 'hymn' and not i.get('label'):
            i['label'] = label
            done[day] += 1

# 6. Η Προηγιασμένη της 14/4/2027.
def tri(path):
    raw = open(os.path.join(ROOT, '.cache', path), encoding='utf-8', errors='replace').read()
    lines = [re.sub(r'\s+', ' ', l).strip() for l in html.unescape(re.sub(r'<[^>]+>', '\n', raw)).splitlines()]
    return [l.replace("'", '᾽') for l in lines if l]
T17 = tri('greek-texts/pages/texts/Tri/t17.html')
def at(start):
    return next(l for l in T17 if len(l) > 60 and bare(l).startswith(bare(start)))
STD = [x for p in data['days']['2026-11-02']['vespers']['full'] for x in p['items'] if x['kind'] == 'verse']
first = next(i for i, x in enumerate(STD) if x['text'].startswith('Πεσοῦνται'))
verses = [x['text'] for x in STD[first:first + 20]]
assert verses[10].startswith('Ἐξάγαγε') and verses[-1].startswith('Ὅτι ἐκραταιώθη'), verses
verses += [at('Πρὸς σὲ ᾖρα τοὺς ὀφθαλμούς'), at('Ἐλέησον ἡμᾶς, Κύριε, ἐλέησον ἡμᾶς, ὅτι')] + ['Δόξα σοι, ὁ Θεὸς ἡμῶν, δόξα σοι.'] * 8
idio = hymn('Στιχηρόν Ιδιόμελον', 'πλ. δ΄', None, at('Τοῖς τῶν ἐμῶν λογισμῶν'), 'Τριώδιον')
hymns = [idio, idio, hymn('Μαρτυρικόν', 'πλ. δ΄', None, at('Εἴ τις ἀρετὴ καὶ εἴ τις ἔπαινος'), 'Τριώδιον')]
hymns += [hymn('Στιχηρά Προσόμοια. Ποίημα Ιωσήφ', 'πλ. δ΄', 'Κύριε, ει και κριτηρίω', at(t), 'Τριώδιον') for t in ('Κύριε, σὺ τοὺς ἱεροὺς Μαθητάς', 'Ἔχοντες, πάντες τὸν καιρὸν')]
hymns += [hymn('Έτερον. Ποίημα Θεοδώρου', 'πλ. δ΄', 'Την ένδοξον και άχραντον', at('Ἀπόστολοι πανεύφημοι, οἱ τοῦ Κόσμου'), 'Τριώδιον')]
ALPHA = ['Ἅπας ὁ βίος', 'Βάρει συνέχομαι', 'Γέγονα πρόσκομμα', 'Δήμιος γέγονα', 'Ἑκὼν ἐξήμαρτον', 'Ζήσεται ἔλεγεν', 'Ἥμαρτον ἥμαρτον',
         'Θῆρές με ἄγριοι', 'Ἴαμα γίνου μοι', 'Κρύψας τὸ τάλαντον', 'Λίμνην ἐξήρανας', 'Μέλλεις καθέζεσθαι', 'Νεῦσον τῷ ὄμματι', 'Ξίφη ηὐτρέπισεν',
         'Ὅλος τοῖς πάθεσιν', 'Πόρνη τοῖς δάκρυσι', 'Ῥύπον καθάρισον', 'Στήριξον Δέσποτα', 'Τεῖχος ἀπόρθητον', 'Υἱὸς ὁ ἄσωτος', 'Φθόνῳ ἐξέβαλε',
         'Χεῖρά μοι ἔκτεινον', 'Ψάλλοντα, δέξαι με', 'Ὢ τῆς ἀφάτου σου']
hymns += [hymn('Στιχηρά Προσόμοια κατ᾽ αλφάβητον. Ποίημα Συμεών του Μεταφραστού', 'δ΄', 'Ήθελον δάκρυσιν εξαλείψαι', at(t), 'Τριώδιον') for t in ALPHA]
assert len(hymns) == len(verses) == 30
items = [y for v, h in zip(verses, hymns) for y in ({'kind': 'verse', 'text': v, 'source': 'verses'}, copy.deepcopy(h))]
items += [{'kind': 'glorybothnow'}, hymn('Θεοτοκίον', 'δ΄', 'Ήθελον δάκρυσιν εξαλείψαι', at('Ὢ τῇ ἀρρήτ').replace('ἀρρήτω ', 'ἀρρήτῳ ').replace('ἀρρ\u1f75τω ', 'ἀρρήτῳ '), 'Τριώδιον')]
v = data['days']['2027-04-15']['vespers']
# (Ίδια κείμενα και μετά το polytonic_norm.py.)
sig = lambda its: [(x['kind'], x.get('label'), bare(x.get('text'))) for x in its or []]
if sig(v.get('lordIHaveCried')) != sig(items):
    v['lordIHaveCried'] = items
    done['2027-04-15'] += 1

# 7. Απολυτίκια της Εισόδου.
def entrance_after(day, first, item):
    ent = data['days'][day]['liturgy']['entrance']
    if any(bare(x.get('text')) == bare(item['text']) for x in ent):
        return
    k = next(i for i, x in enumerate(ent) if bare(x.get('text')).startswith(bare(first)))
    ent.insert(k + 1, copy.deepcopy(item))
    done[day] += 1
dion = next(x for p in data['days']['2026-12-17']['matins']['full'] for x in p['items'] if bare(x.get('text')).startswith(bare('Τῆς Ζακύνθου τὸν γόνον')))
entrance_after('2026-12-17', 'Μεγάλα τὰ τῆς πίστεως', {**dion, 'label': 'Του Αγίου'})
prod = next(x for x in data['days']['2027-06-24']['liturgy']['entrance'] if bare(x.get('text')).startswith(bare('Προφῆτα καὶ Πρόδρομε')))
entrance_after('2027-06-25', 'Εὐλογητὸς εἶ, Χριστὲ', prod)

# 8. 19/12.
ma = data['days']['2026-12-19']['menaionApolytikia']
boni = lambda x: bare(x.get('text')).startswith(bare('Ὁ Μάρτυς σου Κύριε'))
for m in ma['matins']:
    if not any(boni(x) for x in m['items']):
        continue
    m.setdefault('original', copy.deepcopy(m['items']))
    ign = next(x for x in m['items'] if bare(x.get('text')).startswith(bare('Καὶ τρόπων μέτοχος')))
    k = next(i for i, x in enumerate(m['items']) if boni(x))
    if m['part'] == 0:
        m['items'][k] = {**copy.deepcopy(ign), 'label': 'Το αυτό'}
    else:
        del m['items'][k]
    done['2026-12-19'] += 1
lit = ma['liturgy']
if any(boni(x) for x in lit.get('entrance', [])):
    lit.setdefault('entranceOriginal', copy.deepcopy(lit['entrance']))
    lit['entrance'] = [x for x in lit['entrance'] if not boni(x)]
    done['2026-12-19'] += 1

print('Αλλαγές:', dict(done) or 'καμία αλλαγή')
if '--write' in sys.argv and done:
    with open(TEXTS, 'w', encoding='utf-8', newline='') as f:
        f.write(json.dumps(data, ensure_ascii=False, separators=(',', ':')))
