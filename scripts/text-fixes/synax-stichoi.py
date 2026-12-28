# Συναξάρι: οι στίχοι που λείπουν κάτω από μνήμες που έχουμε ήδη, από τις φυλλάδες της ίδιας ημέρας (ό,τι έτος).
# Ταίριασμα με το όνομα του Αγίου και τις υπόλοιπες λέξεις της μνήμης· νέες μνήμες δεν προστίθενται.
# Χρήση: python scripts/text-fixes/synax-stichoi.py [--write]   (πριν από το polytonic_norm.py)
import collections, glob, json, os, re, sys, unicodedata

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
TEXTS = os.path.join(ROOT, '.cache/texts.json')
fold = lambda s: ''.join(c for c in unicodedata.normalize('NFD', s) if not unicodedata.combining(c)).lower().replace('ς', 'σ')
STOP = set('''τη αυτη ημερα του τησ των τω την τον και εν εισ μνημη μηνοσ αγιου αγιασ αγιων αγιοσ αγια αγιοι οσιου οσιασ οσιων οσιοσ πατροσ πατρων πατερων ημων μητροσ
μαρτυροσ μαρτυρων μαρτυσ ιερομαρτυροσ οσιομαρτυροσ μεγαλομαρτυροσ νεομαρτυροσ νεου νεων ενδοξου ενδοξων αθλησισ αρχιεπισκοπου επισκοπου πατριαρχου παπα
η ο οι αι τα το κατα ετοσ χριστου ξιφει τελειουται τελειουνται ειρηνη επι βασιλεωσ απο εκ μαρτυρησαντοσ μαρτυρησαντων ανακομιδη λειψανων τιμιων θαυματουργου αδελφων αυτου αυτησ
προφητου αποστολου δικαιου δικαιασ πρεσβυτερου διακονου οσιωτατου πανσεπτου ναου εγκαινια τα αγιοισ συν αυτω αυτοισ παρθενου ομολογητου αναμνησισ συναξισ χιλιαδων'''.split())


def words(x):
    """(κύρια ονόματα, όλες οι λέξεις) της μνήμης, με τις 5 πρώτες πλευρές του θέματος."""
    x = re.sub(r'\([^)]*\)', ' ', x)
    w = [(a[0].isupper(), fold(a)) for a in re.findall(r'[^\W\d_]+', unicodedata.normalize('NFC', x))]
    w = [(u, a[:5]) for u, a in w if a not in STOP and len(a) > 2]
    return [a for u, a in w if u], {a for u, a in w}


def booklets():
    """μήνας-ημέρα → [(μνήμη, [στίχοι])]"""
    out = collections.defaultdict(list)
    for f in sorted(glob.glob(os.path.join(ROOT, '.cache/booklets/keimena/*/*.txt')), reverse=True):
        m = re.match(r'\d{4}-(\d\d-\d\d)_', os.path.basename(f))
        if not m:
            continue
        s = unicodedata.normalize('NFC', open(f, encoding='utf-8', errors='replace').read())
        par = [[re.sub(r'\s+', ' ', l).strip() for l in p.split('\n') if l.strip()] for p in re.split(r'\n[ \t]*\n', s)]
        par = [p for p in par if p]
        for n, p in enumerate(par[1:], 1):
            if re.match(r'Στίχ(\.|οι)', p[0]) and re.match(r'Τῇ |Μνήμη|Ὁ |Ἡ |Οἱ |Αἱ |Ἀνάμνησις|Σύναξις', par[n - 1][0]) and len(p) <= 4:
                v = [re.sub(r'^Στίχ(\.|οι)[.·:]?\s*', '', p[0])] + p[1:]
                after = par[n + 1] if n + 1 < len(par) else ['', '']
                # (Ο τρίτος, ηρωικός στίχος είναι σε δική του παράγραφο.)
                if len(v) == 2 and len(after) == 1 and 20 < len(after[0]) < 75 and after[0][-1] in '.;!·' and not re.match(r'Τ[ῇῆ] |Εἶτα|Εἰς τὴν|Μνήμη|Ὁ |Ἡ |Οἱ |Αἱ |Στίχ|Ταῖς|Δι|Ἀνάμ|Σύναξ|Ἕτερ|Αὐτ|Ὧν|Ἧς|Οὗ|Ὁμοίως|Καὶ τ|\W', after[0]):
                    v.append(after[0])
                v = [x.replace('Δούλους Θεοῦς', 'Δούλους Θεοῦ') for x in v]
                if all(len(x) < 75 for x in v) and v[0]:
                    out[m[1]].append((' '.join(par[n - 1]), v))
    return out


def main():
    data = json.load(open(TEXTS, encoding='utf-8'))
    book, n, log = booklets(), 0, []
    for day, d in sorted(data['days'].items()):
        for p in (d.get('matins') or {}).get('full', []):
            its, new = p['items'], []
            for k, i in enumerate(its):
                new.append(i)
                if i.get('source') != 'synaxarion' or i.get('stichoi') or (k + 1 < len(its) and its[k + 1].get('stichoi')) or re.match(r'Ταῖς |Τῇ αὐτῶν|Τῇ αὐτοῦ|Δι’|Διʼ', i['text']):
                    continue
                names, all_ = words(i['text'])
                best = None
                for head, v in book[day[5:]]:
                    hn, ha = words(head)
                    if not names or names[0] != next(iter(hn), None):
                        continue
                    score = len(all_ & ha) / len(all_)
                    if score >= .5 and (not best or score > best[0]):
                        best = (score, head, v)
                if best and day == '2026-11-26' and 'ἐγκαινίων' in i['text']:
                    best = None  # (οι στίχοι είναι του νεομάρτυρος Γεωργίου, της επόμενης μνήμης)
                if best:
                    n += 1
                    new += [{'kind': 'read', 'text': x, 'source': 'synaxarion', 'stichoi': True} for x in best[2]]
                log.append((day, i['text'], best))
            p['items'] = new
    for day, t, b in log:
        print('+' if b else '-', day, t[:150], *(['\n      ', '%.2f' % b[0], b[1][:150], '\n      ', ' / '.join(b[2])] if b else []))
    print(n, 'μνήμες με νέους στίχους')
    if '--write' in sys.argv:
        json.dump(data, open(TEXTS, 'w', encoding='utf-8', newline=''), ensure_ascii=False, separators=(',', ':'))


main()
