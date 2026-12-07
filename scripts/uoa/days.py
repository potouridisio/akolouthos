# Τρίτο στάδιο (πρώτη μορφή): οι ακολουθίες κάθε ημέρας της εφαρμογής από τη φυλλάδα της ίδιας ημέρας ενός έτους με
# το ίδιο ημερολόγιο (ίδια ημέρα της 1ης Ιανουαρίου, ίδιο δίσεκτο, ίδιο Πάσχα· και ίδιο Πάσχα του προηγούμενου έτους
# πριν από το Τριώδιο, όπου από αυτό εξαρτώνται οι ήχοι και τα Ευαγγέλια των Κυριακών), π.χ. 2015 ≡ 2026, 2021 ≡ 2027.
# Γράφει το src/data/uoa/days.json: {ημερομηνία: {file, vespers?, matins?, liturgy?}}, κάθε ακολουθία λίστα ενοτήτων
# [τίτλος, [[είδος, κείμενο], …]] (είδη: r οδηγία/ετικέτα, p κείμενο).
# Χρήση: python scripts/uoa/days.py 2026-11-01 2027-06-30
import datetime as D, json, os, re, sys

ROOT = os.path.join(os.path.dirname(__file__), '../..')


def pascha(y):
    """Ορθόδοξο Πάσχα (Ιουλιανός υπολογισμός, σε Γρηγοριανή ημερομηνία)."""
    a, b, c = y % 4, y % 7, y % 19
    d = (19 * c + 15) % 30
    e = (2 * a + 4 * b - d + 34) % 7
    month, day = divmod(d + e + 114, 31)
    return D.date(y, month, day + 1) + D.timedelta(days=13)


def same_calendar(y, z, before_triodion):
    if D.date(y, 1, 1).weekday() != D.date(z, 1, 1).weekday():
        return False
    if (y % 4 == 0) != (z % 4 == 0):
        return False
    if (pascha(y).month, pascha(y).day) != (pascha(z).month, pascha(z).day):
        return False
    if before_triodion and (pascha(y - 1).month, pascha(y - 1).day) != (pascha(z - 1).month, pascha(z - 1).day):
        return False
    return True


def compact(sections):
    return [[s['title'], [[b['t'], b['x']] for b in s['items']]] for s in sections]


if __name__ == '__main__':
    start, end = (D.date.fromisoformat(x) for x in sys.argv[1:3])
    docs = json.load(open(os.path.join(ROOT, '.cache/uoa/services.json'), encoding='utf-8'))
    by = {}
    for x in docs:
        if x['date']:
            by.setdefault(x['date'], []).append(x)
    out = {}
    day = start
    while day <= end:
        before = day < pascha(day.year) - D.timedelta(days=70)
        for z in sorted({int(k[:4]) for k in by}, reverse=True):
            if not same_calendar(day.year, z, before):
                continue
            try:
                alt = day.replace(year=z).isoformat()
            except ValueError:
                continue
            found = by.get(alt)
            if not found:
                continue
            entry = {'file': [x['file'] for x in found]}
            for x in found:
                for s in x['services']:
                    # οι μνήμες: η πρώτη παράγραφος της αρχής που δεν είναι η ημερομηνία
                    if s['id'] == 'head' and 'memory' not in entry:
                        texts = [b['x'] for sec in s['sections'] for b in sec['items'] if b['t'] == 'p']
                        memo = next((t for t in texts if not re.fullmatch(r'([Α-ΩΪΫ]+ )?\d+ [Α-ΩΪΫ]+ \d{4}', t)), None)
                        if memo:
                            entry['memory'] = memo
                    sid = 'matins' if s['id'] == 'matins-gospel' else s['id']
                    if sid in ('vespers', 'matins', 'liturgy'):
                        entry.setdefault(sid, []).extend(compact(s['sections']))
            if any(k in entry for k in ('vespers', 'matins', 'liturgy')):
                out[day.isoformat()] = entry
                break
        day += D.timedelta(days=1)
    os.makedirs(os.path.join(ROOT, 'src/data/uoa'), exist_ok=True)
    json.dump(out, open(os.path.join(ROOT, 'src/data/uoa/days.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    print(len(out), 'ημέρες')
