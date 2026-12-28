# Οι κανόνες του Όρθρου από τα λειτουργικά βιβλία (.cache/menaion: Μηναίον· .cache/service-books: Τριώδιον, Πεντηκοστάριον,
# Οκτώηχος), για όσες ημέρες δεν έχουν φυλλάδα. Το χρησιμοποιεί το matins-canons.py.
# Κάθε ωδή: λίστα από κομμάτια (ένα ανά κανόνα) {name, tone, mel, items}· items: ('heir'|'end'|'trop'|'verse'|'glory'|
# 'both', ετικέτα, κείμενο).
import collections, html as H, os, re

from canon_booklets import HEIRMOI, ODE, ROOT, TONE, TONES, bare, canon_name, mono

MENAION = os.path.join(ROOT, '.cache/menaion')
BOOKS = os.path.join(ROOT, '.cache/service-books')


def tokens(path):
    """Τα κόκκινα (R) και μαύρα (b) κομμάτια της σελίδας, με τη σειρά τους."""
    t = open(path, encoding='utf-8').read().replace('<span class="break"> </span>', '¶').replace('</p>', '¶').replace('ˊ', '´')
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
    x = re.sub(r"(?<=\w)['´ʹˊ’](?=\s|\w|$)", '᾿', x.replace('«', '').replace('»', ''))
    x = re.sub(r'\s+', ' ', x).strip()
    return x if re.search(r'[.;!·…]$', x) else x.rstrip(' ,') + '.'


END = re.compile(r'[.;!·…»]\s*»?$')
STOP = re.compile(r'Κοντάκιον|Οἶκος|Σ ?Υ ?Ν ?Α ?Ξ|Συναξ|Στίχοι|Ἐξαποστ|Φωταγωγ|Μακαρισμ|Ἀπόστιχ|Εἰς τοὺς Αἴν|ΕΙΣ ΤΟΥΣ|Τυπικ|Ἡ Τιμιωτ|ΕΝ Τῼ|Μεγαλυνάρι')
ODE2 = re.compile(r"(?:[ᾨᾠὨᾩᾡὩ]|Ω)δ[^\W\d_] +(στ|[α-θϚϛςἠἡή])(?![^\W\d_])")
TONE2 = re.compile(r"Ἦχος\s*(πλ\.\s*[α-δ]|βαρὺς|βαρύς|[α-δ])(?![^\W\d_])")
LAB = re.compile(r'(Σταυροθεοτοκίον|Θεοτοκίον|Τριαδικ[όὸ]ν|Νεκρώσιμον|Μαρτυρικ[όὸ]ν|Ἀναστάσιμον)')


def tone_of(x):
    m = TONE2.search(x)
    if not m:
        return None, x
    t = re.sub(r'\s+', ' ', m.group(1)).replace('βαρὺς', 'βαρύς').replace('πλ.', 'πλ. ').replace('  ', ' ')
    return TONES[t], re.sub(r"^[ˊ'´΄. ,]+", '', x[m.end():])


def who(head, fallback):
    head = re.sub(r"(?<=\w)[ˊ']", '´', head).replace(', ', '. ')
    n = canon_name(TONE2.sub(' ', head))
    return re.sub(r" *(Ποίημα|Ήχος|τριών Παίδων).*$", '', n) if n else fallback


