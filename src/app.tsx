import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { dataVersion, subscribeData } from './data/imported';
import { isNative, setStatusBarDark } from './lib/native';
import { createPortal } from 'react-dom';
import { Button as UIButton } from '@/components/ui/button';
import type { Block, ServiceId, ServiceVariant } from './data/types';
import { buildDay, composeAt, liturgicalDate, serviceForTime, SERVICE_CODES, SERVICE_NAMES, servicesOn } from './typikon';
import { formatLong, servedOnText, startOfDay } from './calendar';
import { isCovered } from './lib/coverage';
import { readPosition, restorable, snippet, writePosition } from './lib/reading-position';
import { useKeepAwake } from './hooks/use-keep-awake';
import { r } from './data/build';
import { isoDate, parseRoute, parseTodayRoute, routeMoment, routeOn, routePath, servedDay, SERVICE_SLUGS, type Route } from './lib/route';
import { useSettings } from './hooks/use-settings';
import { useNow } from './hooks/use-now';
import { useNearestChurch } from './hooks/use-nearest-church';
import { isOrthodoxChurch } from './lib/overpass';
import { Header } from './components/header';
import { SectionChips, ServiceTabs } from './components/service-tabs';
import { Section } from './components/section';
import { TextBlock } from './components/text-block';
import { TipLine } from './components/tip-line';
import { VariableBlock } from './components/variable-block';
import { FastCalendar } from './components/fast-calendar';
import { Footer } from './components/footer';
import { FindDialog } from './components/find-dialog';
import type { FindMatch } from './lib/find';
import { Settings } from './components/settings';
import { ChurchPicker } from './components/church-picker';
import { BAR_ICON, BOOK_CHIP, Button, FOCUS, HEADING, IconBook, IconChevron, MOTION, IconPdf, IconPause, IconPlay, IconSearch, IconSettings, IconSpinner, IS_MAC, COARSE, TapTip } from './components/kit';
import { ScrollArea } from './components/ui/scroll-area';
import { Kbd, KbdGroup } from './components/ui/kbd';
import { Separator } from './components/ui/separator';
import { sameSpeaker } from './typikon/tips';
import { TooltipProvider } from './components/ui/tooltip';
import { copyText, firstWords, substitute } from './lib/format';

interface VarTarget {
  id: string;
  sectionIndex: number;
  label: string;
  book: string;
}

const READING_LINE = 0.35;

/** Οι διάλογοι με δική τους διεύθυνση (και τίτλο καρτέλας). */
const DIALOGS = {
  fast: { path: '/nisteia/', title: 'Νηστεία' },
  settings: { path: '/rythmiseis/', title: 'Ρυθμίσεις' },
  church: { path: '/naos/', title: 'Ναός' },
  search: { path: '/anazitisi/', title: 'Αναζήτηση' },
} as const;
type Dialog = keyof typeof DIALOGS;
const dialogAt = (path: string): Dialog | null => (Object.keys(DIALOGS) as Dialog[]).find((d) => DIALOGS[d].path === path) ?? null;
/** Η εγγραφή του διαλόγου στο ιστορικό: η σελίδα από κάτω, και αν άλλαξε όσο ήταν ανοιχτός. */
type DialogState = { dialog: boolean; under: string; moved?: boolean };



/** Αυτόματη κύλιση: pixel ανά δευτερόλεπτο (στο 100% των γραμμάτων). */
const SCROLL_SPEED = { slow: 14, medium: 24, fast: 38 } as const;
/** Πλωτό κουμπί: στον υπολογιστή εικονίδιο και κείμενο σε μία γραμμή (40px)· στο κινητό, μέσα στην κάτω μπάρα, το εικονίδιο πάνω
 *  από το κείμενο, χωρίς δικό του πλαίσιο. */
