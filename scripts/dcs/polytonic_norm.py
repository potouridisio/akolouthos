# Διορθώνει λάθη τονισμού που ήρθαν από τις πηγές (ή από λέξεις σε άλλη θέση στη φράση) στα πολυτονικά κείμενα:
#  1. «᾽Ιησοῦ» (απόστροφος αντί για πνεύμα πριν από κεφαλαίο φωνήεν) → «Ἰησοῦ»
#  2. αρχικό ρ χωρίς δασεία → ῥ (εκτός από αριθμούς: ρκ΄)
#  3. οξεία στη λήγουσα πριν από άλλη λέξη → βαρεία (όχι πριν από εγκλιτικό, όχι το ερωτηματικό τίς/τί)
#  4. βαρεία πριν από σημείο στίξης → οξεία
# Αναφέρει (δε διορθώνει) λέξεις που αρχίζουν από φωνήεν χωρίς πνεύμα.
# Χρήση (από τη ρίζα του repo): python -I scripts/dcs/polytonic_norm.py [--write]
# Σειρά: typo-fixes.cjs → polytonic.py → polytonic_apply.py --write → apolytikia-fixes.cjs --write → matins-extras.py --write
#        → polytonic_norm.py --write (πάντα τελευταίο).
import json, re, sys, os, collections
import unicodedata as U

ACUTE, GRAVE, PSILI, DASIA = '́', '̀', '̓', '̔'
VOW = set('αεηιουω')
DIPH = {'αι', 'ει', 'οι', 'υι', 'αυ', 'ευ', 'ου', 'ηυ'}
ENCL = {'μου', 'σου', 'μοι', 'σοι', 'με', 'σε', 'τισ', 'τι', 'τινοσ', 'τινι', 'τινα', 'εστι', 'εστιν', 'εισι', 'εισιν',
        'ποτε', 'πωσ', 'που', 'γε', 'τε', 'τοι', 'περ', 'φησι', 'φησιν', 'ειμι', 'εσμεν', 'εστε'}
PROCL = {'και', 'διο', 'προσ', 'επι', 'παρα', 'δια', 'μετα', 'εκτοσ', 'περι', 'υπο', 'απο', 'υπερ', 'κατα', 'συν', 'αλλα', 'αντι', 'ανα', 'αμα', 'ουδε', 'μηδε', 'ωσπερ', 'καθωσ', 'οπωσ', 'ινα'}
L = r'[Ͱ-Ͽἀ-῿̀-ͯ]'
WORD = re.compile(r'(?<![Ͱ-Ͽἀ-῿̀-ͯ])[Ͱ-Ͽἀ-῿][Ͱ-Ͽἀ-῿̀-ͯ]*')
APOS_BREATH = {'᾽': PSILI, '᾿': PSILI, 'ʼ': PSILI, '῾': DASIA}
NOT_LETTER = set('ʹ͵;΄΅·᾽᾿῀῁῍῎῏῝῞῟῭΅`´῾')

def bare(w):
    return ''.join(c for c in U.normalize('NFD', w) if not U.combining(c)).lower().replace('ς', 'σ')

def is_word(w):
    return any(c not in NOT_LETTER for c in w)

def has_breath(n):
    return PSILI in n or DASIA in n

def final_acute_to_grave(n):
    """n σε NFD. Οξεία στη λήγουσα → βαρεία."""
    a = n.rfind(ACUTE)
    if a < 0: return n
    # «βοῶμέν σου»: ο δεύτερος τόνος (εγκλιτικού) μένει οξεία· «ἰσχύϊ»: το ϊ δεν κάνει δίφθογγο, ο τόνος δεν είναι στη λήγουσα.
    if '\u0342' in n[:a] or '\u0308' in n[a:]: return n
    rest = ''.join(c for c in n[a + 1:] if not U.combining(c)).lower()
    # (Ο τόνος στο πρώτο από δύο φωνήεντα: δεν είναι δίφθογγος, άρα δεν είναι στη λήγουσα: «νηδύι», «Θεοτόκε».)
    if any(ch in VOW for ch in rest) or n[-1] in '᾽᾿ʼ': return n
    return n[:a] + GRAVE + n[a + 1:]