def parse(toks, fallback):
    """{ωδή: [κομμάτι]} και τα μεσώδια καθίσματα μετά την γ΄ ωδή: [(ετικέτα, ήχος, μέλος, κείμενο|None)]."""
    odes = collections.OrderedDict()
    meso = []
    cur = None       # το τρέχον κομμάτι
    head = []        # τα κόκκινα της επικεφαλίδας
    mode = None      # None | 'canon' | 'meso' | 'off'
    one = None
    heir = False
    m_lab = m_tone = m_mel = ''
    started = False
    names = {}
    for k, x in toks:
        if k == 'R':
            o = ODE2.search(x) if len(x) < 220 and not re.search(r'Στιχολογ|Μακαρισμ|Κάθισμα|Τυπικ', x) else None
            if o and re.search(r'(γ|δ|ε|ζ)\S? καὶ', x[o.start():]):
                o = None
            if o:
                off = mode == 'off'
                started, mode = True, 'canon'
                on = re.sub('[ἠἡή]', 'η', o.group(1).replace('στ', 'ϛ').replace('Ϛ', 'ϛ').replace('ς', 'ϛ'))
                if on == 'ϛ' and off and 'ϛ' in odes:
                    on = 'ζ'  # (τυπογραφικό: μετά το συναξάριο)
                full = ' . '.join(head + [x])
                blocks = odes.setdefault(on, [])
                i = len(blocks)
                nm = who(ODE2.sub(' ', full), None)
                if 'αμβικ' in bare(full):
                    nm = nm or 'Της εορτής'
                nm = nm or names.get(i) or fallback
                names.setdefault(i, nm)
                prev = cur
                t, rest = tone_of(x[o.end():])
                cur = {'name': nm, 'tone': t or (prev or {}).get('tone', '') if not blocks or t else (blocks[-1]['tone']), 'mel': '', 'items': [], 'head': full}
                if t is None and not blocks and prev:
                    # (Μαΐου–Ιουνίου: ο ήχος γράφεται μόνο στην α΄ ωδή.)
                    cur['tone'] = next((b['tone'] for v in odes.values() for b in v[i:i + 1]), prev['tone'])
                blocks.append(cur)
                head, one = [], None
                heir = bool(re.search(r'Ε[ἱἰ]ρμ', rest if t else x[o.end():]))
                continue
            if mode == 'canon' and re.match(r'(Ὁ )?Κάθισμα|Καθίσματα|Μεσ[ῴώ]διον', x) and cur is not None:
                mode, m_mel, m_lab, m_tone = 'meso', '', '', ''
                if not odes.get('γ'):
                    mode = 'off'
                m_lab = who(re.sub(r'Κάθισμα', '', x), '')
                t, rest = tone_of(x)
                if t:
                    m_tone, m_mel = t, rest
                continue
            if mode == 'meso':
                if re.match(r'\(?Δίς', x):
                    continue
                if re.match(r'Δόξα', x):
                    meso.append(('gb' if 'Καὶ νῦν' in x else 'glory', '', '', ''))
                elif re.match(r'Καὶ νῦν', x):
                    meso.append(('both', '', '', ''))
                lm = LAB.search(x)
                t, rest = tone_of(x)
                n = None if re.search('Ἦχος ὁ αὐτός|Ὅμοιον|Κοντάκ', x) else who(x, None)
                if lm or n:
                    m_lab, m_mel = (mono(lm.group(0)) if lm else n), ''
                if t:
                    m_tone, m_mel = t, rest
                elif not lm and not n and not re.match(r'Δόξα|Καὶ νῦν|Ἕτερον', x) and len(x) < 60:
                    m_mel = x
                if STOP.search(x) and not re.search(r'Κάθισμα', x):
                    mode = 'off'
                continue
            if mode == 'canon' and re.match(r'(Ἕτερος|Ἄλλος)\W*$', x) and cur is not None:
                on = list(odes)[-1]
                n = names.setdefault(len(odes[on]), fallback)
                cur = {'name': n, 'tone': next((v[len(odes[on])]['tone'] for v in odes.values() if len(v) > len(odes[on])), cur['tone']), 'mel': '', 'items': [], 'head': x}
                odes[on].append(cur)
                continue
            if STOP.search(x):
                if started:
                    mode, head = 'off', []
                    if re.search(r'Ἐξαποστ|Φωταγωγ|Εἰς τοὺς Αἴν|Τυπικ|ΕΝ Τῼ', x):
                        break
                continue
            if re.search(r'[Κκ]αν[ὼώ]ν|Ἕτερος', x):
                if started and mode == 'canon' and cur is not None and cur['items']:
                    # Επικεφαλίδα άλλου κανόνα μέσα στην ωδή (χωρίς «ᾨδή»): το επόμενο κομμάτι.
                    head, mode = [x], 'head'
                else:
                    head = [x]
                    mode = 'head' if mode != 'off' or not started else mode
                continue
            if mode == 'head':
                if re.match(r'Ὁ αὐτός|Εἱρμὸς ὁ αὐτός', x) or tone_of(x)[0]:
                    on = list(odes)[-1] if odes else None
                    if on:
                        nm = who(' . '.join(head), None) or names.get(len(odes[on])) or fallback
                        names.setdefault(len(odes[on]), nm)
                        t, rest = tone_of(x)
                        cur = {'name': nm, 'tone': t or cur['tone'], 'mel': '', 'items': [], 'head': ' . '.join(head)}
                        odes[on].append(cur)
                        head, mode, heir = [], 'canon', bool(re.search(r'Ε[ἱἰ]ρμ', rest if t else ''))
                        continue
                head.append(x)
                continue
            if mode != 'canon' or cur is None:
                continue
            if re.search(r'Ε[ἱἰ]ρμ[ὸό]ς', x):
                t, _ = tone_of(x)
                heir = True
                if t:
                    cur['tone'] = t
                continue
            t, rest = tone_of(x)
            if t:
                if cur['items'] and (rest or canon_name(x)):
                    pass
                cur['tone'] = t
                if rest and len(rest) < 60:
                    cur['mel'] = rest
                continue
            if re.match(r'Δόξα', x):
                cur['items'].append(('gb' if 'Καὶ νῦν' in x else 'glory', '', ''))
                lm = LAB.search(x)
                one = mono(lm.group(0)) if lm else None
                continue
            if re.match(r'Καὶ νῦν', x):
                cur['items'].append(('both', '', ''))
                lm = LAB.search(x)
                one = mono(lm.group(0)) if lm else None
                continue
            lm = LAB.search(x)
            if lm:
                one = mono(lm.group(0)).replace('Σταυροθεοτοκίον', 'Θεοτοκίον')
                continue
            n = canon_name(x)
            if (n or re.match(r'(Το[ῦὺ]|Τῆς|Τῶν) ', x)) and any(i[0] == 'trop' for i in cur['items']) and len(x) < 60:
                # «Τοῦ Βαρνάβα.» μέσα στην ωδή: ο επόμενος κανόνας.
                on = list(odes)[-1]
                n = names.setdefault(len(odes[on]), n or mono(x.strip(' .')))
                cur = {'name': n, 'tone': cur['tone'], 'mel': '', 'items': [], 'head': x}
                odes[on].append(cur)
                continue
            if not cur['items'] and len(x) < 70 and not re.match(r'Ποίημα|Ἰαμβικ|\(', x):
                cur['mel'] = x.strip(' .')
            continue
        # ── μαύρα ──
        if mode == 'meso':
            if re.match(r'Δόξα.{0,12}Καὶ νῦν', x):
                meso.append(('gb', '', '', ''))
            elif re.match(r'Δόξα\W*$|Δόξα\.\.', x):
                meso.append(('glory', '', '', ''))
            elif re.match(r'Καὶ νῦν\W*$|Καὶ νῦν\.\.', x):
                meso.append(('both', '', '', ''))
            elif len(x) > 30:
                meso.append((m_lab, m_tone, m_mel, clean(x)))
                m_mel = ''
                m_lab = '' if m_lab == 'Θεοτοκίον' else m_lab
            continue
        if mode != 'canon' or cur is None:
            continue
        if re.match(r'\[?Δόξα\W*(Καὶ νῦν\W*)?$|Δόξα\.\.|Δόξα Πατρ', x) and len(x) < 60:
            cur['items'].append(('gb' if 'Καὶ νῦν' in x else 'glory', '', ''))
            continue
        if re.match(r'Καὶ νῦν\W*$|Καὶ νῦν\.\.', x):
            cur['items'].append(('both', '', ''))
            continue
        if re.match(r'Αἰνοῦμεν, εὐλογοῦμεν', x):
            continue
        if re.match(r'(Δόξα σοι,? ὁ Θεὸς ἡμῶν|Εὐλογοῦμεν Πατέρα|Δόξα τῇ ἁγίᾳ|Ὑπεραγία Θεοτόκε σῶσον|Ἅγι\S+ τοῦ Θεοῦ,? πρ)', x) and len(x) < 110:
            cur['items'].append(('verse', '', x))
            continue
        prev = cur['items'][-1] if cur['items'] else None
        if heir and prev and prev[0] in ('heir', 'end') and not END.search(prev[2]):
            cur['items'][-1] = (prev[0], '', prev[2] + ' ' + x)
            heir = not END.search(x)
            continue
        if not heir and not prev and x.startswith('«') and len(x) > 45:
            heir = True
        if heir:
            kind = 'end' if any(i[0] == 'trop' for i in cur['items']) else 'heir'
            cur['items'].append((kind, '', x))
            heir = not END.search(x)
            continue
        if prev and prev[0] == 'trop' and not END.search(prev[2]):
            cur['items'][-1] = (prev[0], prev[1], prev[2] + ' ' + x)
            continue
        # (Η ακροστιχίδα: μία σύντομη γραμμή πριν από την ωδή.)
        if len(x) < 45 and END.search(x) and not prev:
            continue
        cur['items'].append(('trop', one, x))
        one = None
    for o in list(odes):
        odes[o] = [b for b in odes[o] if any(i[0] in ('trop', 'heir', 'end') for i in b['items'])]
        for b in odes[o]:
            b['items'] = [(k, l, clean(t) if t else t) for k, l, t in b['items']]
        if not odes[o]:
            del odes[o]
    return odes, meso


