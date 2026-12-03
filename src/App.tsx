import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button as UIButton } from '@/components/ui/button';
import type { Block, ServiceId } from './data/types';
import { buildDay, composeAt, liturgicalDate, serviceForTime, SERVICE_CODES, SERVICE_NAMES } from './typikon';
import { formatLong, servedOnText, startOfDay } from './calendar';
import { parseRoute, parseTodayRoute, routeMoment, routeOn, routePath, servedDay, SERVICE_SLUGS, type Route } from './lib/route';
import { useSettings, episkoposText, stratosText } from './hooks/useSettings';
import { useNow } from './hooks/useNow';
import { useNearestChurch } from './hooks/useNearestChurch';
import { isOrthodoxChurch } from './lib/overpass';
import { Header } from './components/Header';
import { SectionChips, ServiceTabs } from './components/ServiceTabs';
import { Section } from './components/Section';
import { TextBlock } from './components/TextBlock';
import { TipLine } from './components/TipLine';
import { VariableBlock } from './components/VariableBlock';
import { FastCalendar } from './components/FastCalendar';
import { Footer } from './components/Footer';
import { Settings } from './components/Settings';
import { ChurchPicker } from './components/ChurchPicker';
import { Button, HEADING, IconBook, IconButton, IconPdf, IconSettings, IconListen, IconSpinner, IconTop, NOTE, TapTip } from './components/kit';
import { ScrollArea } from './components/ui/scroll-area';
import { Separator } from './components/ui/separator';
import { buildIndex, locate, type Match } from './lib/locate';
import { sameSpeaker } from './typikon/tips';
import { speechSupported, useListen } from './hooks/useListen';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './components/ui/tooltip';
import { copyText, firstWords, substitute } from './lib/format';

interface VarTarget {
  id: string;
  sectionIndex: number;
  label: string;
  book: string;
}

const READING_LINE = 0.35;

/** Η θέση ανάγνωσης ανά ακολουθία και ημέρα (για τη συνέχεια όταν ξανανοίγει), όσο είναι πρόσφατη. */
const RESUME_KEY = 'analogion.resume.v1';
const RESUME_MAX_AGE = 18 * 60 * 60 * 1000;
type Resume = Record<string, { code: string; t: number }>;
const readResume = (): Resume => {
  try {
    return JSON.parse(localStorage.getItem(RESUME_KEY) ?? '{}') as Resume;
  } catch {
    return {};
  }
};

/** Οι διάλογοι με δική τους διεύθυνση (και τίτλο καρτέλας). */
const DIALOGS = {
  fast: { path: '/nisteia/', title: 'Νηστεία' },
  settings: { path: '/rythmiseis/', title: 'Ρυθμίσεις' },
  church: { path: '/naos/', title: 'Ναός' },
} as const;
type Dialog = keyof typeof DIALOGS;
const dialogAt = (path: string): Dialog | null => (Object.keys(DIALOGS) as Dialog[]).find((d) => DIALOGS[d].path === path) ?? null;
/** Η εγγραφή του διαλόγου στο ιστορικό: η σελίδα από κάτω, και αν άλλαξε όσο ήταν ανοιχτός. */
type DialogState = { dialog: boolean; under: string; moved?: boolean };