def norm_segment(t, fix):
    """Κανόνες σε κομμάτι κειμένου χωρίς κώδικα. fix(rule, before, after) καταγράφει."""
    t = t.replace('\u0387', '·')  # (άνω τελεία του ελληνικού μπλοκ: μετρούσε για γράμμα της λέξης)
    # 1. απόστροφος/κορωνίδα πριν από κεφαλαίο φωνήεν στην αρχή λέξης → πνεύμα
    def apos(m):
        ap, word = m.group(1), m.group(2)
        n = U.normalize('NFD', word)
        if has_breath(n[:4]): return m.group(0)
        letters = [i for i, c in enumerate(n) if not U.combining(c)]
        pos = letters[0]
        if len(letters) > 1 and (n[letters[0]] + n[letters[1]]).lower() in DIPH and n[letters[1]].islower() and n[letters[0]].lower() != 'ι':
            pos = letters[1]
        new = U.normalize('NFC', n[:pos + 1] + APOS_BREATH[ap] + n[pos + 1:])
        fix('apos', m.group(0), new)
        return new
    t = re.sub(r'(?<![Ͱ-Ͽἀ-῿̀-ͯ])([᾽᾿ʼ῾])\s?([ΑΕΗΙΟΥΩΆΈΉΊΌΎΏ][Ͱ-Ͽἀ-῿̀-ͯ]*)', apos, t)

    ms = list(WORD.finditer(t))
    out, last = [], 0
    for i, m in enumerate(ms):
        w = m.group(0)
        n = U.normalize('NFD', w)
        if not is_word(w): continue
        after = t[m.end():]
        before = t[max(0, m.start() - 1):m.start()]
        numeral = before == '͵' or re.match(r'[΄ʹ]', after) is not None or re.match(r'\s*\(\d{3,4}\)', after) is not None
        elided = re.match(r"[᾽᾿ʼ'’]", after) is not None
        new = n
        # 2. αρχικό ρ → ῥ
        if not numeral and new[:1] in 'ρΡ' and new[1:2] != DASIA and len(bare(w)) > 1:
            new = new[0] + DASIA + new[1:]
        # 3. οξεία στη λήγουσα πριν από λέξη → βαρεία
        nxt = ms[i + 1] if i + 1 < len(ms) else None
        if not numeral and not elided and nxt is not None and re.fullmatch(r' +', t[m.end():nxt.start()]) and is_word(nxt.group(0)) \
                and bare(nxt.group(0)) not in ENCL and bare(w) not in ('τισ', 'τι') and new.count(ACUTE) == 1:
            new = final_acute_to_grave(new)
        if GRAVE in new and ('\u0342' in new[:new.rfind(GRAVE)] or any(c in VOW for c in bare(new[new.rfind(GRAVE) + 1:]))):
            new = new.replace(GRAVE, ACUTE)
        # 4. βαρεία πριν από στίξη → οξεία
        if GRAVE in new and re.match(r'\s*[,.·;:!»)·;]', after):
            new = new.replace(GRAVE, ACUTE)
        # 5. βαρεία πριν από εγκλιτικό → οξεία («ὁ παρασχών σοι»)
        # (Μόνο πριν από άτονο εγκλιτικό, και όχι σε προθέσεις/μόρια: «πρὸς σέ», «καὶ σέ» μένουν.)
        if GRAVE in new and nxt is not None and re.fullmatch(r' +', t[m.end():nxt.start()]) and bare(nxt.group(0)) in ENCL                 and not re.search('[̀-̂͂]', U.normalize('NFD', nxt.group(0))) and bare(w) not in PROCL                 and sum(1 for c in bare(w) if c in VOW) >= 2:
            new = new.replace(GRAVE, ACUTE)
        new = U.normalize('NFC', new)
        if new != w:
            fix('rho' if DASIA in new and DASIA not in n and new[:1] in 'ῬῥΡρ' else 'grave' if GRAVE in U.normalize('NFD', new) and GRAVE not in n else 'acute', w, new)
            out.append(t[last:m.start()]); out.append(new); last = m.end()
    out.append(t[last:])
    return ''.join(out)

CODE = re.compile(r'\$\{[^}]*\}')

