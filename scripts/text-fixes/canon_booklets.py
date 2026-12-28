# Οι κανόνες του Όρθρου όπως τους δίνουν οι φυλλάδες Κυριακών και εορτών (.cache/booklets/services.json): ανά ωδή, με τη
# σειρά της ακολουθίας (ποιοι κανόνες μαζί, με ειρμό ή χωρίς, οι στίχοι, το «Δόξα» και το «Και νυν»), τα μεσώδια
# καθίσματα και η θ΄ ωδή. Το χρησιμοποιεί το matins-canons.py.
import collections, json, os, re, unicodedata

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
TONES = {'α': 'α΄', 'β': 'β΄', 'γ': 'γ΄', 'δ': 'δ΄', 'πλ. α': 'πλ. α΄', 'πλ. β': 'πλ. β΄', 'βαρύς': 'βαρύς', 'πλ. δ': 'πλ. δ΄'}
TONE = re.compile(r'Ἦχος\s*(πλ\.\s*[α-δ]|βαρύς|[α-δ])(?![α-ω])\s*[´΄΄\']?')
ODE = re.compile(r'[ᾨᾠὨᾩᾡ]δ[^\W\d_] +(στ|[α-θϚϛς])(?![^\W\d_])')
VOWELS = re.compile(r'(αι|ει|οι|υι|ου|αυ|ευ|ηυ|[αεηιουωϊϋ])')

# Στίχοι που οι φυλλάδες γράφουν και χωρίς «Στίχ.».
VERSE = re.compile(
    r'(Δόξα σοι, ὁ Θεὸς ἡμῶν, δόξα σοι|Δόξα τῇ ἁγίᾳ [ἀἈ]ναστάσει σου|Ἐλέησόν με, ὁ Θεός, ἐλέησόν με|Ὑπεραγία Θεοτόκε, σῶσον'
    r'|(Ὁσία|Ὅσιε|Ἅγιε|Ἁγία|Ἅγιοι|Ἅγιαι|Ὅσιοι) τοῦ Θεοῦ, πρ|(Ἀπόστολοι|Ἀπόστολε|Προφῆτα|Βαπτιστά)(?=.*πρ[εέ]σβε)|Ἁγία Τριάς|Εὐλογοῦμεν Πατέρα|Μεγάλυνον)'
)


def strip(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s) if not unicodedata.combining(c))


def bare(s):
    return re.sub(r'[^α-ω]', '', strip(s).lower().replace('ς', 'σ'))


def mono(s):
    x = unicodedata.normalize('NFD', s)
    x = re.sub('[̓̔ͅ]', '', x)
    x = re.sub('[̀͂]', '́', x)
    x = unicodedata.normalize('NFC', x)

    def word(m):
        w = m.group(0)
        b = strip(w) if 'ϊ' not in w and 'ϋ' not in w else w
        return b if len(VOWELS.findall(b.lower())) == 1 and w.lower() not in ('ή', 'πού', 'πώς') else w
    return re.sub(r'[^\W\d_]+', word, x)


def load():
    """{όνομα φυλλάδας: [('T'|'r'|'p', κείμενο)]} του Όρθρου."""
    out = {}
    for x in json.load(open(os.path.join(ROOT, '.cache/booklets/services.json'), encoding='utf-8')):
        lines = []
        for s in x['services']:
            if s['id'].startswith('matins'):
                for sec in s['sections']:
                    lines.append(('T', sec['title']))
                    lines += [(i['t'], i['x']) for i in sec['items']]
        name = x['file'].replace('\\', '/').split('/')[-1]
        if len(lines) > len(out.get(name, [])):
            out[name] = lines
    for lines in out.values():
        for (a, x), (b, y) in zip(lines, lines[1:]):
            if a == 'r' and b == 'p' and re.search(r'[Εε]ἱρμός\.?$', x):
                HEIRMOI.setdefault(bare(y)[:30], collections.Counter())[y] += 1
    return out


HEIRMOI = {}  # αρχή → κείμενα ειρμών


