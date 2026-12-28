# Δύο προσθήκες στον Όρθρο όλων των ημερών, όπως λέγονται στην ενορία (8/12/2026):
#  1. Στο Συναξάριο, μετά από κάθε μνήμη, οι στίχοι της από το ελληνικό Μηναίο (.cache/menaion/ΜΜ-ΗΗ.html,
#     scripts/text-fixes/menaion-fetch.sh), π.χ. «Φθαρτὸν λελοιπὼς Πατάπιε γῆς πάτον…».
#  2. Μετά το Κοντάκιο και τον Οίκο, η κοινή κατάληξή τους (το εφύμνιο) ξανά, ψαλτά, π.χ. «Συ γαρ πάντων των εν
#     ανάγκαις, προστάτης ώφθης, Πατάπιε Όσιε».
# Χρήση: python scripts/text-fixes/matins-extras.py [--write]   (ξανατρέχει χωρίς διπλά: σημάδι src). Μετά από κάθε
# canons.py --write που ξεκινά από καθαρό texts.json.
import difflib
import html as H
import json
import os
import re
import sys
import unicodedata

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
TEXTS = os.path.join(ROOT, '.cache/texts.json')
data = json.load(open(TEXTS, encoding='utf-8'))


VOWELS = re.compile(r'(αι|ει|οι|υι|ου|αυ|ευ|ηυ|[αεηιουωϊϋ])')


def mono(s):
    """Πολυτονικό → μονοτονικό (όπως το scripts/text-fixes/mono.cjs)."""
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


def bare(s):
    s = unicodedata.normalize('NFD', s)
    return re.sub(r'[^α-ω ]', '', ''.join(c for c in s if not unicodedata.combining(c)).lower().replace('ς', 'σ'))


def menaion_tokens(page):
    t = page.replace('<span class="break"> </span>', '¶')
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


def menaion_synaxarion(mmdd):
    """[(μνήμη, [στίχοι])] από το Συναξάριο του Μηναίου."""
    path = os.path.join(ROOT, '.cache/menaion', mmdd + '.html')
    if not os.path.exists(path):
        return []
    toks = menaion_tokens(open(path, encoding='utf-8').read())
    start = next((i for i, (k, x) in enumerate(toks) if k == 'R' and re.search(r'Σ Υ Ν Α Ξ Α Ρ Ι Ο Ν|ΣΥΝΑΞΑΡΙΟΝ', x)), None)
    if start is None:
        return []
    out, cur, verses = [], None, False
    for k, x in toks[start + 1:]:
        if k == 'R':
            if re.match(r'Στίχ', x):
                verses = True
                continue
            break  # (το τέλος του Συναξαρίου: η επόμενη ωδή)
        if re.match(r'Ταῖς αὐτ', x):
            break
        if re.match(r'Τῇ ', x):
            cur = (x, [])
            out.append(cur)
            verses = False
        elif cur and verses:
            cur[1].append(x)
    return out


def ephymnion(kontakion, oikos):
    """Η κοινή κατάληξη Κοντακίου και Οίκου, από την αρχή της φράσης της (μετά από «·», «.» ή «;»)."""
    a, b = kontakion.split(), oikos.split()
    n = 0
    while n < min(len(a), len(b)) and bare(a[-1 - n]) == bare(b[-1 - n]):
        n += 1
    if n < 3:
        return None
    words = a[len(a) - n:]
    # (Από την αρχή της φράσης: μετά από το τελευταίο «·» ή «.» πριν από την κοινή κατάληξη, αν είναι μέσα της.)
    lead = a[len(a) - n - 1] if len(a) > n else ''
    # (Και μετά από κόμμα: «…Κύριος, ὁ παρασχών σοι τὸν ἄφθαρτον στέφανον», 10/12.)
    if lead and not re.search(r'[·.;:,]$', lead):
        cut = None
        for mark in (r'[·.;:]$', r',$'):
            cut = next((i + 1 for i in range(len(words) - 1, -1, -1) if re.search(mark, words[i]) and i < len(words) - 1), None)
            if cut is not None:
                break
        if cut is None:
            return None
        words = words[cut:]
    text = ' '.join(words)
    return text[:1].upper() + text[1:]