def menaion(mmdd, fallback):
    toks = tokens(os.path.join(MENAION, mmdd + '.html'))
    i = next((i for i, (k, x) in enumerate(toks) if k == 'R' and re.search(r'ΟΡΘΡ', x)), 0)
    return parse(toks[i:], fallback)


def orthros(page, n):
    """Ο n-οστός Όρθρος (0…) μιας σελίδας του Τριωδίου/Πεντηκοσταρίου."""
    toks = tokens(os.path.join(BOOKS, page))
    at = [i for i, (k, x) in enumerate(toks) if re.match(r'ΕΙΣ ΤΟΝ ΟΡΘΡΟΝ', x)]
    end = next((i for i in range(at[n] + 1, len(toks)) if re.match(r'ΕΝ Τῼ ΕΣΠ|ΕΙΣ ΤΟΝ ΟΡΘ|ΕΝ Τῼ ΜΕΓ', toks[i][1])), len(toks))
    return toks[at[n]:end]


def full_heirmos(incipit, extra=()):
    key = bare(incipit)
    best = [(n, t) for h in HEIRMOI.values() for t, n in h.items() if len(key) >= 6 and bare(t).startswith(key)]
    if not best:
        best = [(1, t) for t in extra if len(key) >= 6 and bare(t).startswith(key)]
    return max(best)[1] if best else None
