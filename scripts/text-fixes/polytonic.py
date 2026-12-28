# Πολυτονισμός των κειμένων της εφαρμογής από πολυτονικές πηγές, χωρίς να αλλάζει λέξη ή στίξη:
# 1) ευθυγράμμιση λέξη προς λέξη με το απόσπασμα της πηγής (4-grams → περιοχή → difflib),
# 2) για όσες λέξεις μείνουν: λεξικό μονοτονική μορφή → πολυτονική, μόνο αν είναι μονοσήμαντο στις πηγές.
# Πηγές (εκτός git): .cache/booklets (φυλλάδες), .cache/greek-texts, .cache/menaion (Μηναίο), .cache/service-books (Απόστολος,
# Ευαγγέλιο, Ψαλτήριο, Ωρολόγιο, Οκτώηχος, Τριώδιο, Πεντηκοστάριο). Χειρόγραφες μορφές: polytonic_overrides.py.
# Χρήση (από τη ρίζα του repo): python -I scripts/text-fixes/polytonic.py .cache/polytonic.json
#   → για κάθε κείμενο η πολυτονική μορφή και όσες λέξεις έμειναν χωρίς (πρέπει να είναι καμία). Μετά: polytonic_apply.py
import json, glob, unicodedata as U, re, html, collections, sys, os, difflib
sys.stdout.reconfigure(encoding='utf-8')

APOS = "᾽’'᾿ʼ"
WORD = re.compile(r"[\w" + APOS + r"̀-ͯ]+")
GREEK = re.compile(r'[Ͱ-Ͽἀ-῿]')

def bare(w):
    s = U.normalize('NFD', w)
    s = ''.join(c for c in s if not U.combining(c))
    s = s.lower().replace('ς', 'σ')
    return re.sub(r'[' + APOS + r']', '', s)

def mono(w):
    """Η μονοτονική μορφή (όπως γράφεται στην εφαρμογή): ένας τόνος, διαλυτικά, χωρίς πνεύματα/υπογεγραμμένη."""
    s = U.normalize('NFD', w)
    out = []
    for c in s:
        o = ord(c)
        if o in (0x313, 0x314, 0x345): continue  # ψιλή, δασεία, υπογεγραμμένη
        if o in (0x300, 0x342): c = '́'     # βαρεία, περισπωμένη → οξεία
        out.append(c)
    s = U.normalize('NFC', ''.join(out)).lower()
    s = s.replace('ς', 'σ')
    s = re.sub(r'[' + APOS + r']', "'", s)
    # μονοσύλλαβα χωρίς τόνο στο μονοτονικό (ο, η, οι, αι...) πολλές φορές έχουν τόνο στο πολυτονικό: κλειδί και χωρίς τόνο
    return s

def mono_key(w):
    return mono(w)

# ─── Πηγές ───
def page_text(path):
    s = open(path, 'rb').read().decode('utf8', 'replace')
    s = re.sub(r'(?is)<(script|style).*?</\1>', ' ', s)
    s = re.sub(r'<[^>]+>', ' ', s)
    return html.unescape(s)

# Λεξικό: μονοτονική μορφή → πολυτονικές μορφές (με οξεία στη θέση της βαρείας).
def grave_to_acute(w):
    return U.normalize('NFC', U.normalize('NFD', w).replace('̀', '́'))
def norm_form(w):
    return re.sub('[' + APOS + ']', '᾽', grave_to_acute(w).lower())
def loose_key(w):
    """Χωρίς κανέναν τόνο: για λέξεις που η εφαρμογή γράφει άτονες (γαρ, προς, συν, δις)."""
    return bare(w) + ("'" if any(c in APOS for c in w) else '')
def iota_only_inside(c):
    """Οι μορφές διαφέρουν μόνο σε υπογεγραμμένη μέσα στη λέξη (σώζω/σῴζω), όχι στην κατάληξη (ἡμέρα/ἡμέρᾳ)."""
    nf = [U.normalize('NFD', f) for f in c]
    if len({f.replace('ͅ', '') for f in nf}) != 1: return False
    for f in nf:
        i = f.rfind('ͅ')
        if i >= 0 and not any(ch.lower() in 'αεηιουω' for ch in f[i + 1:]): return False
    return True

