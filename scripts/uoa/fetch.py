# Οι φυλλάδες του users.uoa.gr/~nektar/fyllades (Ν. Μαμαλούγκου, κείμενα της Εκκλησίας της Ελλάδος): η μόνη πηγή
# των κειμένων της εφαρμογής. Κατεβάζει ό,τι λείπει στο .cache/uoa (keimena: Word, όλα τα χρόνια· mousika: PDF με
# παρτιτούρες) και μετατρέπει τα .doc σε κείμενο UTF-8 με το antiword (κρατά τη στοίχιση: οι κεντραρισμένες γραμμές
# είναι επικεφαλίδες και οδηγίες). Ξανατρέχει κάθε χρονιά, όταν ανεβαίνουν νέες φυλλάδες.
# Χρήση: python scripts/uoa/fetch.py
import os, re, subprocess, time, urllib.request

BASE = 'http://users.uoa.gr/~nektar/fyllades/'
OUT = os.path.join(os.path.dirname(__file__), '../../.cache/uoa')


def get(url):
    for n in range(5):
        try:
            return urllib.request.urlopen(url, timeout=120).read()
        except Exception:
            time.sleep(5 * (n + 1))
    raise SystemExit('απέτυχε: ' + url)


def links(url):
    """Τα αρχεία και οι υποφάκελοι ενός καταλόγου του Apache."""
    html = get(url).decode('utf-8', 'replace')
    return [h for h in re.findall(r'href="([^"?/][^"]*)"', html) if not h.startswith('http')]


def mirror(kind):
    for year in [y for y in links(BASE + kind + '/') if re.fullmatch(r'\d{4}/', y)]:
        os.makedirs(os.path.join(OUT, kind, year), exist_ok=True)
        for f in links(BASE + kind + '/' + year):
            if f.endswith('/'):
                continue
            path = os.path.join(OUT, kind, year, f)
            if not os.path.exists(path) or os.path.getsize(path) == 0:
                open(path, 'wb').write(get(BASE + kind + '/' + year + f))
                time.sleep(0.3)


def convert():
    for root, _, files in os.walk(os.path.join(OUT, 'keimena')):
        for f in files:
            if f.endswith('.doc'):
                src, dst = os.path.join(root, f), os.path.join(root, f[:-4] + '.txt')
                if not os.path.exists(dst) or os.path.getsize(dst) == 0:
                    txt = subprocess.run(['antiword', '-m', 'UTF-8.txt', src], capture_output=True).stdout
                    open(dst, 'wb').write(txt)


if __name__ == '__main__':
    mirror('keimena')
    mirror('mousika')
    convert()