# Λάθη πηγών που δεν πιάνει κανένας κανόνας (μονοτονικά ή μισά μέσα σε πολυτονικό κείμενο).
PHRASES = [
    ('ἑαυτόῖς', 'ἑαυτοῖς'),
    ('Ἄγγέλων', 'Ἀγγέλων'),
    ('Ἂγγέλων', 'Ἀγγέλων'),
    ('ἡ οργὴ', 'ἡ ὀργὴ'),
    ('τῶν ειδώλων', 'τῶν εἰδώλων'),
    (' ϋλην ', ' ὕλην '),
    (' ϋλης ', ' ὕλης '),
    ('ῥείθροις, ἐν ῷ ', 'ῥείθροις, ἐν ᾧ '),
    ('ὁρμὴν αναιρῶν', 'ὁρμὴν ἀναιρῶν'),
    ('Ἡ αγεώργητος', 'Ἡ ἀγεώργητος'),
    ('τοῖς αΰλοις', 'τοῖς ἀΰλοις'),
    ('ἂν εκεῖ', 'ἂν ἐκεῖ'),
    ('ἑνιζομένην Ούσίᾳ', 'ἑνιζομένην Οὐσίᾳ'),
    ('κρασπέδου σου, ίάσω', 'κρασπέδου σου, ἰάσω'),
    ('Τοὺ Προφήτου σου Αγγαίου', 'Τοῦ Προφήτου σου Ἀγγαίου'), ('σε δυσωπούμεν· Σώσον', 'σε δυσωποῦμεν· Σῶσον'),
    ('Αβδιοὺ', 'Ἀβδιοὺ'), ('ἐν αῦτῷ', 'ἐν αὐτῷ'), ('Ησαΐαν', 'Ἡσαΐαν'), ("'Αβραὰμ τὴν θυσίαν", 'Ἀβραὰμ τὴν θυσίαν'),
    ('Ηρῴδ', 'Ἡρῴδ'), ('Ιεροσολύμοις', 'Ἱεροσολύμοις'), ('τὴ οἰκουμένῃ', 'τῇ οἰκουμένῃ'),
    ('ταὶς πρὸς Θεόν σου προσευχαίς', 'ταῖς πρὸς Θεόν σου προσευχαῖς'),
    # Η αναφορική αντωνυμία στην απόλυση («…, οὗ/ἧς/ὧν καὶ τὴν μνήμην ἐπιτελοῦμεν»), όχι το «οὐ».
    (', οὐ καὶ τὴν μνήμην', ', οὗ καὶ τὴν μνήμην'), (', ου καὶ τὴν μνήμην', ', οὗ καὶ τὴν μνήμην'),
    (', ων καὶ τὴν μνήμην', ', ὧν καὶ τὴν μνήμην'), (', ης καὶ τὴν μνήμην', ', ἧς καὶ τὴν μνήμην'),
    ("Τῌ Δ'΄ τΟΥ αΥΤΟΥ μΗΝΟΣ", 'Τῇ Δ΄ τοῦ αὐτοῦ μηνός'), ('Τῇ Ϛ΄ τΟΥ αΥΤΟΥ μΗΝΟΣ', 'Τῇ Ϛ΄ τοῦ αὐτοῦ μηνός'),
    ("Τῌ ΙΗ'΄ τΟΥ αΥΤΟΥ μΗΝΟΣ", 'Τῇ ΙΗ΄ τοῦ αὐτοῦ μηνός'),
    # Όπως στα βιβλία και στις φυλλάδες: «Σοί, Κύριε» (τονισμένο), «Εἷς ἅγιος, εἷς Κύριος» (το αριθμητικό), «Ἀλληλούϊα».
    ('Σοι, Κύριε', 'Σοί, Κύριε'), ('Εἰς ἅγιος, εἰς Κύριος', 'Εἷς ἅγιος, εἷς Κύριος'),
    ('Ἀλληλούια', 'Ἀλληλούϊα'), ('ἀλληλούια', 'ἀλληλούϊα'),
    # Όπως σε όλες τις φυλλάδες (καμία δεν έχει τη μακρά μορφή του Ιερατικού).
    ('Τὴν Θεοτόκον καὶ μητέρα τοῦ φωτὸς ἐν ὕμνοις τιμῶντες μεγαλύνωμεν', 'Τὴν Θεοτόκον ἐν ὕμνοις μεγαλύνομεν'),
    ('βασιλίσκον ἐπιβήσει', 'βασιλίσκον ἐπιβήσῃ'),  # Ψαλμ. 90,13 (LXX· οι φυλλάδες κατά κανόνα)
    ('Ἐπίτευσα, διὸ ἐλάλησα', 'Ἐπίστευσα, διὸ ἐλάλησα'),  # Ψαλμ. 115, 1 (τυπογραφικό του Ψαλτηρίου)
    ('Δόξα τῇ ἁγίᾳ αὐτοῦ τριημέρῳ ἐγέρσει', 'Δόξα τῇ αὐτοῦ τριημέρῳ ἐγέρσει'),  # φυλλάδες (53/0)
]