def dominant(c, minn=3):
    if not c: return None
    (best, n), = c.most_common(1)
    if n / sum(c.values()) >= 0.97 and n >= minn: return best
    if len(c) > 1 and n >= minn and iota_only_inside(c): return best
    return None


import pickle
N = 4
IDX = '.cache/polytonic-index.pkl'  # το ευρετήριο των πηγών (σβήστε το αν αλλάξουν οι πηγές)
def build():
    docs = []
    for f in glob.glob('.cache/booklets/blocks/**/*.json', recursive=True):
        docs.append(' \n '.join(b.get('x', '') for b in json.load(open(f, encoding='utf8'))))
    for f in (glob.glob('.cache/greek-texts/pages/**/*.htm*', recursive=True) + glob.glob('.cache/menaion/*.html')
              + glob.glob('.cache/service-books/**/*.html', recursive=True)):
        docs.append(page_text(f))

    toks = []      # (πολυτονική λέξη ή None, bare)
    POLY = re.compile(r'[ἀ-῿]')
    skipped = 0
    for d in docs:
        # Πολυτονική σελίδα: αρκετά πολυτονικά γράμματα. Αλλιώς (μονοτονική) οι λέξεις μόνο για το ταίριασμα.
        g = len(GREEK.findall(d)); pol = len(POLY.findall(d))
        is_poly = g > 0 and pol / g > 0.05
        if not is_poly: skipped += 1
        for m in WORD.finditer(d):
            w = m.group(0)
            if not GREEK.search(w): continue
            toks.append((w if is_poly else None, bare(w)))
        toks.append((None, '¦'))
    print('μονοτονικές σελίδες', skipped, 'από', len(docs), file=sys.stderr)
    print('tokens', len(toks), file=sys.stderr)

    BW = [b for _, b in toks]
    N = 4
    grams = collections.defaultdict(list)
    for i in range(len(BW) - N + 1):
        g = tuple(BW[i:i + N])
        if '¦' in g: continue
        lst = grams[g]
        if len(lst) < 40: lst.append(i)

    lex = collections.defaultdict(collections.Counter)
    lex2 = collections.defaultdict(collections.Counter)
    for w, b in toks:
        if w:
            f = norm_form(w)
            lex[mono_key(w)][f] += 1
            lex2[loose_key(w)][f] += 1

    # Διφορούμενες (π.χ. τη → τῇ/τὴ, ημέρα → ἡμέρα/ἡμέρᾳ): από τη γειτονική λέξη, όπως στις πηγές.
    AMB = {k for k, c in lex.items() if dominant(c) is None and sum(c.values()) >= 3}
    big_prev = collections.defaultdict(collections.Counter)
    big_next = collections.defaultdict(collections.Counter)
    for i, (w, b) in enumerate(toks):
        if not w: continue
        k = mono_key(w)
        if k not in AMB: continue
        f = norm_form(w)
        if i > 0 and toks[i - 1][1] != '¦': big_prev[(toks[i - 1][1], k)][f] += 1
        if i + 1 < len(toks) and toks[i + 1][1] != '¦': big_next[(k, toks[i + 1][1])][f] += 1
    print('διφορούμενες', len(AMB), file=sys.stderr)
    return toks, BW, grams, lex, lex2, AMB, big_prev, big_next

if os.path.exists(IDX):
    toks, BW, grams, lex, lex2, AMB, big_prev, big_next = pickle.load(open(IDX, "rb"))
else:
    toks, BW, grams, lex, lex2, AMB, big_prev, big_next = build()
    pickle.dump((toks, BW, grams, dict(lex), dict(lex2), AMB, dict(big_prev), dict(big_next)), open(IDX, "wb"), protocol=5)