const FLOAT_BTN =
  'h-10 shadow-lg dark:bg-card dark:hover:bg-accent max-sm:h-auto max-sm:w-full max-sm:flex-col max-sm:gap-1 max-sm:border-0 max-sm:bg-transparent max-sm:py-2 max-sm:text-sm max-sm:shadow-none max-sm:dark:bg-transparent max-sm:dark:hover:bg-accent';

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
  const dialogRef = useRef(dialog);
  dialogRef.current = dialog;
  useEffect(() => {
    const onPop = () => {
      const path = window.location.pathname;
      const d = dialogAt(path);
      // Κλείνει διάλογος («Πίσω» από Ρυθμίσεις, Ναό, Νηστεία): η σελίδα από κάτω μένει όπως ήταν, με την ακολουθία
      // που είχε επιλεγεί (στην αρχική η επιλογή δεν έχει δική της διεύθυνση).
      const closingDialog = !!dialogRef.current && !d;
      setDialog(d);
      // (Σε διάλογο μένει η σελίδα από κάτω.)
      if (d) return;
      setRoute(parseRoute(path));
      // Σελίδα «σήμερα» μιας ακολουθίας («/orthros/»): αυτή η ακολουθία.
      const t = parseTodayRoute(path);
      if (t && t !== 'fast') setManual({ id: t, forAuto: serviceForTime(liveNowRef.current) });
      else if (!closingDialog) setManual(null);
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

  const routeService: ServiceId | null = route ? (route.service ?? 'matins') : null;
  const now = route && routeService ? routeMoment(route.date, routeService) : liveNow;
  const autoId = serviceForTime(now);
  // Σελίδα «σήμερα» (π.χ. «/esperinos/» από αναζήτηση): αυτή η ακολουθία, για σήμερα (χωρίς καρφωμένη ημερομηνία).
  const [manual, setManual] = useState<{ id: ServiceId; forAuto: ServiceId } | null>(() => {
    const t = parseTodayRoute(window.location.pathname);
    return t && t !== 'fast' ? { id: t, forAuto: serviceForTime(liveNow) } : null;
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
      if (t && t !== 'fast' && t !== id) window.history.pushState(null, '', `/${SERVICE_SLUGS[id]}/${window.location.search}`);
    }
  };

  // Τίτλος καρτέλας: ο διάλογος, ή η ακολουθία και η ημέρα όταν η διεύθυνση δείχνει συγκεκριμένη ημέρα.
  useEffect(() => {
    document.title = dialog
      ? `${DIALOGS[dialog].title} | Ακόλουθος`
      : route
        ? `${SERVICE_NAMES[serviceId]} · ${formatLong(servedDay(route))} | Ακόλουθος`
        : 'Ακόλουθος · Όρθρος, Θεία Λειτουργία, Εσπερινός και νηστεία σήμερα';
  }, [route, serviceId, dialog]);

  const [here, setHere] = useState<string | null>(null);
  // Τα κλειστά κομμάτια που άνοιξε κάποιος (π.χ. οι στίχοι πριν από τα στιχηρά): «ακολουθία-ημέρα-ενότητα-κείμενο».
  const [openFolds, setOpenFolds] = useState<ReadonlySet<string>>(() => new Set());
  const [toast, setToast] = useState<string | null>(null);
  const [nav, setNav] = useState<{ book: string; next: number; prev: number; section: string | null }>({
    book: '',
    next: 0,
    prev: -1,
    section: null,
  });

  const minuteKey = Math.floor(now.getTime() / 60_000);
  // Κάθε φορά που φορτώνεται ένα κομμάτι των βιβλίων (Μηναίο ανά μήνα, Τριώδιο, Πεντηκοστάριο), η ακολουθία ξαναχτίζεται.
  const dataVer = useSyncExternalStore(subscribeData, dataVersion);
  // Η παραλλαγή που διάλεξε ο χρήστης (π.χ. πανηγυρική), μόνο για εκείνη την ακολουθία της ημέρας· αλλιώς η προεπιλογή.
  const [variantPick, setVariantPick] = useState<{ key: string; value: ServiceVariant } | null>(null);
  const variantKey = `${serviceId}:${liturgicalDate(serviceId, now).getTime()}`;
  const variant = variantPick?.key === variantKey ? variantPick.value : undefined;
  // Με ή χωρίς Αρτοκλασία (Μέγας Εσπερινός), όπως η παραλλαγή: μόνο για εκείνη την ακολουθία της ημέρας.
  const [artoPick, setArtoPick] = useState<{ key: string; value: boolean } | null>(null);
  const artoklasia = artoPick?.key === variantKey ? artoPick.value : undefined;
  const { ctx, service: built } = useMemo(
    () => composeAt(serviceId, now, { church: settings.church, variant, artoklasia }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [serviceId, minuteKey, route?.date.getTime(), settings.church, dataVer, variant, artoklasia],
  );
  // Ημέρα χωρίς πηγή (έξω από όσα καλύπτει το GOA Digital Chant Stand): καμία ακολουθία, μόνο ενημέρωση.
  const service = useMemo(() => {
    if (!isCovered(ctx.date))
      return {
        ...built,
        notes: [],
        sections: [
          {
            id: 'no-source',
            title: 'Δεν υπάρχουν ακόμη κείμενα για αυτή την ημέρα',
            blocks: [r('Οι ακολουθίες είναι διαθέσιμες για τις ημέρες 1 Νοεμβρίου 2026 – 30 Ιουνίου 2027.')],
          },
        ],
      };
    return built;
  }, [built, ctx.date]);
  // Η κεφαλίδα δείχνει πάντα την ημέρα τέλεσης (σήμερα ή την επιλεγμένη), όχι τη λειτουργική ημέρα της ακολουθίας:
  // ο Εσπερινός ανήκει στην επόμενη ημέρα, αλλά η κεφαλίδα μένει στη σημερινή (η μπάρα ανάγνωσης δείχνει της ακολουθίας).
  const heroDate = route ? servedDay(route) : startOfDay(liveNow);
  const heroCtx = useMemo(
    () => buildDay(heroDate, { church: settings.church }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [heroDate.getTime(), settings.church, dataVer],
  );
  // PDF της επιλεγμένης ακολουθίας, φτιαγμένο από την εφαρμογή (το pdfmake φορτώνεται μόνο τότε).
  const [pdfBusy, setPdfBusy] = useState(false);
  const downloadPdf = async () => {
    setPdfBusy(true);
    try {
      const { downloadServicePdf } = await import('./lib/pdf');
      const saved = await downloadServicePdf({ service, day: formatLong(servedDay({ date: ctx.date, service: service.id })), servedOn: servedOnText(service.id, ctx.date), commemorations: ctx.commemorations });
      if (saved === 'downloads') showToast('Το PDF αποθηκεύτηκε στις Λήψεις');
    } catch {
      showToast('Δεν ήταν δυνατή η δημιουργία του PDF');
    } finally {
      setPdfBusy(false);
    }
  };
  const code = SERVICE_CODES[service.id];

  // Αυτόματος ναός: ο κοντινότερος, σε κάθε άνοιγμα (μέχρι να διαλέξει κάποιος ναό με το χέρι).
  const churchSearching = useNearestChurch(settings.churchAuto, settings.church, (c) => update({ church: c }));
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

  // Εφαρμογή κινητού: η γραμμή κατάστασης κατά το θέμα (και κατά το θέμα της συσκευής, όταν είναι «Αυτόματο»).
  useEffect(() => {
    if (!isNative) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => void setStatusBarDark(settings.theme === 'dark' || (settings.theme === 'auto' && media.matches));
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [settings.theme]);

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
  /** Η ακολουθία και ημέρα που φαίνεται (όχι στο πρώτο άνοιγμα, ούτε όταν το effect ξανατρέχει χωρίς αλλαγή). */
  const shownService = useRef<string | null>(null);
  useEffect(() => {
    const start = readingStart.current?.offsetTop ?? 0;
    const shown = `${service.id}|${ctx.date.getTime()}`;
    if (shownService.current !== null && shownService.current !== shown && (scroller.current?.scrollTop ?? 0) > start) scrollPageTo(start);
    shownService.current = shown;
    setHere(null);
    jumpLock.current = null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [service.id, ctx.date.getTime()]);

  // Η οθόνη δε σβήνει όσο διαβάζεται η ακολουθία.
  useKeepAwake();

  // Θέση ανάγνωσης: αν η εφαρμογή έκλεισε στη μέση της ακολουθίας, ξανανοίγει εκεί (ίδια ακολουθία και ημέρα, λίγες ώρες).
  const readingKey = `${service.id}|${isoDate(ctx.date)}`;
  const readingKeyRef = useRef(readingKey);
  readingKeyRef.current = readingKey;
  /** Η θέση που περιμένει να ξαναβρεθεί (μόνο στο άνοιγμα της εφαρμογής). */
  const restoreTo = useRef(readPosition());
  useEffect(() => {
    // (Αν το κείμενο αργεί να φορτωθεί ή κυλήσει κανείς μόνος του, δεν επιστρέφει.)
    const t = window.setTimeout(() => (restoreTo.current = null), 15_000);
    return () => window.clearTimeout(t);
  }, []);
  useEffect(() => {
    const p = restorable(restoreTo.current, readingKey, Date.now());
    if (!p) {
      restoreTo.current = null;
      return;
    }
    // Το ίδιο κομμάτι (ο κωδικός είναι θέση: με τα κείμενα της ημέρας να φορτώνονται ακόμη, μπορεί να είναι άλλο).
    const el = document.querySelector<HTMLElement>(`main [data-code="${p.code}"]`);
    if (!el || !snippet(el.textContent ?? '').startsWith(p.text)) return;
    restoreTo.current = null;
    const top = el.getBoundingClientRect().top + (scroller.current?.scrollTop ?? 0) - window.innerHeight * READING_LINE + p.offset;
    scrollPageTo(Math.max(0, top));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [service, readingKey]);
  const saveTimer = useRef(0);
  const rememberPosition = useCallback(() => {
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      if (restoreTo.current) return;
      const sc = scroller.current;
      if (!sc) return;
      // Στην κεφαλίδα (πριν από το κείμενο): καμία θέση.
      if (sc.scrollTop <= (readingStart.current?.offsetTop ?? 0)) return writePosition(null);
      const line = window.innerHeight * READING_LINE;
      let at: HTMLElement | null = null;
      for (const n of document.querySelectorAll<HTMLElement>('main [data-code]')) {
        if (n.getBoundingClientRect().top <= line) at = n;
        else break;
      }
      if (!at?.dataset.code) return;
      writePosition({
        key: readingKeyRef.current,
        code: at.dataset.code,
        text: snippet(at.textContent ?? ''),
        offset: line - at.getBoundingClientRect().top,
        at: Date.now(),
      });
    }, 500);
  }, []);

  // Πλωτά κουμπιά (κάτω): εμφανίζονται μαζί με τη μικρή (sticky) μπάρα και κρύβονται όταν φαίνεται το υποσέλιδο (που έχει
  // τις ίδιες ενέργειες), με μετάβαση.
  const floating = useRef<HTMLDivElement>(null);
  const [floatOn, setFloatOn] = useState(false);
  // Αυτόματη κύλιση: όσο τρέχει, τα πλωτά μένουν (η παύση είναι πάντα ένα πάτημα μακριά).
  const [autoScroll, setAutoScroll] = useState(false);
  const showFloatingSettings = floatOn || autoScroll;
  // Η μπάρα: μεγάλη στη θέση της (όχι sticky). Μόλις φύγει από την οθόνη, εμφανίζεται από πάνω μικρή και sticky.
  const [compact, setCompact] = useState(false);
  const compactNow = useRef(false);
  // Το βιβλίο στη μπάρα: μόνο το όνομά του («Οκτώηχος», «Ωρολόγιο»). Η πλήρης παραπομπή είναι στο πλαίσιο του μεταβλητού.
  // («-»: κείμενο χωρίς βιβλίο στις πηγές: η μπάρα δε δείχνει βιβλίο.)
  const barBook = nav.book === '-' ? '' : ((nav.book || service.fixedBook).split(' · ')[0] ?? service.fixedBook);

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
      if (!t?.closest?.('[data-part="piece"], [data-part="var-stanza"], [data-part="rubric"], [role="tooltip"], [role="dialog"]')) setHere(null);
    };
    document.addEventListener('click', clear);
    return () => document.removeEventListener('click', clear);
  }, []);

  const raf = useRef(0);
  // Κύλιση από τον χρήστη (τροχός, αφή, πλήκτρα, μπάρα): τέλος του «κλειδώματος» μετά από άλμα.
  useEffect(() => {
    const release = () => {
      jumpLock.current = null;
      restoreTo.current = null;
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
        const on = compactNow.current ? stuck : top >= largeEnd + 160;
        compactNow.current = on;
        setCompact(on);
        // Πλωτά κουμπιά: μαζί με τη μικρή μπάρα, εκτός όταν φαίνεται το υποσέλιδο (που έχει τις ίδιες ενέργειες).
        const footer = document.querySelector<HTMLElement>('[data-part="footer"]');
        const footerVisible = !!footer && !!sc && footer.getBoundingClientRect().top < sc.getBoundingClientRect().bottom;
        setFloatOn(on && !footerVisible);
        rememberPosition();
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
  }, [measure, rememberPosition]);

  // Αυτόματη κύλιση: σταθερή ταχύτητα (ρύθμιση, κλιμακωμένη με το μέγεθος γραμμάτων), με requestAnimationFrame πάνω στο
  // scrollTop (χωρίς βιβλιοθήκη). Η θέση κρατιέται ως δεκαδικός (η αργή ταχύτητα είναι κάτω από 1px ανά frame, που ο browser
  // στρογγυλεύει). Σταματά με κάθε κίνηση του χρήστη (τροχός, αφή, πάτημα, πλήκτρο), με παράθυρο, και στο υποσέλιδο.
  useEffect(() => {
    if (dialog) setAutoScroll(false);
  }, [dialog]);
  useEffect(() => {
    const el = scroller.current;
    if (!autoScroll || !el) return;
    const speed = SCROLL_SPEED[settings.scrollSpeed] * Math.min(1.5, Math.max(0.85, settings.fontScale));
    let pos = el.scrollTop;
    let last = performance.now();
    let id = 0;
    const step = (now: number) => {
      // (Το πολύ 0,1s ανά βήμα: μετά από κρυμμένη καρτέλα δεν πηδά.)
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      // Αν η σελίδα μετακινήθηκε αλλιώς (π.χ. σύρσιμο της μπάρας κύλισης), συνεχίζει από εκεί.
      if (Math.abs(el.scrollTop - pos) > 2) pos = el.scrollTop;
      pos += speed * dt;
      const footer = document.querySelector<HTMLElement>('[data-part="footer"]');
      const atEnd = pos >= el.scrollHeight - el.clientHeight || (!!footer && footer.getBoundingClientRect().top < el.getBoundingClientRect().bottom);
      if (atEnd) return setAutoScroll(false);
      el.scrollTop = pos;
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    // (Το πάτημα του ίδιου του κουμπιού δε μετρά ως κίνηση του χρήστη: αυτό κάνει την παύση. Ο τροχός μετρά παντού.)
    const stop = (e: Event) => {
      if (e.type === 'wheel' || !(e.target as Element | null)?.closest?.('[data-autoscroll]')) setAutoScroll(false);
    };
    const opts = { passive: true, capture: true } as const;
    const events = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
    for (const e of events) window.addEventListener(e, stop, opts);
    return () => {
      cancelAnimationFrame(id);
      for (const e of events) window.removeEventListener(e, stop, opts);
    };
  }, [autoScroll, settings.scrollSpeed, settings.fontScale]);

  function scrollToEl(el: HTMLElement | null, smooth = true) {
    if (!el) return;
    // Στη γραμμή ανάγνωσης (ίδια με τη μέτρηση), ώστε το «προηγούμενο» να μη δείχνει την ίδια θέση.
    const top = el.getBoundingClientRect().top + (scroller.current?.scrollTop ?? 0) - window.innerHeight * READING_LINE;
    scrollPageTo(Math.max(0, top), smooth);
  }

  // Αναζήτηση στην ακολουθία (παράθυρο): το σημείο που επιλέχθηκε. Ανοίγει το κλειστό κομμάτι του (αν είναι σε τέτοιο),
  // κυλά εκεί και το τονίζει («είμαι εδώ»).
  const [findTarget, setFindTarget] = useState<FindMatch | null>(null);
  useEffect(() => {
    if (!findTarget) return;
    if (findTarget.fold !== undefined) {
      const key = `${service.id}-${isoDate(ctx.date)}-${findTarget.si}-${findTarget.fold}`;
      if (!openFolds.has(key)) return setOpenFolds((s) => new Set(s).add(key));
    }
    const target = `${code}-${findTarget.si + 1}.${findTarget.bi + 1}${findTarget.line !== undefined ? `#${findTarget.line}` : ''}`;
    scrollToEl(document.querySelector<HTMLElement>(`main [data-code="${target}"]`));
    setHere(target);
    setFindTarget(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [findTarget, openFolds]);
  // Ctrl+F / Cmd+F: η αναζήτηση της ακολουθίας (βρίσκει και ό,τι είναι σε κλειστό κομμάτι). Με ανοιχτό παράθυρο (και
  // της ίδιας της αναζήτησης: δεύτερο Ctrl+F), η εύρεση του browser.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Το πλήκτρο F σε κάθε γλώσσα (με ελληνικά δίνει «φ»: μετρά το φυσικό πλήκτρο), όπως η εύρεση του browser. Σε
      // λατινική διάταξη άλλη από την αγγλική (π.χ. Dvorak), το γράμμα F.
      const key = e.key.toLowerCase();
      const isF = key === 'f' || (!/^[a-z]$/.test(key) && e.code === 'KeyF');
      if (!(e.ctrlKey || e.metaKey) || e.altKey || !isF || dialogRef.current) return;
      e.preventDefault();
      openDialog('search');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openDialog]);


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

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  };

  const onTapBlock = async (blockCode: string, text: string) => {
    if (settings.checkMode) {
      const ok = await copyText(`${blockCode} «${firstWords(text)}»`);
      showToast(ok ? `Αντιγράφηκε: ${blockCode}` : 'Δεν ήταν δυνατή η αντιγραφή');
      return;
    }
    setHere((h) => (h === blockCode ? null : blockCode));
  };

  // Τα διαδοχικά κείμενα με το ίδιο «fold»: μία γραμμή που ανοίγει (στη θέση τους, χωρίς να φύγει κανείς από την
  // ακολουθία). Στο PDF τυπώνονται όλα.
  const renderBlocks = (blocks: { b: Block; bi: number }[], si: number) => {
    const out: ReactNode[] = [];
    const foldOf = (b: Block) => (b.kind === 'var' || b.kind === 'choice' ? undefined : b.fold);
    for (let i = 0; i < blocks.length; ) {
      const { b, bi } = blocks[i]!;
      const fold = foldOf(b);
      if (!fold) {
        out.push(renderBlock(b, si, bi));
        i++;
        continue;
      }
      let j = i;
      while (j < blocks.length && foldOf(blocks[j]!.b) === fold) j++;
      const key = `${service.id}-${isoDate(ctx.date)}-${si}-${bi}`;
      const open = openFolds.has(key);
      out.push(
        <li key={`fold-${bi}`}>
          <button
            type="button"
            aria-expanded={open}
            onClick={() =>
              setOpenFolds((s) => {
                const n = new Set(s);
                if (open) n.delete(key);
                else n.add(key);
                return n;
              })
            }
            className={`my-2 flex w-full items-center gap-2 rounded-lg bg-paper-2 px-4 py-2 text-left text-sm font-medium italic text-rubric ${MOTION} ${FOCUS}`}
          >
            <IconChevron className={`flex-none ${MOTION} ${open ? 'rotate-90' : ''}`} />
            {fold}
          </button>
        </li>,
      );
      if (open) for (let k = i; k < j; k++) out.push(renderBlock(blocks[k]!.b, si, blocks[k]!.bi));
      i = j;
    }
    return out;
  };

  const renderBlock = (b: Block, si: number, bi: number) => {
    const blockCode = `${code}-${si + 1}.${bi + 1}`;
    const isHere = here === blockCode;
    const tip = b.tip ? <TipLine tip={b.tip} /> : null;
    if (b.kind === 'var') {
      const text = b.text ? substitute(b.text) : undefined;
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
    if (b.kind === 'choice') {
      // Επιλογή μέσα στη ροή (καρτέλες): ό,τι ακολουθεί είναι της επιλογής.
      return (
        <li key={bi}>
          {tip}
          <div role="radiogroup" aria-label={b.options.map((o) => o.label).join(' / ')} className={`mb-2 mt-6 grid gap-1 rounded-lg border bg-card p-1 print:hidden ${b.options.length > 2 ? 'grid-cols-3' : 'grid-cols-2'}`}>
            {b.options.map((o) => (
              <button
                key={o.value}
                type="button"
                role="radio"
                aria-checked={b.value === o.value}
                data-state={b.value === o.value ? 'active' : 'inactive'}
                onClick={() =>
                  b.name === 'apolytikion'
                    ? setVariantPick({ key: variantKey, value: o.value as ServiceVariant })
                    : setArtoPick({ key: variantKey, value: o.value === 'with' })
                }
                className={`min-h-8 cursor-pointer rounded-md px-1 text-sm font-medium leading-tight text-muted-foreground hover:text-ink data-[state=active]:bg-gold-bg data-[state=active]:text-brand ${FOCUS}`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </li>
      );
    }
    const text = substitute(b.text);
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
    <TooltipProvider delayDuration={700}>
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
          churchSearching={churchSearching}
          onSettings={() => openDialog('settings')}
          tiles={<ServiceTabs active={serviceId} current={otherDay ? null : route ? liveId : autoId} onSelect={selectService} available={servicesOn(route?.date ?? liturgicalDate('matins', liveNow))} />}
        />

        <div className="mx-auto w-full max-w-3xl flex-1">
        {/* Σταθερή μπάρα ανάγνωσης: ακολουθία, ενότητα, βιβλίο, και οι ενότητες για γρήγορο άλμα. */}
        <div ref={readingStart} aria-hidden="true" />
        {/* Η μπάρα ανάγνωσης (ακολουθία, μνήμη, PDF, βιβλίο, ενότητες) σε δύο μορφές, με το ίδιο περιεχόμενο: μεγάλη στη θέση
            της, στη ροή της σελίδας (όχι sticky), και μικρή, sticky, που εμφανίζεται από πάνω μόλις η μεγάλη φύγει από την
            οθόνη. Χωρίς αλλαγή μεγέθους με την κύλιση. (Πολλαπλάσια του 4: μικρή 12 + 24 + 8 + 32 + 20 = 96px, στο κινητό
            16 + 40 + 8 + 32 + 16 = 112px: 16 γύρω γύρω όπως στο πλάι, 8 ανάμεσα. Μεγάλη στο κινητό 40 + 40 + 8 + 32 + 40 = 160px, σε μεγάλη οθόνη 64 + 24 + 8 + 32 + 64 = 192px.) */}
        <div ref={bar} className="relative px-4 pb-10 pt-10 sm:pb-16 sm:pt-16 print:hidden">
          {/* Φόντο στο χρώμα της σελίδας (λίγο φαρδύτερο από τη στήλη, ώστε να καλύπτει το κείμενο από κάτω), και από κάτω
              Separator λίγο πέρα από το κείμενο (32px σε κάθε πλευρά, στο κινητό από άκρη σε άκρη), χωρίς σβήσιμο. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-paper sm:-inset-x-24" />
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 sm:-inset-x-4">
            <Separator />
          </div>
          {/* Μία γραμμή (ύψος 24px), κεντραρισμένα κάθετα με Separator ανάμεσα: ακολουθία (έντονα), μνήμη, PDF, και δεξιά το βιβλίο (το πολύ 40%).
              Ποτέ δεύτερη σειρά: ό,τι δεν χωρά κόβεται με «…» και φαίνεται ολόκληρο στο hover. */}
          <div className="mb-2 flex h-6 items-center gap-4 max-sm:h-10 max-sm:gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span className={`flex-none ${HEADING} leading-6 max-sm:text-base`}>{service.title}</span>
              <Separator orientation="vertical" className="self-center data-[orientation=vertical]:h-4" />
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
                      ? `${service.id === 'vespers' ? 'Ο Εσπερινός' : 'Το Απόδειπνο'} ανήκει στην επόμενη ημέρα (${formatLong(ctx.date)}), γι’ αυτό η μνήμη διαφέρει από την κεφαλίδα.`
                      : `${servedOnText(service.id, ctx.date)}.`
                    : undefined
                }
              >
                <span className="min-w-0 truncate text-sm leading-6 text-ink-soft">{ctx.commemorations.join(' · ')}</span>
              </TapTip>
              {/* PDF της ακολουθίας: μετά τη μνήμη, με Separator, στο ίδιο μέγεθος (14px) και χρώμα. Στο κινητό μόνο το
                  εικονίδιο (δε χωρά η φράση). Όχι δίπλα στο βιβλίο, που θα έμοιαζε να κατεβάζει το βιβλίο. */}
              <Separator orientation="vertical" className="self-center data-[orientation=vertical]:h-4" />
              <UIButton
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => void downloadPdf()}
                disabled={pdfBusy}
                aria-label="Λήψη σε PDF"
                className={`flex-none gap-1 self-center px-1.5 text-xs font-normal text-ink-soft disabled:opacity-100 ${BAR_ICON}`}
              >
                {pdfBusy ? <IconSpinner className="size-4 animate-spin" /> : <IconPdf className="size-4" />}
                <span className="max-sm:hidden">Λήψη σε PDF</span>
              </UIButton>
            </div>
            {/* Στο κινητό μόνο το εικονίδιο του βιβλίου (το όνομα στο tooltip με πάτημα), για να μη στριμώχνεται η γραμμή: κουμπί
                40×40 όπως το PDF. */}
            {barBook && <TapTip title="Βιβλίο" text={barBook} onlyIfTruncated className="max-w-[40%]">
              <span className={`${BOOK_CHIP} ${BAR_ICON}`}>
                <IconBook className="size-3.5 flex-none" />
                <span className="hidden min-w-0 truncate sm:inline">{barBook}</span>
              </span>
            </TapTip>}
          </div>
          <SectionChips
            sections={visible.map(({ s }) => ({ id: s.id, title: s.title }))}
            activeId={nav.section}
            onJump={jumpToSection}
          />
        </div>
        {createPortal(
          // Έξω από την περιοχή κύλισης (portal), όπως τα πλωτά: σταθερή πάνω, με μετάβαση στην εμφάνιση.
          <div
            aria-hidden={!compact}
            inert={!compact}
            // (pt-safe: κάτω από τη γραμμή κατάστασης του κινητού, στην εφαρμογή και σε εγκατεστημένη PWA.)
            className={`fixed inset-x-0 top-0 z-20 bg-paper pt-[env(safe-area-inset-top,0px)] transition duration-200 print:hidden ${compact ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-full opacity-0'}`}
          >
            <div className="relative mx-auto max-w-3xl px-4 pb-5 pt-3 max-sm:pb-4 max-sm:pt-4">
              {/* Φόντο στο χρώμα της σελίδας (λίγο φαρδύτερο από τη στήλη, ώστε να καλύπτει το κείμενο από κάτω), και από κάτω
                  Separator λίγο πέρα από το κείμενο (32px σε κάθε πλευρά, στο κινητό από άκρη σε άκρη), χωρίς σβήσιμο. */}
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-paper sm:-inset-x-24" />
              <div aria-hidden="true" className="absolute inset-x-0 bottom-0 sm:-inset-x-4">
                <Separator />
              </div>
              {/* Μία γραμμή (ύψος 24px), κεντραρισμένα κάθετα με Separator ανάμεσα: ακολουθία (έντονα), μνήμη, PDF, και δεξιά το βιβλίο (το πολύ 40%).
                  Ποτέ δεύτερη σειρά: ό,τι δεν χωρά κόβεται με «…» και φαίνεται ολόκληρο στο hover. */}
              <div className="mb-2 flex h-6 items-center gap-4 max-sm:h-10 max-sm:gap-2">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <span className={`flex-none ${HEADING} leading-6 max-sm:text-base`}>{service.title}</span>
              <Separator orientation="vertical" className="self-center data-[orientation=vertical]:h-4" />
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
                          ? `${service.id === 'vespers' ? 'Ο Εσπερινός' : 'Το Απόδειπνο'} ανήκει στην επόμενη ημέρα (${formatLong(ctx.date)}), γι’ αυτό η μνήμη διαφέρει από την κεφαλίδα.`
                          : `${servedOnText(service.id, ctx.date)}.`
                        : undefined
                    }
                  >
                    <span className="min-w-0 truncate text-sm leading-6 text-ink-soft">{ctx.commemorations.join(' · ')}</span>
                  </TapTip>
                  {/* PDF της ακολουθίας: μετά τη μνήμη, με Separator, στο ίδιο μέγεθος (14px) και χρώμα. Στο κινητό μόνο το
                      εικονίδιο (δε χωρά η φράση). Όχι δίπλα στο βιβλίο, που θα έμοιαζε να κατεβάζει το βιβλίο. */}
                  <Separator orientation="vertical" className="self-center data-[orientation=vertical]:h-4" />
                  <UIButton
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => void downloadPdf()}
                    disabled={pdfBusy}
                    aria-label="Λήψη σε PDF"
                    className={`flex-none gap-1 self-center px-1.5 text-xs font-normal text-ink-soft disabled:opacity-100 ${BAR_ICON}`}
                  >
                    {pdfBusy ? <IconSpinner className="size-4 animate-spin" /> : <IconPdf className="size-4" />}
                    <span className="max-sm:hidden">Λήψη σε PDF</span>
                  </UIButton>
                </div>
                {/* Στο κινητό μόνο το εικονίδιο του βιβλίου (το όνομα στο tooltip με πάτημα), για να μη στριμώχνεται η γραμμή: κουμπί
                40×40 όπως το PDF. */}
                {barBook && <TapTip title="Βιβλίο" text={barBook} onlyIfTruncated className="max-w-[40%]">
                  <span className={`${BOOK_CHIP} ${BAR_ICON}`}>
                    <IconBook className="size-3.5 flex-none" />
                    <span className="hidden min-w-0 truncate sm:inline">{barBook}</span>
                  </span>
                </TapTip>}
              </div>
              <SectionChips
                sections={visible.map(({ s }) => ({ id: s.id, title: s.title }))}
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
              {formatLong(servedDay({ date: ctx.date, service: service.id }))}
              {ctx.commemorations.length > 0 && ` · ${ctx.commemorations.join(' · ')}`}
            </p>
          </div>
          {service.variants && (
            <div role="radiogroup" aria-label="Ακολουθία" className="mb-2 grid grid-cols-2 gap-1 rounded-lg border bg-card p-1 print:hidden">
              {service.variants.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  role="radio"
                  aria-checked={service.variant === o.value}
                  data-state={service.variant === o.value ? 'active' : 'inactive'}
                  onClick={() => setVariantPick({ key: variantKey, value: o.value })}
                  className={`h-8 cursor-pointer rounded-md text-sm font-medium text-muted-foreground hover:text-ink data-[state=active]:bg-gold-bg data-[state=active]:text-brand ${FOCUS}`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          )}
          {service.notes.map((n) => (
            <p key={n} className="mt-4 rounded-2xl bg-gold-bg px-4 py-4 text-sm font-medium text-ink">
              {n}
            </p>
          ))}
          {visible.map(({ s, si, blocks }) => (
            <div key={`${service.id}-${s.id}`} id={`sec-${si}`} data-section={s.id} data-book={service.fixedBook}>
              <Section id={`title-${si}`} title={s.title}>
                {renderBlocks(blocks, si)}
              </Section>
            </div>
          ))}
        </main>


        {/* Κουμπιά κάτω, μόλις φύγει η μεγάλη μπάρα: αναζήτηση, αυτόματη κύλιση στη μέση, ρυθμίσεις (μόνο ό,τι χρειάζεται
            κανείς ενώ διαβάζει· το PDF είναι στη μπάρα και στο υποσέλιδο). Όλα με κείμενο: στο κινητό μπάρα με τρία ίσα
            κουμπιά, το εικονίδιο πάνω από το κείμενο (σε μία γραμμή δε χωρούν και τα τρία), στον υπολογιστή πλωτά χωριστά. */}
        <div
          ref={floating}
          aria-hidden={!showFloatingSettings}
          // (Στο κινητό: μπάρα απ' άκρη σ' άκρη, ίδια με την πάνω sticky: χρώμα της σελίδας και Separator, εδώ από πάνω. Ίδιο
          // κενό πάνω και κάτω (12px, όσο το pt-3 της πάνω μπάρας), και από κάτω μόνο η περιοχή της home bar.)
          className={`pointer-events-none fixed inset-x-0 bottom-0 z-20 pb-safe transition duration-200 max-sm:border-t max-sm:bg-paper max-sm:pb-[env(safe-area-inset-bottom,0px)] ${showFloatingSettings ? 'translate-y-0 opacity-100 max-sm:pointer-events-auto' : 'translate-y-4 opacity-0'}`}
        >
          <div className="mx-auto max-w-3xl px-4 pb-4 max-sm:pt-1 max-sm:pb-1">
            <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2 max-sm:grid-cols-3 max-sm:gap-1">
              <Button
                onClick={() => openDialog('search')}
                aria-keyshortcuts="Control+F Meta+F"
                tabIndex={showFloatingSettings ? 0 : -1}
                className={`${FLOAT_BTN} justify-self-start ${showFloatingSettings ? 'pointer-events-auto' : ''}`}
              >
                <IconSearch />
                <span>Αναζήτηση</span>
                {/* Η συντόμευση (μόνο με πληκτρολόγιο, όχι στην αφή ούτε σε στενή οθόνη): Kbd/KbdGroup του shadcn. */}
                {!COARSE && (
                  <KbdGroup className="ml-1 max-sm:hidden">
                    <Kbd>{IS_MAC ? '⌘' : 'Ctrl'}</Kbd>
                    <span>+</span>
                    <Kbd>F</Kbd>
                  </KbdGroup>
                )}
              </Button>
              <Button
                data-autoscroll
                onClick={() => setAutoScroll((a) => !a)}
                aria-pressed={autoScroll}
                tabIndex={showFloatingSettings ? 0 : -1}
                className={`${FLOAT_BTN} ${showFloatingSettings ? 'pointer-events-auto' : ''}`}
              >
                {autoScroll ? <IconPause /> : <IconPlay />}
                <span>{autoScroll ? 'Παύση' : 'Κύλιση'}</span>
              </Button>
              <Button
                onClick={() => openDialog('settings')}
                tabIndex={showFloatingSettings ? 0 : -1}
                className={`${FLOAT_BTN} justify-self-end ${showFloatingSettings ? 'pointer-events-auto' : ''}`}
              >
                <IconSettings />
                <span>Ρυθμίσεις</span>
              </Button>
            </div>
          </div>
        </div>

        {toast && (
          <div className="pointer-events-none fixed inset-x-4 bottom-24 z-50 flex justify-center">
            <div className="rounded-lg bg-ink px-4 py-2 text-sm text-paper shadow-lg">{toast}</div>
          </div>
        )}
        {/* Τα παράθυρα μένουν στη σελίδα (open), ώστε να παίζει η κίνηση και στο άνοιγμα και στο κλείσιμο. */}
        <FastCalendar open={dialog === 'fast'} now={liveNow} onClose={closeDialog} />
        <FindDialog
          open={dialog === 'search'}
          sections={service.sections}
          onClose={closeDialog}
          onSelect={(m) => {
            closeDialog();
            setFindTarget(m);
          }}
        />
        {/* (Μέσα στην ίδια την εφαρμογή κινητού δε χρειάζεται.) */}
        <Settings
          open={dialog === 'settings'}
            settings={settings}
            update={update}
            day={heroDate}
            pinned={otherDay || !!settings.testDateTime}
            today={liveNow}
            onPickDate={(date) => {
              if (settings.testDateTime) update({ testDateTime: null });
              // Η σημερινή ημέρα: πίσω στο «τώρα» (χωρίς καρφωμένη διεύθυνση).
              // Αλλιώς η ακολουθία που τελείται εκείνη την ημέρα (ο Εσπερινός της ανήκει λειτουργικά στην επόμενη).
              navigate(date.getTime() === startOfDay(liveNow).getTime() ? null : routeOn(date, serviceId));
              // (Οι Ρυθμίσεις μένουν ανοιχτές, όπως σε κάθε άλλη αλλαγή: εφαρμόζονται αμέσως, κλείνουν με το Χ.)
            }}
            onToday={() => {
              update({ testDateTime: null });
              navigate(null);
            }}
            onClose={closeDialog}
          />
        <ChurchPicker
          open={dialog === 'church'}
            current={settings.church}
            // Επιλογή με το χέρι: ο ναός δεν αλλάζει πια αυτόματα.
            onSelect={(c) => update({ church: c, churchAuto: false })}
            onClose={closeDialog}
          />
        </div>
        <Footer onService={openToday} onPdf={() => void downloadPdf()} onFast={() => openDialog('fast')} onChurch={() => openDialog('church')} onSettings={() => openDialog('settings')} storeBadge={!isNative} />
      </div>
    </ScrollArea>
    </TooltipProvider>
  );
}
