# Ποια string literals στα .ts είναι κείμενα που λέγονται ή ψάλλονται (πολυτονικά) και ποια τίτλοι, ονόματα εορτών,
# ετικέτες, οδηγίες ή σημειώσεις (μένουν μονοτονικά). Κοινό για το polytonic.py και το polytonic_apply.py.
import re, os, glob

GREEK = re.compile(r'[Ͱ-Ͽἀ-῿]')
LIT = re.compile(r"'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`")
SKIP_FILES = ('.test.ts', 'types.ts', 'churches.ts', 'tips.ts', 'roles.ts', 'context.ts', 'build.ts')

# Σε όλα τα αρχεία: κείμενα (t('…'), text/refrain/communionHymn/genitive: '…') και σταθερές με κεφαλαία (GLORY = '…').
ANY = re.compile(r"(?:\bt\(|\b(?:text|refrain|communionHymn|genitive|dismissalStart)\s*:|\b[A-Z][A-Z_]+\s*=|\bchristIsRisen\s*=|\bsmallLitany\()\s*$")
# Μόνο στα αρχεία κειμένων (src/data): στοιχεία πινάκων (ψαλμοί, στίχοι) και οι επιλογές των τριαδικών μέσα σε κείμενα.
DATA = re.compile(r"(?:^|[\[,(?:]|\bstring\s*=|\breturn)\s*$")
# Ποτέ: τίτλοι, ονόματα, ετικέτες, σημειώσεις, οδηγίες, συγκρίσεις.
NEVER = re.compile(r"(?:\b(?:name|title|label|note|heading|subtitle|abbr|short)\s*:|\br\(|\bpush\(|===|!==|\.test\(|\.startsWith\(|\.includes\()\s*$")

def files():
    for f in glob.glob('src/data/*.ts') + glob.glob('src/typikon/*.ts') + ['src/data/build.ts']:
        if f.replace('\\', '/').endswith(SKIP_FILES) and not f.replace('\\', '/').endswith('src/data/build.ts'): continue
        yield f

def literals(path, src):
    """(start, end, κείμενο, template) για κάθε literal που είναι λειτουργικό κείμενο."""
    is_data = '/data/' in path.replace('\\', '/')
    # Σχόλια: τα literals μέσα τους δε μετράνε (κρατιούνται οι θέσεις).
    masked = re.sub(r'(?m)//.*$', lambda m: ' ' * len(m.group(0)), src)
    masked = re.sub(r'/\*.*?\*/', lambda m: re.sub(r'[^\n]', ' ', m.group(0)), masked, flags=re.S)
    for m in LIT.finditer(masked):
        t = m.group(1) if m.group(1) is not None else m.group(2)
        if not GREEK.search(t): continue
        line_start = masked.rfind('\n', 0, m.start()) + 1
        pre = masked[line_start:m.start()]
        # (Και η προηγούμενη γραμμή, για literals που ξεκινούν σε νέα γραμμή μετά από «t(» ή «text:».)
        prev = masked[masked.rfind('\n', 0, max(0, line_start - 1)) + 1:max(0, line_start - 1)]
        ctx = pre if pre.strip() else prev.rstrip()
        if NEVER.search(ctx): continue
        # Στοιχεία πινάκων με μία λέξη (ρίζες ονομάτων «νικολα», τιμές «εσπέρα»): κλειδιά του κώδικα, όχι κείμενα.
        if ANY.search(ctx) or (is_data and DATA.search(ctx) and len(t.split()) >= 2):
            yield m.start(), m.end(), t, m.group(2) is not None