def lex_form(word, prev=None, nxt=None):
    k = mono_key(word)
    c = lex.get(k)
    if '́' not in U.normalize('NFD', word):  # άτονη στην εφαρμογή (γαρ, προς, τη): χωρίς τόνο
        f = dominant(lex2.get(loose_key(word)))
        if f: return f
    if c:
        f = dominant(c)
        if f: return f
        cands = []
        if prev: cands.append(dominant(big_prev.get((prev, k)), 2))
        if nxt: cands.append(dominant(big_next.get((k, nxt)), 2))
        cands = [x for x in cands if x]
        if cands and all(x == cands[0] for x in cands): return cands[0]
        return None
    return dominant(lex2.get(loose_key(word)))

exec(open(os.path.join(os.path.dirname(os.path.abspath(sys.argv[0])), 'polytonic_overrides.py'), encoding='utf8').read())

# ─── Κείμενα της εφαρμογής ───
texts = {}
SKIP_KINDS = {'heading', 'kathisma'}  # επικεφαλίδες: μονοτονικές, όπως οι τίτλοι
def walk(o, ctx):
    if isinstance(o, dict):
        if isinstance(o.get('text'), str) and o.get('kind') not in SKIP_KINDS: texts.setdefault(o['text'], ctx)
        for k, v in o.items():
            if k != 'text': walk(v, ctx if len(ctx) >= 2 else ctx + (k,))
    elif isinstance(o, list):
        for v in o: walk(v, ctx)
d = json.load(open('.cache/texts.json', encoding='utf8'))['days']
for day, s in d.items(): walk(s, ('original',))
p_ = json.load(open('src/data/books/psalter.json', encoding='utf8'))
def walkp(o):
    if isinstance(o, dict):
        for k, v in o.items():
            if k == 'verses': [texts.setdefault(x, ('psalter', '')) for x in v if isinstance(x, str)]
            else: walkp(v)
    elif isinstance(o, list): [walkp(v) for v in o]
walkp(p_)
# Σταθερά κείμενα στα .ts: μόνο όσα λέγονται/ψάλλονται (polytonic_ts.py).
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import polytonic_ts
for f in polytonic_ts.files():
    src_ = open(f, encoding='utf8').read()
    for _, _, t, _ in polytonic_ts.literals(f, src_):
        texts.setdefault(t, ('ts', os.path.basename(f)))

ENCL = {'μου', 'σου', 'μοι', 'σοι', 'με', 'σε', 'τις', 'τι', 'τινος', 'τινι', 'τινα', 'εστι', 'εστιν', 'εισι', 'εισιν', 'ποτε', 'πως', 'που', 'γε', 'τε', 'τοι', 'περ', 'φησι', 'φησιν', 'ειμι', 'εσμεν', 'εστε'}
VOW = set('αεηιουω')

def match_case(src, form):
    """Κεφαλαίο/πεζό και απόστροφος όπως στο κείμενο της εφαρμογής (από την πηγή μόνο τόνοι και πνεύματα)."""
    if len(src) > 1 and src.isupper(): return src  # ΚΕΦΑΛΑΙΑ (ΤΟΥ ΑΥΤΟΥ ΜΗΝΟΣ): όπως είναι
    n = U.normalize('NFD', form)
    n = (n[0].upper() if src[:1].isupper() else n[0].lower()) + n[1:]
    ap = next((c for c in src if c in APOS), None)
    if ap: n = re.sub('[' + APOS + ']', ap, n)
    return U.normalize('NFC', n)

def to_grave_if_final(form):
    """Οξεία στη λήγουσα → βαρεία (μέσα στη φράση)."""
    n = U.normalize('NFD', form)
    letters = [i for i, c in enumerate(n) if not U.combining(c)]
    if not letters: return form
    # τελευταία συλλαβή: από το τελευταίο φωνήεν/δίφθογγο και μετά
    i = len(n) - 1
    acute = n.rfind('́')
    if acute < 0: return form
    rest = ''.join(c for c in n[acute + 1:] if not U.combining(c))
    if any(ch.lower() in VOW for ch in rest):  # υπάρχει φωνήεν μετά τον τόνο: όχι λήγουσα (εκτός δίφθογγου)
        if not (len(rest) >= 1 and rest[0].lower() in 'ιυ' and not any(c in VOW for c in rest[1:].lower())):
            return form
    return U.normalize('NFC', n[:acute] + '̀' + n[acute + 1:])

