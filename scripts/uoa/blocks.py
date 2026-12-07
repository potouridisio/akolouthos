# Πρώτο στάδιο: κάθε φυλλάδα (κείμενο του antiword) σε σειρά από στοιχεία, στο .cache/uoa/blocks/<έτος>/<όνομα>.json.
#   H: επικεφαλίδα (κεντραρισμένη, κεφαλαία: «ΑΠΟΛΥΤΙΚΙΑ»)
#   r: οδηγία ή ετικέτα (κεντραρισμένη: «Τοῦ Ἁγίου. Ἦχος δ´. Οὐκ ἐν σοφίᾳ.»)
#   p: κείμενο (παράγραφος· οι αστερίσκοι των μουσικών θέσεων «*» βγαίνουν)
#   s: διαχωριστικό («* * *»)
# Χρήση: python scripts/uoa/blocks.py
import json, os, re

ROOT = os.path.join(os.path.dirname(__file__), '../../.cache/uoa')


def read(path):
    raw = open(path, 'rb').read()
    try:
        return raw.decode('utf-8')
    except UnicodeDecodeError:
        return raw.decode('utf-8', 'replace')


def clean(s):
    s = re.sub(r'\s+\*(?=\s)', '', ' ' + s + ' ')  # μουσικές θέσεις
    return re.sub(r'\s+', ' ', s).strip()


def blocks(text):
    out = []
    for chunk in re.split(r'\n\s*\n', text.replace('\r', '')):
        lines = [l for l in chunk.split('\n') if l.strip()]
        if not lines:
            continue
        # κεντραρισμένο: όλες οι γραμμές με εσοχή (το κείμενο αρχίζει από την πρώτη στήλη)
        centered = all(l.startswith('    ') for l in lines)
        joined = ' '.join(l.strip() for l in lines)
        if re.fullmatch(r'(\*\s*){3,}', joined):
            out.append({'t': 's'})
        elif not clean(joined):
            continue  # διακοσμητικά (μόνος αστερίσκος κ.λπ.)
        elif centered:
            # κεφαλαία: χωρίς πεζά (το «ῼ» είναι κεφαλαίο με προσγεγραμμένη: όχι ίσο με το upper() του)
            kind = 'H' if not any(c.islower() for c in joined) and re.search('[Α-Ω]{3}', joined) else 'r'
            out.append({'t': kind, 'x': clean(joined)})
        else:
            out.append({'t': 'p', 'x': clean(joined)})
    return out


if __name__ == '__main__':
    n = 0
    for root, _, files in os.walk(os.path.join(ROOT, 'keimena')):
        for f in sorted(files):
            if not f.endswith('.txt'):
                continue
            year = os.path.basename(root)
            os.makedirs(os.path.join(ROOT, 'blocks', year), exist_ok=True)
            b = blocks(read(os.path.join(root, f)))
            json.dump(b, open(os.path.join(ROOT, 'blocks', year, f[:-4] + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
            n += 1
    print(n)
