# Όρθρος και Λειτουργία όπως στην ενορία (Κυριακή 13/12/2026), σε όλες τις όμοιες ημέρες. Ξανατρέχει χωρίς διπλοεγγραφές.
#  1. Πριν από την καταβασία της θ΄ ωδής ο στίχος της («Μεγάλυνον, ψυχή μου…» κ.λπ.), από την ημέρα της εορτής.
#  2. «Ἅγιος Κύριος ὁ Θεὸς ἡμῶν» τρεις φορές (όχι δύο) πριν από το «Ὑψοῦτε Κύριον».
#  3. Οι υπακοές μετά τη γ΄ ωδή λέγονται «Υπακοή», όχι «Κάθισμα».
#  4. Κυριακές με τα συνήθη αντίφωνα: στο Γ΄ «Ἐξομολογεῖσθε» και «Αὕτη ἡ ἡμέρα»· στην Είσοδο και η υπακοή του ήχου και,
#     αν ο Όρθρος έχει άλλο κοντάκιο της ημέρας, Δόξα, εκείνο, Και νυν, το κοντάκιο της περιόδου.
#  5. Καθάρισμα τυπογραφικών («ΙΓ'΄», «τῷν», «δι'΄»).
# Χρήση: python scripts/text-fixes/parish-sunday.py [--write]   (μετά τα matins-canons.py και synax-stichoi.py, πριν από το polytonic_norm.py)
import collections, datetime as D, json, os, re, sys

TEXTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '.cache/texts.json')
HIGHER = 'Μεγάλυνον ψυχή μου, τὴν τιμιωτέραν, καὶ ἐνδοξοτέραν τῶν ἄνω στρατευμάτων.'
KAT9 = [
    ('Μυστήριον ξένον', HIGHER),
    ('Στέργειν μὲν', 'Μεγάλυνον ψυχή μου, τὴν λυτρωσαμένην, ἡμᾶς ἐκ τῆς κατάρας.'),
    ('Ἀπορεῖ πᾶσα', 'Μεγάλυνον ψυχή μου, τὴν τιμιωτέραν, τῶν ἄνω στρατευμάτων.'),
    ('Ὢ τῶν ὑπὲρ νοῦν', 'Μεγάλυνον ψυχή μου, τὴν λυτρωσαμένην, ἡμᾶς ἐκ τῆς κατάρας.'),
    ('Ἐν νόμῳ σκιᾷ', 'Θεοτόκε ἡ ἐλπίς, πάντων τῶν Χριστιανῶν, σκέπε φρούρει φύλαττε, τοὺς ἐλπίζοντας εἰς σέ.'),
]
HYPAKOE = re.compile(r'Εἰς δρόσον τοῖς Παισί|Ἄγγελος Παίδων ἐδρόσισε|Ποία φυλακὴ οὐκ ἔσχε')
CONFESS = 'Ἐξομολογεῖσθε τῷ Κυρίῳ, ὅτι ἀγαθός, ὅτι εἰς τὸν αἰῶνα τὸ ἔλεος αὐτοῦ.'
done = collections.Counter()


def ninth(items):
    k = next((k for k, i in enumerate(items) if 'Καταβασία' in (i.get('label') or '')), None)
    if k is None or (k and items[k - 1]['kind'] == 'verse'):
        return
    verse = next((b for a, b in KAT9 if items[k]['text'].startswith(a)), None)
    if verse:
        items.insert(k, {'kind': 'verse', 'text': verse})
        done['στίχος θ΄ καταβασίας'] += 1


def sunday(d):
    lit, full = d['liturgy'], d['matins']['full']
    a = lit.get('antiphons') or [[]]
    if not (a[0] and a[0][0].get('text', '').startswith('Εὐλόγει, ἡ ψυχή μου')):
        return
    third = a[2]
    if third[0]['text'].startswith('Αὕτη ἡ ἡμέρα') and len(third) == 4:
        third[2]['text'], third[0]['text'] = third[0]['text'], CONFESS
        done['Γ΄ αντίφωνο'] += 1
    ent = lit['entrance']
    if any((i.get('label') or '').startswith('Υπακοή') for i in ent):
        return
    hyp = next(i for p in full if p['section'] == 'evlogitaria' for i in p['items'] if (i.get('label') or '').startswith('Υπακοή'))
    last = ent.pop()
    assert last['label'].startswith('Κοντάκιον')
    ent.append({**hyp, 'role': 'X'})
    key = lambda i: re.sub(r'\W', '', i['text'])[:25]
    own = next((i for p in full for i in p['items'] if re.match('Κοντάκιον', i.get('label') or '') and 'Αναστάσιμον' not in i['label']), None)
    if own and key(own) != key(last):
        ent += [{'kind': 'glory'}, dict(own), {'kind': 'bothnow'}]
        done['δύο κοντάκια στην Είσοδο'] += 1
    ent.append(last)
    done['υπακοή στην Είσοδο'] += 1


def main():
    data = json.load(open(TEXTS, encoding='utf-8'))
    for day, d in sorted(data['days'].items()):
        full = (d.get('matins') or {}).get('full', [])
        for p in full:
            if p['section'] == 'ninth-ode':
                ninth(p['items'])
            for i in p['items']:
                t = i.get('text') or ''
                if t == 'Ἅγιος Κύριος ὁ Θεὸς ἡμῶν. (δίς)':
                    i['text'] = 'Ἅγιος Κύριος ὁ Θεὸς ἡμῶν. (3)'
                    done['Ἅγιος Κύριος'] += 1
                if i.get('label') == 'Κάθισμα' and HYPAKOE.match(t):
                    i['label'] = 'Υπακοή'
                    done['Υπακοή'] += 1
        if D.date.fromisoformat(day).weekday() == 6 and full and d.get('liturgy'):
            sunday(d)
    raw = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    for a, b in ((r"(?<=[Α-ΩϚ])'΄", '΄'), (r"(?<=\w)'΄(?=\s)", '᾿'), ('τῷν', 'τῶν'), (r',\*(?= )', ',')):
        raw, n = re.subn(a, b, raw)
        done['τυπογραφικά'] += n
    print(dict(done))
    if '--write' in sys.argv:
        open(TEXTS, 'w', encoding='utf-8', newline='').write(raw)


main()