def bad_word(w):
    """Φωνήεν στην αρχή χωρίς πνεύμα (σε λέξη με τόνο): μισή/λάθος μορφή από πηγή («Υμεῖς», «Αγγαίου», «άλλὰ»)."""
    n = U.normalize('NFD', U.normalize('NFC', w))
    return n[:1].lower() in VOW and not re.search('[̓̔]', n[:6]) and re.search('[̀-ͅ]', n) is not None

def mono_text(s):
    """Πολυτονικό → μονοτονικό (όπως το mono.cjs): για να ξαναγίνει σωστά ένα κείμενο με μισές μορφές."""
    x = U.normalize('NFC', re.sub('[̀͂]', '́', re.sub('[̓̔ͅ]', '', U.normalize('NFD', s))))
    def w1(m):
        w = m.group(0)
        b = U.normalize('NFC', re.sub('[̀́͂]', '', U.normalize('NFD', w)))
        syl = len(re.findall(r'αι|ει|οι|υι|ου|αυ|ευ|ηυ|[αεηιουωϊϋ]', re.sub(r'[^α-ωϊϋΐΰ]', '', b.lower())))
        return b if syl == 1 and re.sub(r'[^\w]', '', w.lower()) not in ('ή', 'πού', 'πώς') else w
    return re.sub(r'[^\W\d_]+', w1, x)