export default function App() {
  const [settings, update] = useSettings();
  // Διεύθυνση ημέρας/ακολουθίας («/2026-11-09/orthros/»): δείχνει εκείνη την ακολουθία, χωρίς να αλλάζει τις ρυθμίσεις.
  const [route, setRoute] = useState<Route | null>(() => parseRoute(window.location.pathname));
  const liveNow = useNow(settings.testDateTime);
  const liveNowRef = useRef(liveNow);
  liveNowRef.current = liveNow;
  // Οι διάλογοι με δική τους διεύθυνση (Νηστεία, Ρυθμίσεις, Ναός), όπως τα intercepting routes: από την εφαρμογή ανοίγουν
  // πάνω από τη σελίδα που φαίνεται και το «Πίσω» τους κλείνει. Με απευθείας άνοιγμα, πάνω από την αρχική.
  const [dialog, setDialog] = useState<Dialog | null>(() => dialogAt(window.location.pathname));
  useEffect(() => {
    const onPop = () => {
      const path = window.location.pathname;
      const d = dialogAt(path);
      setDialog(d);
      // (Σε διάλογο μένει η σελίδα από κάτω.)
      if (d) return;
      setRoute(parseRoute(path));
      // Σελίδα «σήμερα» μιας ακολουθίας («/orthros/»): αυτή η ακολουθία.
      const t = parseTodayRoute(path);
      setManual(t && t !== 'nisteia' ? { id: t, forAuto: serviceForTime(liveNowRef.current) } : null);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const openDialog = useCallback((d: Dialog) => {
    const cur = dialogAt(window.location.pathname);
    const url = DIALOGS[d].path + window.location.search;
    // Από διάλογο σε διάλογο (π.χ. Ρυθμίσεις → Ναός): στη θέση του, χωρίς νέα εγγραφή στο ιστορικό.
    if (cur && cur !== d) window.history.replaceState(window.history.state, '', url);
    else if (!cur) window.history.pushState({ dialog: true, under: window.location.pathname } satisfies DialogState, '', url);
    setDialog(d);
  }, []);
  const closeDialog = useCallback(() => {
    const st = window.history.state as DialogState | null;
    // Ανοίχτηκε από την εφαρμογή και η σελίδα από κάτω δεν άλλαξε: «Πίσω». Αλλιώς (απευθείας άνοιγμα, ή άλλαξε η ημέρα
    // από τις Ρυθμίσεις) η σελίδα από κάτω, στη θέση του διαλόγου στο ιστορικό.
    if (st?.dialog && !st.moved) window.history.back();
    else {
      window.history.replaceState(null, '', (st?.under ?? '/') + window.location.search);
      setDialog(null);
    }
  }, []);
  const navigate = useCallback((next: Route | null) => {
    const path = next ? routePath(next.date, next.service) : '/';
    // Με ανοιχτό διάλογο η διεύθυνση μένει του διαλόγου: αλλάζει μόνο η σελίδα από κάτω (φαίνεται όταν κλείσει).
    if (dialogAt(window.location.pathname)) {
      const st = (window.history.state as DialogState | null) ?? { dialog: false, under: '/' };
      window.history.replaceState({ ...st, under: path, moved: true } satisfies DialogState, '', window.location.pathname + window.location.search);
    } else if (window.location.pathname !== path) window.history.pushState(null, '', path + window.location.search);
    setRoute(next);
  }, []);

  const routeService: ServiceId | null = route ? (route.service ?? 'orthros') : null;
  const now = route && routeService ? routeMoment(route.date, routeService) : liveNow;
  const autoId = serviceForTime(now);
  // Σελίδα «σήμερα» (π.χ. «/esperinos/» από αναζήτηση): αυτή η ακολουθία, για σήμερα (χωρίς καρφωμένη ημερομηνία).
  const [manual, setManual] = useState<{ id: ServiceId; forAuto: ServiceId } | null>(() => {
    const t = parseTodayRoute(window.location.pathname);
    return t && t !== 'nisteia' ? { id: t, forAuto: serviceForTime(liveNow) } : null;
  });
  const serviceId = routeService ?? (manual && manual.forAuto === autoId ? manual.id : autoId);
  // Άλλη ημέρα από τη σημερινή (η διεύθυνση της σημερινής ημέρας μετρά ως «σήμερα»: ισχύουν το «Τώρα» κ.λπ.).
  const otherDay = !!route && liturgicalDate(serviceId, liveNow).getTime() !== route.date.getTime();
  const liveId = serviceForTime(liveNow);
  // Η σελίδα «σήμερα» μιας ακολουθίας («/orthros/»), μέσα στην εφαρμογή (υποσέλιδο).
  const openToday = (id: ServiceId) => {
    const path = `/${SERVICE_SLUGS[id]}/`;
    if (window.location.pathname !== path) window.history.pushState(null, '', path + window.location.search);
    setRoute(null);
    setManual({ id, forAuto: serviceForTime(liveNow) });
  };
  const selectService = (id: ServiceId) => {
    // Ίδια ημέρα τέλεσης (κεφαλίδα): ο Εσπερινός της ημέρας αυτής ανήκει λειτουργικά στην επόμενη.
    if (route) navigate(routeOn(servedDay(route), id));
    else {
      setManual({ id, forAuto: autoId });
      // Σε σελίδα «σήμερα» (π.χ. «/orthros/»): η διεύθυνση ακολουθεί την επιλεγμένη ακολουθία.
      const t = parseTodayRoute(window.location.pathname);
      if (t && t !== 'nisteia' && t !== id) window.history.pushState(null, '', `/${SERVICE_SLUGS[id]}/${window.location.search}`);
    }
  };

  // Τίτλος καρτέλας: ο διάλογος, ή η ακολουθία και η ημέρα όταν η διεύθυνση δείχνει συγκεκριμένη ημέρα.
  useEffect(() => {
    document.title = dialog
      ? `${DIALOGS[dialog].title} | Ακόλουθος`
      : route
        ? `${SERVICE_NAMES[serviceId]} · ${formatLong(route.date)} | Ακόλουθος`
        : 'Ακόλουθος · Όρθρος, Θεία Λειτουργία, Εσπερινός και νηστεία σήμερα';
  }, [route, serviceId, dialog]);

  const [here, setHere] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [nav, setNav] = useState<{ book: string; next: number; prev: number; section: string | null }>({
    book: '',
    next: 0,
    prev: -1,
    section: null,
  });

  const minuteKey = Math.floor(now.getTime() / 60_000);
  const { ctx, service: built } = useMemo(
    () => composeAt(serviceId, now, { church: settings.church }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [serviceId, minuteKey, route?.date.getTime(), settings.church],
  );
  // Οι Βασιλικοί ψαλμοί μόνο αν τους έχει επιλέξει ο χρήστης (στην εφαρμογή και στο PDF).
  const service = useMemo(
    () => (settings.royalPsalms ? built : { ...built, sections: built.sections.filter((s) => s.id !== 'vasilikoi') }),
    [built, settings.royalPsalms],
  );
  // Η κεφαλίδα δείχνει πάντα την ημέρα τέλεσης (σήμερα ή την επιλεγμένη), όχι τη λειτουργική ημέρα της ακολουθίας:
  // ο Εσπερινός ανήκει στην επόμενη ημέρα, αλλά η κεφαλίδα μένει στη σημερινή (η μπάρα ανάγνωσης δείχνει της ακολουθίας).
  const heroDate = route ? servedDay(route) : startOfDay(liveNow);
  const heroCtx = useMemo(
    () => buildDay(heroDate, { church: settings.church }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [heroDate.getTime(), settings.church],
  );
  const episkopos = episkoposText(settings);
  const stratos = stratosText(settings);
  // PDF της επιλεγμένης ακολουθίας, φτιαγμένο από την εφαρμογή (το pdfmake φορτώνεται μόνο τότε).
  const [pdfBusy, setPdfBusy] = useState(false);
  const downloadPdf = async () => {
    setPdfBusy(true);
    try {
      const { downloadServicePdf } = await import('./lib/pdf');
      await downloadServicePdf({ service, day: formatLong(ctx.date), servedOn: servedOnText(service.id, ctx.date), commemorations: ctx.commemorations, episkopos, stratos });
    } catch {
      showToast('Δεν ήταν δυνατή η δημιουργία του PDF');
    } finally {
      setPdfBusy(false);
    }
  };
  const code = SERVICE_CODES[service.id];

  // Αυτόματος ναός: ο κοντινότερος, σε κάθε άνοιγμα (μέχρι να διαλέξει κάποιος ναό με το χέρι).
  useNearestChurch(settings.churchAuto, settings.church, (c) => update({ church: c }));
  // Παλιά επιλογή που δεν είναι ορθόδοξος ναός (π.χ. τζαμί από την παλιά αναζήτηση): καθαρίζεται.
  useEffect(() => {
    const c = settings.church;
    if (c && c.id.startsWith('osm-') && !isOrthodoxChurch({ religion: 'christian' }, c.name)) update({ church: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Θέμα και μέγεθος γραμμάτων
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'auto') delete root.dataset.theme;
    else root.dataset.theme = settings.theme;
    root.style.setProperty('--scale', String(Math.min(1.5, Math.max(0.85, settings.fontScale))));
  }, [settings.theme, settings.fontScale]);

  // Η σελίδα κυλά μέσα στο ScrollArea (shadcn/ui), όχι στο παράθυρο.
  const scroller = useRef<HTMLDivElement>(null);
  /** Η ενότητα του τελευταίου άλματος (chip/βέλη): ενεργή ώσπου να κυλήσει κανείς μόνος του. */
  const jumpLock = useRef<string | null>(null);
  const scrollPageTo = (top: number, smooth = false) => {
    const el = scroller.current;
    if (!el) return;
    if (typeof el.scrollTo === 'function') el.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' });
    else el.scrollTop = top;
  };

  // Νέα ακολουθία: στην αρχή του κειμένου της (κάτω από την κεφαλίδα), όχι στην κορυφή της σελίδας.
  // Αν κάποιος είναι ακόμη στην κεφαλίδα (π.χ. διαλέγει από τα πλακίδια), η θέση μένει ως έχει.
  const readingStart = useRef<HTMLDivElement>(null);
  /** Η μεγάλη μπάρα ανάγνωσης (στη θέση της, πριν από το κείμενο). */
  const bar = useRef<HTMLDivElement>(null);
  const firstService = useRef(true);
  const resumeKeyRef = useRef('');
  const resumeKey = `${service.id}:${ctx.date.getFullYear()}-${ctx.date.getMonth() + 1}-${ctx.date.getDate()}`;
  resumeKeyRef.current = resumeKey;
  useEffect(() => {
    const start = readingStart.current?.offsetTop ?? 0;
    // Συνέχεια ανάγνωσης: αν η ίδια ακολουθία της ίδιας ημέρας διαβάστηκε πρόσφατα, εκεί που είχε μείνει.
    const saved = readResume()[resumeKey];
    const el = saved && Date.now() - saved.t < RESUME_MAX_AGE ? document.querySelector<HTMLElement>(`main [data-code="${saved.code}"]`) : null;
    if (el) scrollToEl(el, false);
    else if (!firstService.current && (scroller.current?.scrollTop ?? 0) > start) scrollPageTo(start);
    firstService.current = false;
    setHere(null);
    jumpLock.current = null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumeKey]);

  // Πλωτά κουμπιά (κάτω): εμφανίζονται μόλις η μπάρα κολλήσει πάνω και κρύβονται όταν φαίνεται το υποσέλιδο (που έχει
  // τις ίδιες ενέργειες), με μετάβαση.
  const floating = useRef<HTMLDivElement>(null);
  const [floatOn, setFloatOn] = useState(false);
  const showFloatingSettings = floatOn;
  // Η μπάρα: μεγάλη στη θέση της (όχι sticky). Μόλις φύγει από την οθόνη, εμφανίζεται από πάνω μικρή και sticky.
  const [compact, setCompact] = useState(false);
  // Το βιβλίο στη μπάρα: μόνο το όνομά του («Οκτώηχος», «Ωρολόγιο»). Η πλήρης παραπομπή είναι στο πλαίσιο του μεταβλητού.
  const barBook = (nav.book || service.fixedBook).split(' · ')[0] ?? service.fixedBook;

  const visible = useMemo(
    () =>
      service.sections
        .map((s, si) => ({
          s,
          si,
          blocks: s.blocks.map((b, bi) => ({ b, bi })),
        }))
        .filter((x) => x.blocks.length > 0),
    [service],
  );

  // Πλοήγηση (κάτω κουμπιά): ανά ενότητα της ακολουθίας.
  const targets: VarTarget[] = useMemo(() => visible.map(({ s, si }) => ({ id: `sec-${si}`, sectionIndex: si, label: s.title, book: '' })), [visible]);

  const targetElement = useCallback((t: VarTarget): HTMLElement | null => document.getElementById(t.id), []);

  // Μέτρηση θέσης: «Βιβλίο τώρα», επόμενο/προηγούμενο μεταβλητό
  const measure = useCallback(() => {
    const line = window.innerHeight * READING_LINE;
    const nodes = document.querySelectorAll<HTMLElement>('[data-book]');
    let lo = 0;
    let hi = nodes.length - 1;
    let found = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (nodes[mid]!.getBoundingClientRect().top <= line) {
        found = mid;
        lo = mid + 1;
      } else hi = mid - 1;
    }
    const book = found >= 0 ? (nodes[found]!.dataset.book ?? service.fixedBook) : service.fixedBook;
    let next = targets.length;
    let prev = -1;
    for (let i = 0; i < targets.length; i++) {
      const el = targetElement(targets[i]!);
      if (!el) continue;
      const top = el.getBoundingClientRect().top;
      // (Ανοχή: μετά από μετάβαση η ενότητα κάθεται πάνω στη γραμμή, δεν μετρά ούτε ως προηγούμενη ούτε ως επόμενη.)
      if (top > line + 12) {
        next = i;
        break;
      }
      if (top < line - 12) prev = i;
    }
    // Scroll-spy: η τελευταία ενότητα που έχει περάσει τη γραμμή ανάγνωσης (για το ενεργό chip), με την ίδια ανοχή.
    // Μετά από άλμα (chip ή βέλη) μένει ενεργή η ενότητα του άλματος, ώσπου να κυλήσει κανείς μόνος του:
    // η ενότητα μπορεί να σταθεί λίγο κάτω από τη γραμμή (στρογγυλοποίηση, ή τέλος της σελίδας).
    let section: string | null = jumpLock.current;
    if (!section)
      for (const el of document.querySelectorAll<HTMLElement>('[data-section]')) {
        if (el.getBoundingClientRect().top <= line + 12) section = el.dataset.section ?? null;
        else break;
      }
    setNav((n) =>
      n.book === book && n.next === next && n.prev === prev && n.section === section ? n : { book, next, prev, section },
    );
  }, [targets, targetElement, service.fixedBook]);

  // Πάτημα έξω από τα κείμενα: φεύγει το «είμαι εδώ» (το τονισμένο κομμάτι).
  useEffect(() => {
    const clear = (e: MouseEvent) => {
      const t = e.target as Element | null;
      if (!t?.closest?.('[data-part="piece"], [data-part="var-stanza"], [data-part="rubric"], [role="tooltip"]')) setHere(null);
    };
    document.addEventListener('click', clear);
    return () => document.removeEventListener('click', clear);
  }, []);

  const raf = useRef(0);
  const saveAt = useRef(0);
  // Κύλιση από τον χρήστη (τροχός, αφή, πλήκτρα, μπάρα): τέλος του «κλειδώματος» μετά από άλμα.
  useEffect(() => {
    const release = () => {
      jumpLock.current = null;
    };
    const opts = { passive: true, capture: true } as const;
    const events = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
    for (const e of events) window.addEventListener(e, release, opts);
    return () => {
      for (const e of events) window.removeEventListener(e, release, opts);
    };
  }, []);
  useEffect(() => {
    const onScroll = () => {
      cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(() => {
        measure();
        const sc = scroller.current;
        const top = sc?.scrollTop ?? 0;
        const start = readingStart.current?.offsetTop ?? 0;
        // Η μεγάλη μπάρα έφυγε από την οθόνη.
        const largeEnd = start + (bar.current?.offsetHeight ?? 0);
        const stuck = top >= largeEnd - 1;
        // Η μικρή (sticky) εμφανίζεται λίγο αργότερα (160px μετά), και κρύβεται μόνο όταν ξαναφανεί η μεγάλη: χωρίς
        // αναβόσβημα γύρω από το όριο.
        setCompact((c) => (c ? stuck : top >= largeEnd + 160));
        // Πλωτά κουμπιά: όσο η μπάρα είναι κολλημένη και δε φαίνεται το υποσέλιδο (που έχει τις ίδιες ενέργειες).
        const footer = document.querySelector<HTMLElement>('[data-part="footer"]');
        const footerVisible = !!footer && !!sc && footer.getBoundingClientRect().top < sc.getBoundingClientRect().bottom;
        setFloatOn(stuck && !footerVisible);
        // Η θέση ανάγνωσης (το πρώτο κομμάτι κάτω από τη γραμμή), το πολύ μία φορά το δευτερόλεπτο.
        if (stuck && Date.now() - saveAt.current > 1000) {
          saveAt.current = Date.now();
          const line = window.innerHeight * READING_LINE;
          const at = [...document.querySelectorAll<HTMLElement>('main [data-code]')].find((n) => n.getBoundingClientRect().top >= line);
          if (at?.dataset.code)
            try {
              const r = readResume();
              // (Μόνο οι πρόσφατες: όχι να μεγαλώνει για πάντα.)
              for (const k of Object.keys(r)) if (Date.now() - r[k]!.t > RESUME_MAX_AGE) delete r[k];
              r[resumeKeyRef.current] = { code: at.dataset.code, t: Date.now() };
              localStorage.setItem(RESUME_KEY, JSON.stringify(r));
            } catch {
              /* χωρίς αποθήκευση (ιδιωτική περιήγηση κ.λπ.) */
            }
        }
      });
    };
    measure();
    const el = scroller.current;
    el?.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      el?.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [measure]);

  function scrollToEl(el: HTMLElement | null, smooth = true) {
    if (!el) return;
    // Στη γραμμή ανάγνωσης (ίδια με τη μέτρηση), ώστε το «προηγούμενο» να μη δείχνει την ίδια θέση.
    const top = el.getBoundingClientRect().top + (scroller.current?.scrollTop ?? 0) - window.innerHeight * READING_LINE;
    scrollPageTo(Math.max(0, top), smooth);
  }


  const lockTo = (sectionId: string | undefined) => {
    if (!sectionId) return;
    jumpLock.current = sectionId;
    setNav((n) => (n.section === sectionId ? n : { ...n, section: sectionId }));
  };

  const jumpToSection = (sectionId: string) => {
    const si = service.sections.findIndex((s) => s.id === sectionId);
    lockTo(sectionId);
    scrollToEl(document.getElementById(`sec-${si}`));
  };

  // «Πού είμαστε;» (δοκιμαστικό): ακούει μία φορά, βρίσκει το κομμάτι της ακολουθίας και πηγαίνει εκεί («είμαι εδώ»).
  const listen = useListen();
  const [canListen] = useState(speechSupported);
  const whereAreWe = () => {
    if (listen.listening) return listen.stop();
    const nodes = [...document.querySelectorAll<HTMLElement>('main [data-code]')];
    const index = buildIndex(nodes.map((el) => ({ code: el.dataset.code ?? '', text: el.textContent ?? '' })));
    // Η θέση ανάγνωσης τώρα: το πρώτο κομμάτι κάτω από τη γραμμή ανάγνωσης (για ισοβαθμίες, π.χ. «Κύριε, ελέησον»).
    const line = window.innerHeight * READING_LINE;
    const nearCode = nodes.find((el) => el.getBoundingClientRect().top >= line)?.dataset.code;
    const near = Math.max(0, index.codes.indexOf(nearCode ?? ''));
    const go = (m: Match) => {
      scrollToEl(document.querySelector<HTMLElement>(`main [data-code="${m.code}"]`));
      setHere(m.code);
    };
    // Σταθερό αποτέλεσμα: πηγαίνει όταν δύο διαδοχικές αναγνώσεις (των πιο πρόσφατων λέξεων) δείχνουν το ίδιο σημείο ή το
    // αμέσως επόμενο (η ακολουθία προχωρά: στους ψαλμούς ο στίχος αλλάζει κάθε λίγα δευτερόλεπτα).
    let last: number | null = null;
    listen.start(
      (text) => {
        const m = locate(index, text, near, 8);
        const stable = !!m && last !== null && (m.at === last || m.at === last + 1);
        last = m?.at ?? null;
        if (stable && m) go(m);
        return stable;
      },
      (found, text, error) => {
        if (found) return;
        const m = locate(index, text, near, 5);
        if (m) go(m);
        else if (error === 'not-allowed' || error === 'service-not-allowed') showToast('Δε δόθηκε άδεια για το μικρόφωνο.');
        else if (error === 'network') showToast('Χρειάζεται σύνδεση στο διαδίκτυο.');
        else showToast('Δε βρέθηκε το σημείο. Δοκιμάστε ξανά.');
      },
    );
  };

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  };

  const onTapBlock = async (blockCode: string, text: string) => {
    if (settings.checkMode) {
      const ok = await copyText(`${blockCode} «${firstWords(text)}»`);
      showToast(ok ? `Αντιγράφηκε: ${blockCode}` : 'Η αντιγραφή απέτυχε');
      return;
    }
    setHere((h) => (h === blockCode ? null : blockCode));
  };

  const renderBlock = (b: Block, si: number, bi: number) => {
    const blockCode = `${code}-${si + 1}.${bi + 1}`;
    const isHere = here === blockCode;
    const tip = b.tip ? <TipLine tip={b.tip} /> : null;
    if (b.kind === 'var') {
      const text = b.text ? substitute(b.text, episkopos, stratos) : undefined;
      return (
        <li key={bi}>
        {tip}
        <VariableBlock
          key={bi}
          id={`v-${si}-${bi}`}
          block={b}
          code={blockCode}
          checkMode={settings.checkMode}
          text={text}
          // Κάθε στροφή τονίζεται μόνη της («κωδικός#στροφή»).
          hereLine={here?.startsWith(`${blockCode}#`) ? Number(here.slice(blockCode.length + 1)) : null}
          onTapLine={(i, line) => onTapBlock(`${blockCode}#${i}`, line)}
          onChurch={() => openDialog('church')}
        />
        </li>
      );
    }
    const text = substitute(b.text, episkopos, stratos);
    return (
      <li key={bi} data-book={service.fixedBook}>
        {tip}
        <TextBlock
          block={b}
          code={blockCode}
          here={isHere}
          checkMode={settings.checkMode}
          text={text}
          onTap={() => onTapBlock(blockCode, text)}
          continued={sameSpeaker(service.sections[si]?.blocks[bi - 1], b)}
          first={bi === 0}
        />
      </li>
    );
  };



  return (
    <TooltipProvider delayDuration={300}>
    <ScrollArea className="h-dvh" viewportRef={scroller}>
      <div className="flex min-h-dvh flex-col">
        {/* Η κεφαλίδα σε όλο το πλάτος. Τα κείμενα στη στήλη τους. */}
        <Header
          service={service}
          ctx={heroCtx}
          now={heroDate}
          testMode={!route && !!settings.testDateTime}
          pinned={otherDay}
          onToday={() => navigate(null)}
          onFast={() => openDialog('fast')}
          onChurch={() => openDialog('church')}
          onSettings={() => openDialog('settings')}
          tiles={<ServiceTabs active={serviceId} current={otherDay ? null : route ? liveId : autoId} onSelect={selectService} />}
        />

        <div className="mx-auto w-full max-w-3xl flex-1">
        {/* Σταθερή μπάρα ανάγνωσης: ακολουθία, ενότητα, βιβλίο, και οι ενότητες για γρήγορο άλμα. */}
        <div ref={readingStart} aria-hidden="true" />
        {/* Η μπάρα ανάγνωσης (ακολουθία, μνήμη, PDF, βιβλίο, ενότητες) σε δύο μορφές, με το ίδιο περιεχόμενο: μεγάλη στη θέση
            της, στη ροή της σελίδας (όχι sticky), και μικρή, sticky, που εμφανίζεται από πάνω μόλις η μεγάλη φύγει από την
            οθόνη. Χωρίς αλλαγή μεγέθους με την κύλιση. (Πολλαπλάσια του 4: μικρή 12 + 24 + 8 + 32 + 20 = 96px. Μεγάλη σε
            μεγάλη οθόνη 64 + 24 + 8 + 32 + 64 = 192px.) */}
        <div ref={bar} className="relative px-4 pb-5 pt-3 sm:pb-16 sm:pt-16 print:hidden">
          {/* Φόντο στο χρώμα της σελίδας (λίγο φαρδύτερο από τη στήλη, ώστε να καλύπτει το κείμενο από κάτω), και από κάτω
              Separator λίγο πέρα από το κείμενο (32px σε κάθε πλευρά, στο κινητό από άκρη σε άκρη), χωρίς σβήσιμο. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-paper sm:-inset-x-24" />
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 sm:-inset-x-4">
            <Separator />
          </div>
          {/* Μία γραμμή, κεντραρισμένα κάθετα (όλα σε ύψος 24px): ακολουθία (έντονα, 18px), μνήμη (16px), και δεξιά το βιβλίο (το πολύ 40%).
              Ποτέ δεύτερη σειρά: ό,τι δεν χωρά κόβεται με «…» και φαίνεται ολόκληρο στο hover. */}
          <div className="mb-2 flex h-6 items-center gap-4">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span className={`flex-none ${HEADING} leading-6`}>{service.title}</span>
              {/* Η μνήμη και το βιβλίο κόβονται με «…». Ολόκληρα στο tooltip (hover ή πάτημα στο κινητό). */}
              <TapTip
                title="Μνήμη"
                // Η μνήμη στο tooltip μόνο όταν κόβεται με «…». Η εξήγηση (Εσπερινός/Απόδειπνο) πάντα.
                text={ctx.commemorations.join(' · ')}
                onlyIfTruncated
                note={
                  // Εσπερινός/Απόδειπνο: ανήκουν στην επόμενη ημέρα. Η εξήγηση όταν η ημέρα τους διαφέρει από την κεφαλίδα
                  // (σήμερα το απόγευμα). Αλλιώς μόνο πότε τελούνται.
                  service.id === 'vespers' || service.id === 'compline'
                    ? ctx.date.getTime() !== heroDate.getTime()
                      ? `${service.id === 'vespers' ? 'Ο Εσπερινός' : 'Το Απόδειπνο'} ανήκει στην επόμενη ημέρα (${formatLong(ctx.date)}), γι' αυτό η μνήμη διαφέρει από την κεφαλίδα.`
                      : `${servedOnText(service.id, ctx.date)}.`
                    : undefined
                }
              >
                <span className={`min-w-0 truncate ${NOTE} text-base leading-6`}>{ctx.commemorations.join(' · ')}</span>
              </TapTip>
              {/* PDF της ακολουθίας: δίπλα στον τίτλο και τη μνήμη της (όχι δίπλα στο βιβλίο, που θα έμοιαζε να κατεβάζει το
                  βιβλίο, ούτε στα πλωτά, που είναι για την ανάγνωση). Στην προετοιμασία γυρίζει. */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <UIButton
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => void downloadPdf()}
                    disabled={pdfBusy}
                    aria-label="Λήψη σε PDF"
                    className={`flex-none disabled:opacity-100 ${NOTE}`}
                  >
                    {pdfBusy ? <IconSpinner className="size-4 animate-spin" /> : <IconPdf className="size-4" />}
                  </UIButton>
                </TooltipTrigger>
                <TooltipContent side="top" sideOffset={8} collisionPadding={16} className="px-3 py-2 text-left">
                  Λήψη σε PDF
                </TooltipContent>
              </Tooltip>
            </div>
            {/* Στο κινητό μόνο το εικονίδιο του βιβλίου (το όνομα στο tooltip με πάτημα), για να μη στριμώχνεται η γραμμή. */}
            <TapTip title="Βιβλίο" text={barBook} onlyIfTruncated className="max-w-[40%]">
              <IconBook className={`size-4 flex-none ${NOTE}`} />
              <span className={`hidden min-w-0 truncate sm:inline ${NOTE} text-sm leading-6`}>{barBook}</span>
            </TapTip>
          </div>
          <SectionChips
            sections={visible.map(({ s }) => ({ id: s.id, title: s.title, hasVariable: s.blocks.some((b) => b.kind === 'var') }))}
            activeId={nav.section}
            onJump={jumpToSection}
          />
        </div>
        {createPortal(
          // Έξω από την περιοχή κύλισης (portal), όπως τα πλωτά: σταθερή πάνω, με μετάβαση στην εμφάνιση.
          <div
            aria-hidden={!compact}
            inert={!compact}
            className={`fixed inset-x-0 top-0 z-20 bg-paper transition duration-200 print:hidden ${compact ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-full opacity-0'}`}
          >
            <div className="relative mx-auto max-w-3xl px-4 pb-5 pt-3">
              {/* Φόντο στο χρώμα της σελίδας (λίγο φαρδύτερο από τη στήλη, ώστε να καλύπτει το κείμενο από κάτω), και από κάτω
                  Separator λίγο πέρα από το κείμενο (32px σε κάθε πλευρά, στο κινητό από άκρη σε άκρη), χωρίς σβήσιμο. */}
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-paper sm:-inset-x-24" />
              <div aria-hidden="true" className="absolute inset-x-0 bottom-0 sm:-inset-x-4">
                <Separator />
              </div>
              {/* Μία γραμμή, κεντραρισμένα κάθετα (όλα σε ύψος 24px): ακολουθία (έντονα, 18px), μνήμη (16px), και δεξιά το βιβλίο (το πολύ 40%).
                  Ποτέ δεύτερη σειρά: ό,τι δεν χωρά κόβεται με «…» και φαίνεται ολόκληρο στο hover. */}
              <div className="mb-2 flex h-6 items-center gap-4">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <span className={`flex-none ${HEADING} leading-6`}>{service.title}</span>
                  {/* Η μνήμη και το βιβλίο κόβονται με «…». Ολόκληρα στο tooltip (hover ή πάτημα στο κινητό). */}
                  <TapTip
                    title="Μνήμη"
                    // Η μνήμη στο tooltip μόνο όταν κόβεται με «…». Η εξήγηση (Εσπερινός/Απόδειπνο) πάντα.
                    text={ctx.commemorations.join(' · ')}
                    onlyIfTruncated
                    note={
                      // Εσπερινός/Απόδειπνο: ανήκουν στην επόμενη ημέρα. Η εξήγηση όταν η ημέρα τους διαφέρει από την κεφαλίδα
                      // (σήμερα το απόγευμα). Αλλιώς μόνο πότε τελούνται.
                      service.id === 'vespers' || service.id === 'compline'
                        ? ctx.date.getTime() !== heroDate.getTime()
                          ? `${service.id === 'vespers' ? 'Ο Εσπερινός' : 'Το Απόδειπνο'} ανήκει στην επόμενη ημέρα (${formatLong(ctx.date)}), γι' αυτό η μνήμη διαφέρει από την κεφαλίδα.`
                          : `${servedOnText(service.id, ctx.date)}.`
                        : undefined
                    }
                  >
                    <span className={`min-w-0 truncate ${NOTE} text-base leading-6`}>{ctx.commemorations.join(' · ')}</span>
                  </TapTip>
                  {/* PDF της ακολουθίας: δίπλα στον τίτλο και τη μνήμη της (όχι δίπλα στο βιβλίο, που θα έμοιαζε να κατεβάζει το
                      βιβλίο, ούτε στα πλωτά, που είναι για την ανάγνωση). Στην προετοιμασία γυρίζει. */}
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <UIButton
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => void downloadPdf()}
                        disabled={pdfBusy}
                        aria-label="Λήψη σε PDF"
                        className={`flex-none disabled:opacity-100 ${NOTE}`}
                      >
                        {pdfBusy ? <IconSpinner className="size-4 animate-spin" /> : <IconPdf className="size-4" />}
                      </UIButton>
                    </TooltipTrigger>
                    <TooltipContent side="top" sideOffset={8} collisionPadding={16} className="px-3 py-2 text-left">
                      Λήψη σε PDF
                    </TooltipContent>
                  </Tooltip>
                </div>
                {/* Στο κινητό μόνο το εικονίδιο του βιβλίου (το όνομα στο tooltip με πάτημα), για να μη στριμώχνεται η γραμμή. */}
                <TapTip title="Βιβλίο" text={barBook} onlyIfTruncated className="max-w-[40%]">
                  <IconBook className={`size-4 flex-none ${NOTE}`} />
                  <span className={`hidden min-w-0 truncate sm:inline ${NOTE} text-sm leading-6`}>{barBook}</span>
                </TapTip>
              </div>
              <SectionChips
                sections={visible.map(({ s }) => ({ id: s.id, title: s.title, hasVariable: s.blocks.some((b) => b.kind === 'var') }))}
                activeId={nav.section}
                onJump={jumpToSection}
              />
            </div>
          </div>,
          document.body,
        )}

        <main className="px-4 pb-6 pt-6 text-base leading-7 print:p-0">
          {/* Μόνο στην εκτύπωση/PDF: η ακολουθία, η ημέρα και η μνήμη. */}
          <div className="mb-6 hidden print:block">
            <h1 className="font-display text-2xl font-bold">{service.title}</h1>
            <p className="text-sm">
              {formatLong(ctx.date)}
              {ctx.commemorations.length > 0 && ` · ${ctx.commemorations.join(' · ')}`}
            </p>
          </div>
          {service.notes.map((n) => (
            <p key={n} className="mt-4 rounded-2xl bg-gold-bg px-4 py-4 text-sm font-medium text-ink">
              {n}
            </p>
          ))}
          {visible.map(({ s, si, blocks }) => (
            <div key={`${service.id}-${s.id}`} id={`sec-${si}`} data-section={s.id} data-book={service.fixedBook}>
              <Section id={`title-${si}`} title={s.title} optional={s.optional}>
                {blocks.map(({ b, bi }) => renderBlock(b, si, bi))}
              </Section>
            </div>
          ))}
        </main>


        {/* Ρυθμίσεις στην ανάγνωση: πλωτά κουμπιά κάτω, μόλις φύγει η μεγάλη μπάρα. */}
        <div
          ref={floating}
          aria-hidden={!showFloatingSettings}
          className={`pointer-events-none fixed inset-x-0 bottom-0 z-20 pb-safe transition duration-200 ${showFloatingSettings ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}
        >
          {/* «Πού είμαστε;» τέρμα αριστερά. Δεξιά Ρυθμίσεις και επιστροφή στην αρχή: μόνο ό,τι χρειάζεται κανείς ενώ διαβάζει
              (το PDF είναι στη μπάρα, δίπλα στον τίτλο, και στο υποσέλιδο). */}
          <div className="mx-auto flex max-w-3xl items-end justify-between gap-2 px-4 pb-4">
            <div className="flex">
              {/* «Πού είμαστε;» (beta): primary κουμπί. Όσο ακούει, το εικονίδιο πάλλεται και ξαναπάτημα σταματά. */}
              {canListen && (
                <Tooltip>
                <TooltipTrigger asChild>
                <Button
                  onClick={whereAreWe}
                  tabIndex={showFloatingSettings ? 0 : -1}
                  aria-pressed={listen.listening}
                  aria-label={listen.listening ? 'Ακούω…' : 'Πού είμαστε;'}
                  // Στο κινητό μόνο το εικονίδιο (40×40, όπως τα άλλα πλωτά): αλλιώς δε χωρούν όλα τα κουμπιά.
                  className={`border-brand bg-brand text-byz-ink shadow-lg hover:bg-rubric hover:text-byz-ink max-sm:size-10 max-sm:px-0 dark:border-brand dark:bg-brand dark:hover:bg-role-d ${showFloatingSettings ? 'pointer-events-auto' : ''}`}
                >
                  <IconListen className={listen.listening ? 'animate-pulse' : ''} />
                  <span className="max-sm:hidden">{listen.listening ? 'Ακούω…' : 'Πού είμαστε;'}</span>
                  <span className="rounded-sm bg-byz-ink/20 px-1 text-xs font-medium leading-4 max-sm:hidden">beta</span>
                </Button>
                </TooltipTrigger>
                {/* Τι κάνει (όπως τα tooltip των άλλων κουμπιών). */}
                <TooltipContent side="top" sideOffset={8} collisionPadding={16} className="flex max-w-64 flex-col gap-1 px-3 py-2 text-left">
                  {/* (Ο τίτλος μόνο στο κινητό, όπου το κουμπί είναι μόνο εικονίδιο.) */}
                  <span className="font-semibold sm:hidden">Πού είμαστε; (beta)</span>
                  <span className="opacity-80">
                    Δοκιμαστική λειτουργία. Ακούει για λίγα δευτερόλεπτα τι λέγεται στον ναό και σας μεταφέρει στο αντίστοιχο
                    σημείο της ακολουθίας. Στους ψαλμούς η αναγνώριση δεν είναι ακόμη αξιόπιστη.
                  </span>
                </TooltipContent>
                </Tooltip>
              )}
            </div>
            <div className="flex gap-2">
              <IconButton
                onClick={() => openDialog('settings')}
                aria-label="Ρυθμίσεις"
                tabIndex={showFloatingSettings ? 0 : -1}
                className={`shadow-lg dark:bg-card dark:hover:bg-accent ${showFloatingSettings ? 'pointer-events-auto' : ''}`}
              >
                <IconSettings />
              </IconButton>
              {/* Τέρμα δεξιά, στη γωνία, όπως συνηθίζεται για την επιστροφή στην αρχή. */}
              <IconButton
                onClick={() => scrollPageTo(0, true)}
                aria-label="Επιστροφή στην αρχή"
                tabIndex={showFloatingSettings ? 0 : -1}
                className={`shadow-lg dark:bg-card dark:hover:bg-accent ${showFloatingSettings ? 'pointer-events-auto' : ''}`}
              >
                <IconTop />
              </IconButton>
            </div>
          </div>
        </div>

        {toast && (
          <div className="pointer-events-none fixed inset-x-4 bottom-24 z-50 flex justify-center">
            <div className="rounded-lg bg-ink px-4 py-2 text-sm text-paper shadow-lg">{toast}</div>
          </div>
        )}
        {dialog === 'fast' && <FastCalendar now={now} onClose={closeDialog} />}
        {dialog === 'settings' && (
          <Settings
            settings={settings}
            update={update}
            day={heroDate}
            pinned={otherDay || !!settings.testDateTime}
            onPickDate={(date) => {
              if (settings.testDateTime) update({ testDateTime: null });
              // Η σημερινή ημέρα: πίσω στο «τώρα» (χωρίς καρφωμένη διεύθυνση).
              // Αλλιώς η ακολουθία που τελείται εκείνη την ημέρα (ο Εσπερινός της ανήκει λειτουργικά στην επόμενη).
              navigate(date.getTime() === startOfDay(liveNow).getTime() ? null : routeOn(date, serviceId));
              closeDialog();
            }}
            onToday={() => {
              update({ testDateTime: null });
              navigate(null);
            }}
            onClose={closeDialog}
            onChurch={() => {
              openDialog('church');
            }}
          />
        )}
        {dialog === 'church' && (
          <ChurchPicker
            current={settings.church}
            // Επιλογή με το χέρι: ο ναός δεν αλλάζει πια αυτόματα.
            onSelect={(c) => update({ church: c, churchAuto: false })}
            onClose={closeDialog}
          />
        )}
        </div>
        <Footer onService={openToday} onPdf={() => void downloadPdf()} onFast={() => openDialog('fast')} onChurch={() => openDialog('church')} onSettings={() => openDialog('settings')} />
      </div>
    </ScrollArea>
    </TooltipProvider>
  );
}
