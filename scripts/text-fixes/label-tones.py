"""Ένας ήχος σε κάθε ύμνο (texts.json): εκεί που ο τίτλος έγραφε έναν ήχο και η ένδειξη δίπλα άλλον.

Η ένδειξη (και το «όπως το…») είχε μείνει από τον προηγούμενο ύμνο, οπότε ισχύει ο τίτλος. Εξαιρούνται όσα
τα βιβλία δίνουν αλλιώς (LABELS): εκεί διορθώνεται ο τίτλος. Έλεγχος με Μηναίο, Τριώδιο, Πεντηκοστάριο, 27/12/2026.
Χρήση: python scripts/text-fixes/label-tones.py [--write]
"""

import json
import re
import sys
from pathlib import Path

TEXTS = Path(__file__).resolve().parents[2] / '.cache/texts.json'
TONE = re.compile(r'Ήχος ((?:πλ\. )?[αβγδ]΄|βαρύς)')

# Σωστή η ένδειξη, λάθος ο τίτλος: ημέρα, αρχή κειμένου, νέος τίτλος.
LABELS = [
    ('2027-04-30', 'Τὴν φιλαδελφίαν κτησώμεθα', 'Αντίφωνον Δ΄'),
    ('2027-05-02', 'Δεῦτε λάβετε φῶς', 'Τροπάριον'),
    ('2027-05-02', 'Τὴν ἀνάστασίν σου Χριστὲ Σωτήρ', 'Τροπάριον'),
    ('2027-06-02', 'Τῆς Ἑορτῆς μεσαζούσης τῶν Ἰουδαίων', 'Τροπάρια'),
    ('2027-06-02', 'Ἰάματα χαρισμάτων ὁ Λυτρωτής', 'Τροπάρια'),
]

# Ύμνοι χωρίς ήχο στον τίτλο: ημέρα, αρχή κειμένου, λάθος ήχος, σωστός ήχος.
TONES = [
    # Θεοτοκία στον ήχο του αντιφώνου τους.
    ('2027-04-30', 'Ἡ ἀῤῥήτως, ἐπ᾽ ἐσχάτων', 'α΄', 'πλ. β΄'),
    ('2027-04-30', 'Χαῖρε Θεοτόκε ἡ τὸν ἀχώρητον', 'α΄', 'βαρύς'),
    # Κοντάκια και Αίνοι, όπως στο Μηναίο.
    ('2026-11-17', 'Τὸν περιβόητον ἐν θαύμασιν', 'πλ. δ΄', 'πλ. β΄'),
    ('2026-11-17', 'Ἡ σκέπη σου Θεοτόκε Παρθένε, ἰατρεῖον', 'πλ. δ΄', 'πλ. β΄'),
    ('2027-01-02', 'Σοφίας Θεοῦ, ἐμπλήσας', 'δ΄', 'β΄'),
    ('2027-01-02', 'Τοῦ Κορυφαίου τῶν Ἀποστόλων τὴν καθέδραν', 'δ΄', 'β΄'),
    ('2027-02-17', 'Πίστιν Χριστοῦ ὡσεὶ θώρακα', 'β΄', 'πλ. δ΄'),
    ('2027-02-17', 'Τὸν ἐν θρόνῳ φωτὸς', 'β΄', 'πλ. δ΄'),
]


def fix(items: list, day: str) -> None:
    stale = None  # (παλιός ήχος, παλιό «όπως το», σωστός ήχος)
    for item in items:
        if not isinstance(item, dict) or not isinstance(item.get('text'), str) or not item.get('tone'):
            continue
        text = item['text']
        label = next((n for d, start, n in LABELS if d == day and text.startswith(start)), None)
        if label:
            if item['label'] != label:
                print(f'{day} τίτλος: {item["label"]} → {label} | {text[:40]}')
                item['label'] = label
            continue
        listed = next((t for t in TONES if t[0] == day and text.startswith(t[1])), None)
        own = TONE.findall(item.get('label') or '')
        before = (item['tone'], item.get('melody'))
        if listed:
            right = listed[3]
            if item['tone'] not in listed[2:]:
                raise SystemExit(f'{day}: {text[:40]} ήχος {item["tone"]}')
        elif own:
            right = own[-1]
            stale = (*before, right) if right != item['tone'] else None
        elif stale and before == stale[:2] and day != '2027-04-24':
            right = stale[2]  # Τριαδικά, Θεοτοκία και ειρμοί της ίδιας ωδής (στις 24/4 το Δοξαστικό έχει δικό του ήχο)
        else:
            continue
        if right == item['tone']:
            continue
        print(f'{day} ήχος: {item["tone"]} → {right} | {item["label"]} | {text[:40]}')
        item['tone'] = right
        if not listed:
            item.pop('melody', None)


def walk(node, day: str) -> None:
    if isinstance(node, list):
        fix(node, day)
        for child in node:
            walk(child, day)
    elif isinstance(node, dict):
        for child in node.values():
            walk(child, day)


def main() -> None:
    sys.stdout.reconfigure(encoding='utf-8')
    data = json.loads(TEXTS.read_text(encoding='utf-8'))
    for day, services in data['days'].items():
        walk(services, day)
    if '--write' in sys.argv:
        TEXTS.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8', newline='')


if __name__ == '__main__':
    main()