def convert(t):
    global typos
    typos = []
    t = U.normalize('NFC', t)  # οξεία U+1F71… → τόνος: μονοτονικά γραμμένα με «πολυτονικούς» χαρακτήρες
    ms = list(WORD.finditer(t))
    words = [m.group(0) for m in ms]
    gb = [bare(w) for w in words]
    form = [None] * len(words)
    src = [None] * len(words)
    # περιοχές της πηγής με κοινά 4-grams
    if len(gb) >= N:
        votes = collections.Counter()
        for i in range(len(gb) - N + 1):
            for p in grams.get(tuple(gb[i:i + N]), ()):
                votes[(p - i) // 50] += 1
        tried = 0
        for (bucket, _) in votes.most_common(4):
            start = max(0, bucket * 50 - 30)
            end = min(len(BW), bucket * 50 + len(gb) + 80)
            sm = difflib.SequenceMatcher(None, gb, BW[start:end], autojunk=False)
            for a, b, n in sm.get_matching_blocks():
                if n < 3 and n < len(gb): continue  # μεμονωμένες λέξεις: όχι από άσχετο σημείο
                for k in range(n):
                    w = toks[start + b + k][0]
                    if w and form[a + k] is None and not bad_word(w) and not (len(w) > 1 and w.isupper()):  # (όχι μισές μορφές της πηγής: «Υμεῖς»)
                        form[a + k] = w; src[a + k] = 'align'
            # Πιθανά τυπογραφικά: ανάμεσα σε κοινά κομμάτια, λέξη που διαφέρει λίγο από την πηγή στην ίδια θέση.
            ops = sm.get_opcodes()
            for oi, (tag, i1, i2, j1, j2) in enumerate(ops):
                if tag != 'replace' or i2 - i1 > 3 or j2 - j1 > 4: continue
                before = oi > 0 and ops[oi - 1][0] == 'equal' and ops[oi - 1][2] - ops[oi - 1][1] >= 3
                after = oi + 1 < len(ops) and ops[oi + 1][0] == 'equal' and ops[oi + 1][2] - ops[oi + 1][1] >= 3
                if not (before and (after or i2 == len(gb))) and not (after and i1 == 0): continue
                ours = ' '.join(words[i1:i2]); theirs = [toks[start + j][0] for j in range(j1, j2)]
                if not all(theirs): continue
                if i2 - i1 == j2 - j1:
                    for k in range(i2 - i1):
                        if form[i1 + k] is None and difflib.SequenceMatcher(None, gb[i1 + k], BW[start + j1 + k]).ratio() >= 0.75:
                            typos.append((words[i1 + k], theirs[k]))
                elif ''.join(gb[i1:i2]) == ''.join(BW[start + j1:start + j2]):
                    typos.append((ours, ' '.join(theirs)))
            if all(form): break
    # Κώδικας μέσα σε template literal (${when === 'εσπέρα' ? …}): δεν αγγίζεται.
    code = [(m.start(), m.end()) for m in re.finditer(r'\$\{[^}]*\}', t)]
    for i, m in enumerate(ms):
        if any(a <= m.start() < b for a, b in code): form[i] = words[i]; src[i] = 'code'
    # Ήδη πολυτονική λέξη (από προηγούμενη εφαρμογή): μένει όπως είναι.
    # (Όχι αν αρχίζει από φωνήεν χωρίς πνεύμα: μισή μορφή από την πηγή, π.χ. «Υμεῖς», «άλλὰ».)
    for i, w in enumerate(words):
        nw = U.normalize('NFD', U.normalize('NFC', w))
        half = nw[:1].lower() in VOW and not re.search('[̓̔]', nw[:6])
        if form[i] is None and not half and (re.search('[ἀ-῿]', U.normalize('NFC', w)) or re.search('[̓̔͂̀ͅ]', nw)):
            form[i] = w; src[i] = 'kept'
    # μονές λέξεις
    for i, w in enumerate(words):
        if form[i] is None and GREEK.search(w):
            f = override(w, gb[i + 1] if i + 1 < len(gb) else None) or lex_form(w, gb[i - 1] if i > 0 else None, gb[i + 1] if i + 1 < len(gb) else None)
            if f:
                nxt_word = i + 1 < len(words) and t[ms[i].end():ms[i + 1].start()].strip() == ''
                if nxt_word and gb[i + 1] not in ENCL and gb[i] not in ('τισ', 'τι'):
                    f = to_grave_if_final(f)
                form[i] = f; src[i] = 'lex'
    def numeral(i):  # ελληνικός αριθμός (αχπς΄, ͵αψοα΄, αφιε (1515)): χωρίς τόνους και πνεύματα
        after = t[ms[i].end():ms[i].end() + 8]
        return t[ms[i].start() - 1:ms[i].start()] == '͵' or after.startswith('΄') or re.match(r'\s*\(\d{3,4}\)', after) is not None
    missing = [w for i, w in enumerate(words) if form[i] is None and GREEK.search(w) and not numeral(i)]
    out, last = [], 0
    for i, m in enumerate(ms):
        out.append(t[last:m.start()])
        out.append(match_case(words[i], form[i]) if form[i] else words[i])
        last = m.end()
    out.append(t[last:])
    return ''.join(out), missing, src.count('lex'), typos

res = {}
stats = collections.Counter(); tot = collections.Counter()
for t, ctx in texts.items():
    if not GREEK.search(t): continue
    if re.fullmatch(r"\s*(?:[Α-Ω]΄\s*)?[Α-ΩΆ-Ώ][α-ωά-ώ]{0,6}\.?\s*[\dα-ωϚϛ΄:,.\s–-]+", t) and re.search(r'[\d΄]', t): continue
    k = ':'.join(ctx[:2])
    p, miss, nlex, ty = convert(mono_text(t) if any(bad_word(w) for w in WORD.findall(t)) else t)
    tot[k] += 1
    if not miss: stats[k] += 1
    res[t] = {'poly': p, 'missing': miss, 'lex': nlex, 'where': k, 'typos': ty}
T = sum(tot.values()); F = sum(stats.values())
print(f'ΠΛΗΡΗ {F}/{T} ({100 * F / T:.1f}%)')
for k in sorted(tot, key=lambda k: -(tot[k] - stats[k])):
    print(f'  {k}: λείπουν {tot[k] - stats[k]} από {tot[k]}')
mc = collections.Counter(w for r in res.values() for w in r['missing'])
print('λέξεις χωρίς πολυτονική μορφή:', len(mc), 'π.χ.', mc.most_common(40))
tc = collections.Counter(x for r in res.values() for x in r['typos'])
print('πιθανά τυπογραφικά', len(tc))
json.dump(res, open(sys.argv[1], 'w', encoding='utf8'), ensure_ascii=False, indent=0)