def norm(t, fix):
    for a, b in PHRASES:
        if a in t: fix('phrase', a, b); t = t.replace(a, b)
    parts, last, out = CODE.finditer(t), 0, []
    for m in parts:
        out.append(norm_segment(t[last:m.start()], fix)); out.append(m.group(0)); last = m.end()
    out.append(norm_segment(t[last:], fix))
    return ''.join(out)

def missing_breath(t):
    for m in WORD.finditer(t):
        n = U.normalize('NFD', m.group(0))
        if not is_word(m.group(0)): continue
        letters = [c for c in n if not U.combining(c)]
        if not letters or letters[0].lower() not in VOW: continue
        if not re.search('[̀-ͯ]', n): continue  # μονοτονική ή χωρίς σημάδια (π.χ. αριθμός): όχι εδώ
        if not has_breath(n[:6]):
            yield m.group(0)

if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    WRITE = '--write' in sys.argv
    counts = collections.Counter(); samples = collections.defaultdict(collections.Counter); nobreath = collections.Counter()
    def fix(rule, a, b):
        counts[rule] += 1; samples[rule][(a, b)] += 1
    def go(t):
        for w in missing_breath(t): nobreath[w] += 1
        return norm(t, fix)

    SKIP_KINDS = {'heading', 'kathisma'}
    path = 'src/data/imported/dcs.json'
    data = json.load(open(path, encoding='utf8'))
    def walk(o):
        if isinstance(o, dict):
            if isinstance(o.get('text'), str) and o.get('kind') not in SKIP_KINDS: o['text'] = go(o['text'])
            for k, v in o.items():
                if k != 'text': walk(v)
        elif isinstance(o, list):
            for v in o: walk(v)
    walk(data['days'])
    if WRITE: open(path, 'w', encoding='utf8', newline='\n').write(json.dumps(data, ensure_ascii=False, separators=(',', ':')))

    path = 'src/data/imported/psalter.json'
    ps = json.load(open(path, encoding='utf8'))
    def walkp(o):
        if isinstance(o, dict):
            for k, v in o.items():
                if k == 'verses' and isinstance(v, list):
                    for i, x in enumerate(v):
                        if isinstance(x, str): v[i] = go(x)
                else: walkp(v)
        elif isinstance(o, list):
            for v in o: walkp(v)
    walkp(ps)
    if WRITE: open(path, 'w', encoding='utf8', newline='\n').write(json.dumps(ps, ensure_ascii=False, separators=(',', ':')))

    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import polytonic_ts
    for f in polytonic_ts.files():
        src = open(f, encoding='utf8').read()
        out, last = [], 0
        for start, end, t, tpl in polytonic_ts.literals(f, src):
            n = go(t)
            if n == t: continue
            q = '`' if tpl else "'"
            out.append(src[last:start]); out.append(q + n + q); last = end
        out.append(src[last:])
        out = ''.join(out)
        if WRITE and out != src: open(f, 'w', encoding='utf8', newline='\n').write(out)

    print(dict(counts))
    for r, c in samples.items():
        print(r, len(c), c.most_common(25))
    print('χωρίς πνεύμα', len(nobreath), nobreath.most_common(60))
    if not WRITE: print('(δοκιμή: --write για να γραφτούν)')
