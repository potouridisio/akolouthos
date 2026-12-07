# Τα σταθερά κείμενα από τις ίδιες τις φυλλάδες, όπου η φυλλάδα της ημέρας έχει μόνο την οδηγία:
#   - η αρχή του Όρθρου ως τα Ειρηνικά (όπου η φυλλάδα αρχίζει «Μετὰ τὸν Ἑξάψαλμον…»): από τον νεότερο πλήρη Όρθρο
#     Κυριακής·
#   - οι συναπτές («Ὁ διάκονος τὰ εἰρηνικά…», «Συναπτὴ μεγάλη/μικρά, μεθ᾿ ἣν ἐκφώνησις· …»): ολόκληρες, με τις
#     αποκρίσεις του χορού («Οἱ δὲ χοροὶ εἰς ἑκάστην δέησιν τὸ Κύριε, ἐλέησον») και την εκφώνηση ολόκληρη·
#   - η Θεία Λειτουργία μετά το Ευαγγέλιο («Καὶ καθεξῆς ἡ Θεία Λειτουργία…»): της νεότερης πλήρους απλής Κυριακής, με τα
#     μεταβλητά της ημέρας (Ἐξαιρέτως, Κοινωνικόν, Εἴδομεν, Πληρωθήτω, Εἴη, απόλυση) στη θέση τους·
#   - οι συντομογραφίες («Θεὸς Κύριος…», «Ὅτι σὸν τὸ κράτος...», «… κτλ.»): η συχνότερη πλήρης μορφή στις φυλλάδες.
import collections, re

PERSON = re.compile(r'^((?:Εἶτα |Καὶ )?(?:ὁ|Ὁ|οἱ|Οἱ) [^··:]{2,50}[··:])\s*')
ABBREV = re.compile(r'\s*(\.\.\.|…|κτλ\.?|κ\.τ\.λ\.)\s*$')


def strip_person(t):
    m = PERSON.match(t)
    return (m.group(1) + ' ', t[m.end():]) if m and m.end() < len(t) else ('', t)