# Το όνομα ενός κανόνα από την επικεφαλίδα του → η ετικέτα των τροπαρίων του.
ANON = re.compile(r'^(Κοσμᾶ|Κυρίου|κυρίου|Ἰωάννου|Θεοφάνους|Ἰωσήφ|Ἀνδρέου|Γεωργίου|Γερμανοῦ)')


AUTHOR = re.compile(r'Δαμασκην|Ὑμνογράφ|Θεσσαλονίκ|Στουδίτ|αὐτοῦ|Κοσμᾶ$|[´΄]')
WHO = re.compile(
    r'αγι|οσι|θεοτοκ|τριωδι|εορτ|πατερ|πατορ|αποστολ|μαρτυ|ιεραρχ|πασχα|μυροφορ|αναληψ|προφητ|προδρομ|αναργυρ|ταξιαρχ|μνηστορ|εγκαινι|κορυφαι|σταυρ|προφητ|ευαγγελιστ'
)


def canon_name(x):
    if re.search(r'[ἀἈ]ναστάσιμ', x):
        return 'Αναστάσιμον'
    if re.search(r'Τετρα[ῴώ]δι|Τρι[ῴώ]διον', x):
        return 'Του Τριωδίου'
    if re.search(r'[Πρ]ροεόρτι', x) or 'ροεόρτιος' in x:
        return 'Προεόρτιον'
    x = re.split(r',? ?οὗ ἡ|, κατὰ|, ποίημα|, ἄνευ|, φέρων|\(|, ὁ [αβγ]´', x)[0]
    m = re.search(r'(?:^|[ .])([Ττ]οῦ|[Ττ]ῆς|[Ττ]ῶν) ((?!ἤχου|Πάσχα μετὰ)[^.,]+)', x)
    if not m or ANON.match(m.group(2)):
        return None
    rest = re.sub(r'\s+(εἰς|μετὰ|ὁ [αβ]´|κανὼν|κανών|Κανὼν).*$', '', m.group(2)).strip()
    rest = re.sub(r'\s+[ᾨᾠ]δ.*$', '', rest)
    rest = re.sub(r'[·;,]+$', '', re.sub(r'\s+(μόνον|ὁ (παρών|ἑξῆς)|πρῶτος|δεύτερος|πρῶτον|γεγόνασιν).*$', '', rest)).strip()
    if len(rest.split()) > 7 or not rest or AUTHOR.search(rest) or not WHO.search(bare(rest)):
        return None
    n = mono(m.group(1) + ' ' + rest)
    n = n[0].upper() + n[1:]
    for a, b in (('αγίου', 'Αγίου'), ('αγίων', 'Αγίων'), ('αγίας', 'Αγίας'), ('οσίου', 'Οσίου'), ('οσίων', 'Οσίων'), ('οσίας', 'Οσίας'), ('Εορτής', 'εορτής'), ('ταξιαρχών', 'Ταξιαρχών'), ('αναργύρων', 'Αναργύρων'), ('ιβ΄', 'δώδεκα'), ('ιβ´', 'δώδεκα'), ('μνήστορος', 'Μνήστορος'), ('μάρτυρος', 'Μάρτυρος'), ('Τριωδίου', 'Τριωδίου')):
        n = re.sub(rf'\b{a}(?!\w)', b, n)
    return n.strip(' ·\u0387')


CANON_T = re.compile(r'.{0,12}(ΚΑΝ[ΟΩ]Ν|KANΟΝ|ΤΡΙ[ΩῼῺ]Δ|ΔΙ[ΩῼῺ]Δ)')
SKIP = re.compile(
    r'(Ποίημα|ποίημα|Τροπάρια|Τροπάριον\.?$|\[?[ΤΚ]Ο?ΠΙΚ|\(|Ψάλλ|Ὁ προεστ|Καὶ ψάλλεται|Ἡ Τιμιωτέρα|Καὶ ὁ(ἱ|ι)|Καὶ οἱ|Οἱ [Κκ]ανόν|Κεφαλ|Ἡ [ἀἈ]κροστιχ|\[?Ἡ στιχολογία|Εἱρμὸς ὁ αὐτός|Σημ|Ἀπὸ δὲ|Ἐν δὲ τῇ)'
)
ORDER = 'αβγδεϛζηθ'
LABELS = re.compile(r'(Σταυροθεοτοκίον|Θεοτοκίον|Τριαδικόν|Νεκρώσιμον|Μαρτυρικόν|Ἀναστάσιμον|Ὁ Ἄγγελος|Ὁ Λαός|Ἡ Θεοτόκος|Μεγαλυνάριον|Δογματικόν|Σταυρώσιμον)')