changed = {'stichoi': 0, 'ephymnion': 0}
for date, day in sorted(data['days'].items()):
    full = (day.get('matins') or {}).get('full')
    if not full:
        continue
    # 1. Οι στίχοι του Συναξαρίου.
    menaion = None
    for p in full:
        items = p['items']
        if any(x.get('source') == 'synaxarion' and x.get('stichoi') for x in items):
            continue
        idx = [i for i, x in enumerate(items) if x.get('kind') == 'read' and x.get('source') == 'synaxarion']
        if not idx:
            continue
        menaion = menaion if menaion is not None else menaion_synaxarion(date[5:])
        if not menaion:
            continue
        for i in reversed(idx):
            line = items[i]['text']
            best = max(menaion, key=lambda m: difflib.SequenceMatcher(None, bare(mono(m[0])), bare(line)).ratio())
            if best[1] and difflib.SequenceMatcher(None, bare(mono(best[0])), bare(line)).ratio() >= 0.6:
                items[i + 1:i + 1] = [{'kind': 'read', 'text': v, 'source': 'synaxarion', 'stichoi': True} for v in best[1]]
                changed['stichoi'] += 1
    # 2. Το εφύμνιο μετά το Κοντάκιο και τον Οίκο.
    for p in full:
        items = p['items']
        if any(x.get('source') == 'ephymnion' for x in items):
            continue
        k = next((i for i, x in enumerate(items) if x.get('kind') == 'hymn' and (x.get('label') or '').startswith('Κοντάκιον')), None)
        o = next((i for i, x in enumerate(items) if k is not None and i > k and x.get('kind') == 'hymn' and (x.get('label') or '').startswith('Ο Οίκος')), None)
        if k is None or o is None:
            continue
        e = ephymnion(items[k]['text'], items[o]['text'])
        if not e:
            continue
        rep = lambda: {'kind': 'refrain', 'text': e, 'role': 'X', 'source': 'ephymnion'}
        items.insert(o + 1, rep())
        items.insert(k + 1, rep())
        changed['ephymnion'] += 1

# 3. Εξαποστειλάρια με ετικέτα «Προεόρτια» που στο Μηναίο δεν είναι προεόρτια (π.χ. 8/12 «Πατάξας τον Αιγύπτιον… Πατάπιε»,
#    σκέτο «Ἐξαποστειλάριον»): η ετικέτα του Αγίου της ημέρας, από το απολυτίκιο (π.χ. «Του Οσίου»).
changed['exap-label'] = 0
for date, day in sorted(data['days'].items()):
    full = (day.get('matins') or {}).get('full')
    path = os.path.join(ROOT, '.cache/menaion', date[5:] + '.html')
    if not full or not os.path.exists(path):
        continue
    toks = None
    for p in full:
        if p['section'] != 'exaposteilaria':
            continue
        for x in p['items']:
            if x.get('kind') != 'hymn' or not (x.get('label') or '').startswith('Προεόρτ'):
                continue
            toks = toks or menaion_tokens(open(path, encoding='utf-8').read())
            i = next((i for i, (k, t) in enumerate(toks) if k == 'b' and bare(mono(t))[:40] == bare(x['text'])[:40]), None)
            if i is None:
                continue
            reds, j = [], i - 1
            while j >= 0 and toks[j][0] == 'R':
                reds.insert(0, toks[j][1])
                j -= 1
            if not reds or any('Προεόρτ' in r for r in reds):
                continue
            m = re.search(r'"label":\s?"Απολυτίκιον\.? ((?:Του|Της|Των) [^"]+)"', json.dumps(day, ensure_ascii=False))
            x['label'] = m.group(1) if m else 'Του Αγίου'
            changed['exap-label'] += 1

print(changed)
if '--write' in sys.argv:
    with open(TEXTS, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write('\n')