class Fixed:
    def __init__(self, docs):
        self.docs = sorted(docs, key=lambda x: x['file'])
        self._full_texts()
        self.great_litany = self._great_litany()
        self.matins_start = self._matins_start()
        self.liturgy_rest = self._liturgy_rest()

    # ───────── λεξικό πλήρων κειμένων ─────────
    def _full_texts(self):
        c = collections.defaultdict(collections.Counter)
        for x in self.docs:
            for s in x['services']:
                for sec in s['sections']:
                    for b in sec['items']:
                        if b['t'] != 'p':
                            continue
                        _, t = strip_person(b['x'])
                        if ABBREV.search(t) or len(t) < 20:
                            continue
                        key = ' '.join(t.split()[:3])
                        c[key][t] += 1
        self.full = c

    def complete(self, text):
        """Η πλήρης μορφή ενός κειμένου που τελειώνει σε «…» (ή το ίδιο, αν δεν βρεθεί)."""
        if not ABBREV.search(text):
            return text
        person, t = strip_person(text)
        prefix = ABBREV.sub('', t).rstrip(' ,··')
        if len(prefix.split()) < 2 or len(prefix) < 10:
            return text
        cands = self.full.get(' '.join(prefix.split()[:3]), {})
        best = [(n, f) for f, n in cands.items() if f.startswith(prefix) and len(f) > len(prefix) + 5]
        return person + max(best)[1] if best else text

    # ───────── πρότυπα ─────────
    def _great_litany(self):
        """Τα Ειρηνικά (χωρίς την εκφώνηση): από το «Ἐν εἰρήνῃ» ως το «Σοί, Κύριε»."""
        for x in reversed(self.docs):
            for s in x['services']:
                for sec in s['sections']:
                    texts = [b['x'] for b in sec['items'] if b['t'] == 'p']
                    if any(t.startswith('Ὑπὲρ τῆς ἄνωθεν εἰρήνης') for t in texts) and any(t.startswith('Ἐν εἰρήνῃ τοῦ Κυρίου δεηθῶμεν.') for t in texts):
                        i = next(i for i, t in enumerate(texts) if t.startswith('Ἐν εἰρήνῃ τοῦ Κυρίου δεηθῶμεν.'))
                        out = []
                        for t in texts[i:]:
                            _, body = strip_person(t)
                            if body.startswith('[') or body.endswith(']'):
                                continue  # «Ἐν ταῖς ἱεραῖς μοναῖς…»: όχι στην ενορία
                            if body.startswith('Σοί, Κύριε') or body.startswith('Ὅτι πρέπει'):
                                break
                            out.append(body)
                            if body.startswith('Τῆς παναγίας'):
                                break
                        return out
        return []

    def litany(self, petitions, ekphonesis):
        """Οι δεήσεις με τις αποκρίσεις και η εκφώνηση."""
        out = []
        for p in petitions:
            out.append({'t': 'p', 'x': 'Ὁ διάκονος· ' + p})
            out.append({'t': 'p', 'x': 'Ὁ χορός· ' + ('Σοί, Κύριε.' if p.startswith('Τῆς παναγίας') else 'Κύριε, ἐλέησον.')})
        if ekphonesis:
            out.append({'t': 'p', 'x': 'Ὁ ἱερεύς· ' + self.complete(ekphonesis)})
            out.append({'t': 'p', 'x': 'Ὁ χορός· Ἀμήν.'})
        return out

    def small_litany(self, ekphonesis):
        tail = [p for p in self.great_litany if p.startswith('Ἀντιλαβοῦ') or p.startswith('Τῆς παναγίας')]
        return self.litany(['Ἔτι καὶ ἔτι ἐν εἰρήνῃ τοῦ Κυρίου δεηθῶμεν.'] + tail, ekphonesis)

    def _matins_start(self):
        """Η αρχή του Όρθρου, ο Εξάψαλμος και τα Ειρηνικά: του νεότερου πλήρους Όρθρου Κυριακής."""
        for x in reversed(self.docs):
            if 'kyriakh' not in x['file']:
                continue
            for s in x['services']:
                if s['id'] != 'matins':
                    continue
                titles = [sec['title'] for sec in s['sections']]
                i = next((i for i, t in enumerate(titles) if t.startswith('Ο ΕΞΑΨΑΛΜΟΣ')), None)
                if i is not None and i + 1 < len(titles) and titles[i + 1] == 'ΤΑ ΕΙΡΗΝΙΚΑ':
                    return s['sections'][: i + 2]
        return []

    def _liturgy_rest(self):
        """Η Θεία Λειτουργία από την Εκτενή ως το τέλος: της νεότερης πλήρους απλής Κυριακής (Λουκά, Ματθαίου)."""
        for x in reversed(self.docs):
            if not re.search(r'kyriakh_.*(loyka|mat8aioy)', x['file']):
                continue
            for s in x['services']:
                if s['id'] != 'liturgy':
                    continue
                titles = [sec['title'] for sec in s['sections']]
                if 'Η ΑΓΙΑ ΑΝΑΦΟΡΑ' in titles and 'Η ΕΚΤΕΝΗΣ ΔΕΗΣΙΣ' in titles:
                    self.liturgy_full = s['sections']
                    return s['sections'][titles.index('Η ΕΚΤΕΝΗΣ ΔΕΗΣΙΣ'):]
        self.liturgy_full = []
        return []

    # ───────── εφαρμογή ─────────
    def expand_items(self, items):
        out = []
        for b in items:
            x = b['x']
            m = re.match(r'^(?:Εἶτα,? )?(?:Ὁ διάκονος τὰ εἰρηνικὰ καὶ ὁ ἱερεὺς τὴν ἐκφώνησιν|Συναπτὴ μεγάλη(?: ὑπὸ τοῦ Διακόνου)?(?:, μεθ᾿ ἣν ἐκφώνησις)?)[··.]?\s*(.*)$', x)
            if m and self.great_litany:
                if x.startswith('Ὁ διάκονος τὰ εἰρηνικὰ'):
                    # η αρχή της Θείας Λειτουργίας
                    blessing = self.complete('Εὐλογημένη ἡ βασιλεία τοῦ Πατρὸς…')
                    if not ABBREV.search(blessing):
                        out.append({'t': 'p', 'x': 'Ὁ ἱερεύς· ' + blessing})
                        out.append({'t': 'p', 'x': 'Ὁ χορός· Ἀμήν.'})
                out.append({'t': 'r', 'x': 'Τὰ εἰρηνικά.'})
                out.extend(self.litany(self.great_litany, m.group(1) or None))
                continue
            m = re.match(r'^(?:Ὁ διάκονος τὴν μικρὰν συναπτὴν καὶ ὁ ἱερεὺς τὴν ἐκφώνησιν|Συναπτὴ μικρά, μεθ᾿ ἣν ἐκφώνησις)[··]\s*(.+)$', x)
            if m and self.great_litany:
                out.extend(self.small_litany(m.group(1)))
                continue
            if b['t'] == 'p' and ABBREV.search(x) and not x.startswith('Ὁ διάκονος· Ἐν εἰρήνῃ'):
                out.append({'t': 'p', 'x': self.complete(x)})
                continue
            out.append(b)
        return out

    def matins(self, sections):
        if not sections or not self.matins_start:
            return sections
        first = sections[0]['items']
        if first and first[0]['t'] == 'r' and first[0]['x'].startswith('Μετὰ τὸν Ἑξάψαλμον'):
            rest = [{'title': sections[0]['title'], 'items': first[1:]}] + sections[1:]
            return list(self.matins_start) + rest
        return sections

    def liturgy(self, sections, sunday):
        """Η Λειτουργία της ημέρας ως το Ευαγγέλιο και από εκεί το πρότυπο με τα μεταβλητά της ημέρας."""
        titles = [s['title'] for s in sections]
        if 'Η ΑΓΙΑ ΑΝΑΦΟΡΑ' in titles or not self.liturgy_rest:
            return sections
        head, tail = [], []
        cut = False
        for s in sections:
            if cut:
                tail.extend(s['items'])
                continue
            items = s['items']
            i = next((i for i, b in enumerate(items) if b['x'].startswith('Καὶ καθεξῆς ἡ Θεία Λειτουργία')), None)
            if i is None:
                head.append(s)
                continue
            head.append({'title': s['title'], 'items': items[:i]})
            tail.extend(items[i + 1:])
            cut = True
        if not cut:
            return sections

        def group(pattern):
            """Από τα μεταβλητά της ημέρας: η οδηγία (ή ετικέτα) που ταιριάζει και ό,τι ακολουθεί ως την επόμενη οδηγία."""
            for i, b in enumerate(tail):
                if b['t'] == 'r' and re.search(pattern, b['x']):
                    j = i + 1
                    while j < len(tail) and tail[j]['t'] == 'p' and not re.match(r'Ἀπόλυσις|Δι᾿ εὐχῶν', tail[j]['x']):
                        j += 1
                    return tail[i:j]
            return None

        def span(items, start, end):
            """Από το στοιχείο που ταιριάζει στο start ως εκείνο που ταιριάζει στο end (μαζί)."""
            i = next((i for i, b in enumerate(items) if re.search(start, b['x'])), None)
            if i is None:
                return None
            j = next((j for j in range(i, len(items)) if re.search(end, items[j]['x'])), None)
            return (i, j) if j is not None else None

        plirotheto = span(tail, r'^Εἰς τό[··] Πάντοτε', r'^Πληρωθήτω')
        dismissal = next((b for b in tail if b['t'] == 'p' and b['x'].startswith('Ἀπόλυσις')), None)
        slots = [
            (r'μεγαλυνάριον τῆς Θεοτόκου', group(r'Ἐξαιρέτως'), 1),
            (r'^Καὶ ψάλλει τὸ κοινωνικὸν', group(r'^Κοινωνικόν'), 1),
            (r'^Ὁ χορός, τὸ ἑξῆς', group(r'^Μετὰ τὴν μετάδοσιν'), 1),
            (r'^Μετὰ τὴν ὀπισθάμβωνον', group(r'^Μετὰ τὴν ὀπισθάμβωνον'), 1),
        ]
        rest = []
        for s in self.liturgy_rest:
            items = list(s['items'])
            for pattern, repl, extra in slots:
                i = next((i for i, b in enumerate(items) if re.search(pattern, b['x'])), None)
                if i is not None and repl:
                    items[i:i + 1 + extra] = repl
            where = span(items, r'^Εἰς τό[··] Πάντοτε', r'^Πληρωθήτω')
            if where and plirotheto:
                items[where[0]:where[1] + 1] = tail[plirotheto[0]:plirotheto[1] + 1]
            # η απόλυση: της ημέρας, αλλιώς της Κυριακής μόνο την Κυριακή
            i = next((i for i, b in enumerate(items) if b['x'].startswith('Ὁ ἀναστὰς ἐκ νεκρῶν Χριστὸς')), None)
            if i is not None:
                if dismissal:
                    items[i] = {'t': 'p', 'x': re.sub(r'^Ἀπόλυσις[··:]\s*', '', dismissal['x'])}
                elif not sunday:
                    items[i] = {'t': 'r', 'x': 'Ἀπόλυσις.'}
            rest.append({'title': s['title'], 'items': items})
        # οι ενότητες της ημέρας που έχουν μόνο τον τίτλο (π.χ. «ΤΡΙΣΑΓΙΟΣ ΥΜΝΟΣ»): από το πρότυπο
        model = {sec['title']: sec['items'] for sec in self.liturgy_full}
        head = [{'title': s['title'], 'items': s['items'] or model.get(s['title'], [])} for s in head]
        return head + rest

    def service(self, sid, sections, sunday):
        if sid == 'matins':
            sections = self.matins(sections)
        if sid == 'liturgy':
            sections = self.liturgy(sections, sunday)
        return [{'title': s['title'], 'items': self.expand_items(s['items'])} for s in sections]
