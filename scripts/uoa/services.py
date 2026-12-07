# Δεύτερο στάδιο: κάθε φυλλάδα (στοιχεία του blocks.py) σε ακολουθίες και ενότητες, στο .cache/uoa/services.json:
#   [{file, date, title, services: [{id, heading, sections: [{title, items: [{t, x}]}]}]}]
# Ακολουθία: από την επικεφαλίδα «ΕΙΣ ΤΟΝ ΟΡΘΡΟΝ», «ΕΙΣ ΤΗΝ ΘΕΙΑΝ ΛΕΙΤΟΥΡΓΙΑΝ» κ.λπ. ως την επόμενη· ενότητα: από
# κάθε άλλη επικεφαλίδα (H) ως την επόμενη. Ό,τι προηγείται της πρώτης ακολουθίας: «head» (τίτλος, μνήμες, ήχος).
# Χρήση: python scripts/uoa/services.py
import json, os, re, unicodedata

ROOT = os.path.join(os.path.dirname(__file__), '../../.cache/uoa')

SERVICES = [
    (r'ΜΕΣΟΝΥΚΤΙΚΟΝ', 'midnight'),
    (r'ΜΙΚΡΟΝ ΕΣΠΕΡΙΝΟΝ|ΜΙΚΡΟΣ ΕΣΠΕΡΙΝΟΣ|ΜΙΚΡΩ ΕΣΠΕΡΙΝΩ', 'small-vespers'),
    (r'ΕΣΠΕΡΙΝ|ΕΣΠΕΡΑΣ$', 'vespers'),
    (r'^ΤΗ .*ΠΡΩΙ$', 'skip'),
    (r'^ΕΙΣ ΤΟΝ ΟΡΘΡΟΝ|^Ο ΟΡΘΡΟΣ|^ΟΡΘΡΟΣ$', 'matins'),
    (r'ΤΑΞΙΣ (ΕΩΘΙΝΟΥ )?ΕΥΑΓΓΕΛΙΟΥ (ΤΟΥ )?ΟΡΘΡΟΥ|ΤΑΞΙΣ ΕΩΘΙΝΟΥ ΕΥΑΓΓΕΛΙΟΥ', 'matins-gospel'),
    (r'ΛΕΙΤΟΥΡΓΙΑ', 'liturgy'),
    (r'ΜΕΓΑΛΩΝ ΩΡΩΝ', 'royal-hours'),
    (r'ΜΕΓΑΣ ΑΓΙΑΣΜΟΣ', 'great-blessing'),
    (r'ΑΠΟΔΕΙΠΝΟΝ', 'compline'),
    (r'ΠΑΝΝΥΧΙΔΟΣ', 'vigil'),
    (r'^ΤΥΠΙΚΟΝ$', 'typikon'),
    (r'^ΠΑΡΑΡΤΗΜΑ$|^ΣΗΜΕΙΩΣΕΙΣ$', 'appendix'),
]


def bare(s):
    """Χωρίς τόνους, πνεύματα και υπογεγραμμένες (Τῼ → ΤΩ)."""
    return ''.join(c for c in unicodedata.normalize('NFD', s) if not unicodedata.combining(c))


def service_of(h):
    h = bare(h)
    for pat, sid in SERVICES:
        if re.search(pat, h):
            return sid
    return None


def date_of(name):
    m = re.match(r'(\d{4}-\d{2}-\d{2})', name)
    return m.group(1) if m else None


def split(blocks):
    services = [{'id': 'head', 'heading': '', 'sections': [{'title': '', 'items': []}]}]
    for b in blocks:
        if b['t'] == 'H':
            sid = service_of(b['x'])
            # «ΕΙΣ ΤΟΥΣ ΑΙΝΟΥΣ» κ.λπ. μέσα στην ακολουθία είναι ενότητες
            if sid == 'skip':
                continue
            # διαδοχικές επικεφαλίδες της ίδιας ακολουθίας («ΤΩ ΣΑΒΒΑΤΩ ΕΣΠΕΡΑΣ», «ΕΝ ΤΩ ΜΕΓΑΛΩ ΕΣΠΕΡΙΝΩ»): μία
            if sid and services[-1]['id'] == sid and not any(x['items'] for x in services[-1]['sections']):
                continue
            if sid and not re.match(r'ΕΙΣ ΤΟΥΣ|ΕΙΣ ΤΟ (ΚΥΡΙΕ|ΕΞΑΙΡΕΤΩΣ)|ΕΙΣ ΤΟΝ ΣΤΙΧΟΝ', b['x']):
                services.append({'id': sid, 'heading': b['x'], 'sections': [{'title': '', 'items': []}]})
                continue
            services[-1]['sections'].append({'title': b['x'], 'items': []})
            continue
        if b['t'] == 's':
            continue
        services[-1]['sections'][-1]['items'].append(b)
    for s in services:
        s['sections'] = [x for x in s['sections'] if x['items'] or x['title']]
    return [s for s in services if s['sections']]


if __name__ == '__main__':
    out = []
    base = os.path.join(ROOT, 'blocks')
    for year in sorted(os.listdir(base)):
        for f in sorted(os.listdir(os.path.join(base, year))):
            blocks = json.load(open(os.path.join(base, year, f), encoding='utf-8'))
            title = next((b['x'] for b in blocks if b['t'] == 'H'), '')
            out.append({'file': f'keimena/{year}/{f[:-5]}', 'date': date_of(f), 'title': title, 'services': split(blocks)})
    json.dump(out, open(os.path.join(ROOT, 'services.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    print(len(out), 'φυλλάδες')