def parse(lines, default, book_of, log=None, one_name=True):
    """{'odes': {ωδή: [items]}, 'meso': [items], 'end': {'γ','ϛ'}} από τις γραμμές μιας φυλλάδας."""
    log = log if log is not None else []
    odes = collections.defaultdict(list)
    meso = []
    names = {}  # (σειρά του κανόνα στην ωδή) → όνομα
    st = {'mode': None, 'ode': None, 'n': -1, 'name': None, 'tone': '', 'mel': '', 'heir': False, 'one': None, 'pending': None, 'last': None, 'given': None}

    def add(it):
        if st['mode'] == 'canon' and st['ode']:
            odes[st['ode']].append(it)

    def new_canon(x, first):
        if first:
            st['n'] = -1
        st['n'] += 1
        nm = canon_name(x) or st['given'] or names.get(st['n']) or st['name'] or default
        st['given'] = None
        names.setdefault(st['n'], nm)
        st['name'] = nm
        st['one'] = None

    def tone_mel(x):
        m = TONE.search(x)
        if m:
            t = re.sub(r'\s+', ' ', m.group(1)).replace('πλ.', 'πλ. ').replace('  ', ' ')
            st['tone'] = TONES[t]
            rest = x[m.end():].strip(' .´΄')
            rest = re.sub(r"^['´΄. ]+", '', rest)
            st['mel'] = ''
            if re.search(r'^[ὉὁὀἘἙε]?\s*[Εε]ἱρμός|Ὁ εἱρμ|^Ὁ Εἱρμ|Εἱρμός$', rest):
                st['heir'] = True
            elif rest and not re.match(r'Ὁ αὐτός|Αὐτόμελ|καὶ [Εε]ἱρμὸς ὁ|Τοῦ|Εἱρμὸς ὁ αὐτ|Ὅμοι|\(', rest) and len(rest) < 60:
                st['mel'] = rest
            return True
        return False

    ended = False
    start = False
    titled = any(k == 'T' and CANON_T.match(x) for k, x in lines)
    for k, x in lines:
        if k == 'r' and re.match('ΚΑΤΑΒΑΣΙΑΙ', x):
            k = 'T'
        x = re.sub('[\u1ffd\u00b4\u0384]', '´', x).strip()
        if not x:
            continue
        if k == 'T':
            if re.search(r'ΕΞΑΠΟΣΤ|ΑΙΝΟΙ|ΦΩΤΑΓ', x) and start:
                break
            if CANON_T.match(x):
                start, st['mode'] = True, 'canon'
            elif start and re.match(r'ΜΕΣ', x):
                st['mode'], st['one'], st['tone'], st['mel'] = 'meso', None, '', ''
            elif start and re.match(r'ΜΑΚΑΡΙΣΜ|ΚΟΝΤ|ΥΠΑΚ|Κ?\[?ΤΟΠ|\[?ΚΙΝ|ΣΥΝΑΞ', x):
                st['mode'] = 'skip' if st['mode'] != 'canon' or True else st['mode']
                st['mode'] = 'skip'
            elif start and re.match(r'ΚΑΤΑΒ|Η (ῼ|Ω)ΔΗ', x):
                st['mode'] = 'kata'
            continue
        if not start and not titled and k == 'r' and (ODE.search(x) or re.match(r'(Καὶ )?[ὉὁΟοἹἱὁἱ]+ (Κανὼν|Κανών|Κανόνες)|Κανὼν', x)):
            start, st['mode'] = True, 'canon'
        if not start or ended:
            continue
        r = k == 'r'
        if r:
            st['epi'] = bool(re.search(r'[ἀἈ]κροστιχ', x) and re.search(r'[·:\u0387;]\s*$', x))
        elif st.get('epi'):
            continue
        # ── ωδή ──
        o = ODE.search(x) if (r or re.search(r'^(Κανὼν|Κανών|Ὁ Κανὼν|[ᾨᾠ]δ)', x)) and len(x) < 170 else None
        if re.match(r'Εἶτα αἱ|Ἐκ τῶν [κΚ]ανόνων|Ἐκ τοῦ Κανόνος', x):
            st['mode'], st['ode'] = 'canon', None
            if re.search(r'θ´', x):
                st['ode'], st['n'] = 'θ', -1
                new_canon('', True)
            continue
        if o and st['mode'] == 'kata':
            # Οι καταβασίες (τις έχει το 'katavasiai'/'ninth-ode')· ώς το «Ἐκ τῶν κανόνων ἡ θ´ ᾠδή» ή θ΄ ωδή κανόνα.
            if re.search(r'[Κκ]αταβασ', x) or not re.search(r'θ', o.group(1)) or canon_name(x) is None:
                continue
        if re.match(r'Καταβασία|Μεγαλυνάρια|Εἶτα οἱ δύο εἱρμοὶ', x) or r and re.match(r'[ᾨᾠ]δὴ θ´\. Μεγαλ', x):
            if re.match(r'Καταβασία', x) and st['mode'] == 'canon':
                # (Στις εορτές των καθημερινών η καταβασία γράφεται στο τέλος κάθε ωδής.)
                st['mode'] = 'kat1'
                if st['ode'] == 'θ' or o and 'θ' == o.group(1):
                    ended = True
            elif st['mode'] not in ('meso', 'kat1'):
                st['mode'] = 'kata'
            continue
        if o:
            on = o.group(1).replace('στ', 'ϛ').replace('Ϛ', 'ϛ').replace('ς', 'ϛ')
            back = False
            if st['mode'] in ('canon', 'kat1') and st['ode'] and ORDER.index(on) < ORDER.index(st['ode']) and st['n'] >= 0 and on in odes:
                # (Πρώτα οι δ΄–ς΄ ωδές του ενός κανόνα και μετά του άλλου· αλλιώς τυπογραφικό στο γράμμα της ωδής.)
                nm = canon_name(x[:o.start()])
                back = bool(nm) and nm != odes[on][0].get('_c', odes[on][-1].get('_c')) or st.get('back', False)
                if not back:
                    on = st['ode']
            elif st.get('back') and on in odes and canon_name(x[:o.start()]):
                back = True
            st['back'] = back
            first = on != st['ode'] and not back or not odes[on]
            if back:
                st['n'] = max(i.get('_n', 0) for i in odes[on])
            st['mode'] = 'canon'
            st['ode'] = on
            new_canon(x[:o.start()] + ' ' + TONE.split(x[o.end():])[0] if True else x, first)
            st['heir'] = bool(re.search(r'[Εε]ἱρμός', x)) and not re.search(r'αὐτός', x)
            st['mel'] = ''
            st['fresh'] = True
            if not tone_mel(x):
                tail = re.sub(r'^[ .´΄]+', '', x[o.end():])
                if tail and not re.search(r'[Εε]ἱρμός|ναστάσιμ|εἰς|^Ὁ |^Τ[οῆῶ]|Ἰαμβ', tail):
                    st['mel'] = tail.strip(' .')
            continue
        if st['mode'] == 'kat1' and re.match(r'Συναπτὴ μικρά', x):
            st['mode'] = 'canon'
        elif st['mode'] == 'kat1' and r and re.search(r'^(Κανὼν|Κανών|Ὁ|Ἕτερος|Ἄλλος|Τ[οῆῶ][ῦςν]) ', x) and not ODE.search(x):
            nm = canon_name(x)
            st['given'] = nm or st['given']
            continue
        if st['mode'] in ('skip', 'kata', 'kat1', None):
            continue
        # ── μεσώδια ──
        if st['mode'] == 'meso':
            meso_line(r, x, st, meso, tone_mel, names, default, book_of, log)
            continue
        # ── μέσα στον κανόνα ──
        if not st['ode']:
            if re.search(r'[Κκ]αν[ὼώ]ν', x) or r and canon_name(x):
                nm = canon_name(x)
                if nm and len(x) < 200 and not re.search(r'Κανόνες|μετὰ τῶν|ἄνευ', x):
                    st['given'] = nm
            continue
        if re.match(r'Στίχ', x) or VERSE.match(x) and len(x) < 130:
            t = re.sub(r'^Στίχ\.?\s*([α-ωϚϛ]{1,3}[.]?[´΄][.]?\s*)?', '', x).strip()
            if re.match(r'Δόξα Πατρ', t):
                add({'kind': 'glory'})
            elif re.match(r'Καὶ νῦν καὶ ἀεὶ', t):
                add({'kind': 'bothnow'})
            elif re.match(r'Αἰνοῦμεν', t):
                pass
            elif t:
                add({'kind': 'verse', 'text': t})
            continue
        if re.match(r'(Αἰνοῦμεν, εὐλογοῦμεν|Τό, Χριστὸς ἀνέστη)', x):
            continue
        if re.match(r'Συναπτὴ μικρά', x):
            if st['ode'] == 'θ':
                ended = True
            else:
                add({'kind': 'litany'})
            continue
        if re.match(r'\[?Δόξα\.? ?(Πατρὶ|$)|\[?Δόξα\.', x) and len(x) < 90:
            both = re.search(r'Καὶ νῦν', x)
            same = re.search(r'[Ττ]ὸ αὐτό', x)
            lm = LABELS.search(x)
            if both:
                if same and 'Δόξα. Τὸ αὐτό. Καὶ νῦν' not in x and st['last']:
                    add({'kind': 'glorybothnow'}); add(dict(st['last']))
                elif 'Δόξα. Τὸ αὐτό. Καὶ νῦν' in x and st['last']:
                    add({'kind': 'glory'}); add(dict(st['last'])); add({'kind': 'bothnow'})
                else:
                    add({'kind': 'glorybothnow'})
            else:
                add({'kind': 'glory'})
                if same and st['last']:
                    add(dict(st['last']))
            st['one'] = mono(lm.group(0)) if lm else None
            tone_mel(x)
            continue
        if re.match(r'Καὶ νῦν', x) and len(x) < 90:
            add({'kind': 'bothnow'})
            lm = LABELS.search(x)
            st['one'] = mono(lm.group(0)) if lm else None
            if re.search(r'[Ττ]ὸ αὐτό', x) and st['last']:
                add(dict(st['last']))
            continue
        if r or len(x) < 150 and re.search(r'^((Ὁ )?([Κκ]αν[ὼώ]ν|Ἕτερος [Κκ]αν[ὼώ]ν),?\s+(το[ῦὺ]|τῆς|τῶν|δεύτ|πρῶτ|Προεόρτ|Ἰαμβ|[αβγ]´|[πΠ]οί|εἰς|οὗ)|Ἦχος|Τοῦ αὐτοῦ|Ποίημα|Κα[ὶί] το[ῦὺ] Ἁγίου, οὗ|Τοῦ Ὁσίου Κανὼν)', x):
            if re.match(r'(Καὶ πάλιν ὁ|Καὶ πάλιν τὸν|Πάλιν ὁ|Ὁ) [Εε]ἱρμ[όὸ][ςν]', x) or re.match(r'Εἱρμὸς ἄλλος|Εἱρμὸς τοῦ ἄλλου|Ἰαμβικ|Ἕτερος [Εε]ἱρμός|[Εε]ἱρμός\.?$', x):
                if re.match(r'Εἱρμὸς|Ἰαμβ|Ἕτερος', x):
                    new_canon('', False)
                    st['one'] = None
                st['heir'] = 'end' if re.match(r'Καὶ πάλιν|Πάλιν', x) else True
                tone_mel(x)
                st['heir'] = st['heir'] or True
                continue
            if re.match(r'Εἱρμὸς ὁ αὐτός', x):
                continue
            if re.match(r'Εἱρμός, καὶ Ἦχος ὁ αὐτός|Καὶ τοῦ Ἁγίου, οὗ|Τὰ Τρι|Τὰ τοῦ Μεγ', x):
                st['given'] = canon_name(x) or ('Του Τριωδίου' if 'Τρι' in x else st['given'])
                st['pending'] = x
                continue
            if re.match(r'Τροπάρι', x):
                st['heir'] = False
                continue
            if LABELS.match(x):
                st['one'] = mono(LABELS.match(x).group(0))
                tone_mel(x)
                continue
            if re.search(r'[Τῖτ]ὸ αὐτό', x) and st['last']:
                add(dict(st['last']))
                continue
            if re.search(r'Καὶ πάλιν τὸ α´', x):
                continue
            if re.search(r'[Κκ]αν[ὼώ]ν|Ὁ αὐτός|^Ἕτερος|^Ἄλλος|^Δεύτερος|εἱρμὸς ὁ αὐτ', x) or (canon_name(x) and len(x) < 90 and not SKIP.match(x)):
                nm = canon_name(x)
                h = bool(re.search(r'[Εε]ἱρμός\.?$', x))
                if nm and not re.search(r'Ὁ αὐτός|αὐτός', x) or re.search(r'[Κκ]αν[ὼώ]ν|^Ἕτερος|^Ἄλλος|^Δεύτερος', x):
                    # Επικεφαλίδα του επόμενου κανόνα (η ωδή ακολουθεί) ή νέος κανόνας στην ίδια ωδή.
                    st['given'] = nm or st['given']
                    st['pending'] = x
                else:
                    st['given'] = nm or st['given']
                    st['pending'] = x
                if tone_mel(x):
                    st['heir'] = h or st['heir']
                continue
            if tone_mel(x):
                continue
            if SKIP.match(x) or len(x) > 60:
                continue
            log.append(('r', st['ode'], x))
            continue
        # ── κείμενο ──
        if re.search(r'ἀκροστιχ|Ἀκροστιχ|^Ὁ διάκονος|^Ὁ ἱερεύς|Ψάλλ(ον|ε)ται|^Ἡ στιχολογία|^\(|-{6}', x) or len(x) < 30 and not re.search(r'(\.\.\.?|…)\s*$', x):
            log.append(('p', st['ode'], x))
            continue
        x = re.sub(r'\s*[»*]\s*', ' ', re.sub(r'\s*\((δίς|δὶς|δις|τρίς)\)\.?\s*$', '', x)).strip()
        if st['pending'] is not None:
            # (Νέος κανόνας στην ίδια ωδή, χωρίς «ᾨδή».)
            if odes[st['ode']] and not st.get('fresh'):
                new_canon(st['pending'], False)
            st['pending'] = None
        st['fresh'] = False
        if re.search(r'(\.\.\.?|…)\s*$', x) and len(x) < 160:
            key = bare(re.split(r'\.\.\.?|…', x)[0])
            hit = next((i for i in reversed(odes[st['ode']]) if i.get('kind') == 'hymn' and len(key) > 5 and bare(i['text']).startswith(key[:18])), None)
            if hit:
                add(dict(hit))
                continue
            log.append(('…', st['ode'], x))
            if len(x) < 60:
                continue
        it = {'kind': 'hymn', 'label': st['one'] or st['name'], 'tone': st['tone'], 'text': x, 'book': book_of(st['name']), 'role': 'X', '_c': st['name'], '_n': st['n']}
        prev = odes[st['ode']][-1] if odes[st['ode']] else {}
        if not st['heir'] and not any(i.get('_n') == st['n'] for i in odes[st['ode']]) and prev.get('kind') != 'verse' and bare(x)[:30] in HEIRMOI:
            st['heir'] = True
        if st['heir']:
            it['label'] = 'Ο Ειρμός'
            it['_h'] = st['heir']
            st['heir'] = False
        elif st['mel']:
            it['melody'] = mono(st['mel'])
            st['mel'] = ''
            st['last'] = {a: b for a, b in it.items() if a != 'melody'}
        if it['label'] != 'Ο Ειρμός':
            st['last'] = {a: b for a, b in it.items() if a != 'melody'}
        st['one'] = None
        add(it)
    if one_name:
        unify(odes)
    return {'odes': {o: v for o, v in odes.items() if any(i['kind'] == 'hymn' for i in v)}, 'meso': meso, 'log': log}


def unify(odes):
    """Το ίδιο όνομα σε όλες τις ωδές για τον ίδιο κανόνα (α΄ ωδή «Της Αγίας Άννης», γ΄ «Της Αγίας»)."""
    count = {o: max((i.get('_n', 0) for i in v if i['kind'] == 'hymn'), default=0) for o, v in odes.items()}
    full = {o for o in odes if count[o] == collections.Counter(count.values()).most_common(1)[0][0]}
    by = collections.defaultdict(collections.Counter)
    for o in odes:
        for n, c in {(i['_n'], i['_c']) for i in odes[o] if i['kind'] == 'hymn'}:
            by[n][c] += 1 if o in full else 0
    first = by[0].most_common(1)[0][0] if by[0] else None
    best = {}
    for n, c in by.items():
        for skip in (first if n else None, 'Αναστάσιμον' if n else None, '—'):
            if len(c) > 1 and skip in c:
                del c[skip]
        best[n] = c.most_common(1)[0][0]
    for o in odes:
        for i in odes[o]:
            if i['kind'] == 'hymn' and (o in full or i['_c'] in ('—', first) and i['_n']):
                if i['label'] == i['_c']:
                    i['label'] = best[i['_n']]
                i['_c'] = best[i['_n']]


def meso_line(r, x, st, meso, tone_mel, names, default, book_of, log):
    def put(it):
        meso.append(it)
    if re.match(r'Στίχ', x):
        put({'kind': 'verse', 'text': re.sub(r'^Στίχ\.?\s*', '', x)})
        return
    if r:
        if re.match(r'Ὁ Οἶκος', x):
            st['mk'] = 'Ο Οίκος'
            tone_mel(x)
            return
        if re.match(r'\[?Δόξα', x):
            both = 'Καὶ νῦν' in x
            same = re.search(r'[Ττ]ὸ αὐτό', x)
            last = next((i for i in reversed(meso) if i['kind'] == 'hymn'), None)
            if both and 'Δόξα. Τὸ αὐτό. Καὶ' in x and last:
                put({'kind': 'glory'}); put({a: b for a, b in last.items() if a != 'melody'}); put({'kind': 'bothnow'})
            elif both:
                put({'kind': 'glorybothnow'})
                if same and last:
                    put({a: b for a, b in last.items() if a != 'melody'})
            else:
                put({'kind': 'glory'})
                if same and last:
                    put({a: b for a, b in last.items() if a != 'melody'})
        elif re.match(r'Καὶ νῦν', x):
            put({'kind': 'bothnow'})
        lm = LABELS.search(x)
        st['one'] = mono(lm.group(0)) if lm else (canon_name(re.sub(r'^(Δόξα|Καὶ νῦν)\.\s*', '', re.sub(r'Ἦχος.*', '', x))) or None)
        if re.search(r'Κοντάκιον', x):
            st['mk'] = 'Κοντάκιον'
        elif re.search(r'[Κκ]άθισμα', x):
            st['mk'] = None
        tone_mel(x)
        m = re.search(r'[Ὅὅ]μοιον', x)
        return
    if len(x) < 30:
        log.append(('meso', '', x))
        return
    lab = st['one'] or st.get('mk') or None
    if st.get('mk') == 'Κοντάκιον' and st['one']:
        lab = 'Κοντάκιον. ' + st['one']
    it = {'kind': 'hymn', 'label': lab or 'Κάθισμα', 'tone': st['tone'], 'text': x, 'book': book_of(st['one'] or ''), 'role': 'X'}
    if st['mel']:
        it['melody'] = mono(st['mel'])
    put(it)
    st['one'] = None
    if st.get('mk') == 'Ο Οίκος':
        st['mk'] = None
