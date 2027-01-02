import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { dataVersion, subscribeData } from './data/days';
import { isNative, setStatusBarDark } from './lib/native';
import { canNotify, onNotificationTap, syncNotifications } from './lib/notifications';
import type { Block, ServiceId, ServiceVariant } from './data/types';
import { buildDay, celebratedAt, composeAt, liturgicalDate, nextService, nextServiceAt, serviceForTime, SERVICE_CODES, SERVICE_NAMES, SERVICE_ORDER, servicesOn } from './typikon';
import { formatLong, servedOnText, startOfDay } from './calendar';
import { isCovered } from './lib/coverage';
import { createReadingStore } from './lib/reading-state';
import { heldReading, HOLD_MS, readPosition, restorable, snippet, writePosition } from './lib/reading-position';
import { useKeepAwake } from './hooks/use-keep-awake';
import { isoDate, parseRoute, parseTodayRoute, routeMoment, routeOn, routePath, servedDay, SERVICE_SLUGS, type Route } from './lib/route';
import { easeInOut, useLenis } from './hooks/use-lenis';
import { LINE_HEIGHTS, TEXT_SIZES, useSettings } from './hooks/use-settings';
import { useNow } from './hooks/use-now';
import { useNearestChurch } from './hooks/use-nearest-church';
import { isOrthodoxChurch } from './lib/overpass';
import { Header } from './components/header';
import { MemoryLine } from './components/memory-line';
import { NextServiceTile, ServiceTabs } from './components/service-tabs';
import { Section } from './components/section';
import { TextBlock } from './components/text-block';
import { NoteBox, TipLine } from './components/tip-line';
import { VariableBlock } from './components/variable-block';
import { FastCalendar } from './components/fast-calendar';
import { CompactBar } from './components/compact-bar';
import { FloatingBar } from './components/floating-bar';
import { Footer } from './components/footer';
import { FindDialog } from './components/find-dialog';
import type { FindMatch } from './lib/find';
import { Settings, type SettingsTab } from './components/settings';
import { ChurchPicker } from './components/church-picker';
import { Button, FOCUS, IconChevron, IconInfo, IconPdf, IconSpinner, MOTION, SEGMENT, SEGMENTS } from './components/kit';
import { ScrollArea } from './components/ui/scroll-area';
import { Separator } from './components/ui/separator';
import { sameSpeaker } from './typikon/tips';
import { TooltipProvider } from './components/ui/tooltip';
import { copyText, firstWords, substitute } from './lib/format';

const READING_LINE = 0.35;

/** Το κομμάτι που βρίσκεται στη γραμμή ανάγνωσης: το τελευταίο που άρχισε πριν από αυτήν. */
function pieceAtReadingLine(): HTMLElement | null {
  const line = window.innerHeight * READING_LINE;
  let at: HTMLElement | null = null;
  for (const n of document.querySelectorAll<HTMLElement>('main [data-code]')) {
    if (n.getBoundingClientRect().top <= line) at = n;
    else break;
  }
  return at;
}

/** Αλλαγή ακολουθίας: σβήσιμο του παλιού κειμένου, εμφάνιση του νέου. */
const FADE_OUT_MS = 200;
const FADE_IN_MS = 500;

/** Οι διάλογοι με δική τους διεύθυνση (και τίτλο καρτέλας). */
const DIALOGS = {
  fast: { path: '/nisteia/', title: 'Νηστεία' },
  settings: { path: '/rythmiseis/', title: 'Ρυθμίσεις' },
  church: { path: '/naos/', title: 'Ναός' },
  search: { path: '/anazitisi/', title: 'Αναζήτηση' },
} as const;
type Dialog = keyof typeof DIALOGS;
const dialogAt = (path: string): Dialog | null => (Object.keys(DIALOGS) as Dialog[]).find((d) => DIALOGS[d].path === path) ?? null;
/** Το κουμπί για την ακολουθία που συνάπτεται αμέσως μετά (nextService). */
const CONTINUE: Partial<Record<ServiceId, string>> = {
  liturgy: 'Συνέχεια στη Θεία Λειτουργία',
  hours: 'Συνέχεια στις Μεγάλες Ώρες',
  vespers: 'Συνέχεια στον Εσπερινό',
  paraklesis: 'Συνέχεια στην Παράκληση',
};
/** Η εγγραφή του διαλόγου στο ιστορικό: η σελίδα από κάτω. */
type DialogState = { dialog: boolean; under: string };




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
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('general');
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
      if (!closingDialog) setHeld(null);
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
  const openSettings = (tab: SettingsTab) => {
    setSettingsTab(tab);
    openDialog('settings');
  };
  const closeDialog = useCallback(() => {
    const st = window.history.state as DialogState | null;
    // Ανοίχτηκε από την εφαρμογή: «Πίσω». Αλλιώς (απευθείας άνοιγμα) η σελίδα από κάτω, στη θέση του διαλόγου στο ιστορικό.
    if (st?.dialog) window.history.back();
    else {
      window.history.replaceState(null, '', (st?.under ?? '/') + window.location.search);
      setDialog(null);
    }
  }, []);
  const navigate = useCallback((next: Route | null) => {
    const path = next ? routePath(next.date, next.service) : '/';
    if (window.location.pathname !== path) window.history.pushState(null, '', path + window.location.search);
    setRoute(next);
    setHeld(null);
  }, []);

  const routeService: ServiceId | null = route ? (route.service ?? 'matins') : null;
  // Όσο διαβάζεται η ακολουθία, η ώρα της μένει εκεί που ήταν: αλλιώς στις 08:30 ο Όρθρος που αργεί γινόταν Λειτουργία
  // μέσα στην ανάγνωση. Στο άνοιγμα, η ακολουθία που διαβαζόταν ώς πριν από λίγο. Αφήνεται με άλλη επιλογή, ή μία ώρα μετά
  // την τελευταία κύλιση.
  const [resumed] = useState(() => {
    if (window.location.pathname !== '/' || settings.testDateTime) return null;
    const h = heldReading(readPosition(), Date.now());
    const id = SERVICE_ORDER.find((s) => s === h?.service);
    // (Μόνο της σημερινής ημέρας, όχι άλλης που είχε διαλέξει κάποιος.)
    return h && id && isoDate(liturgicalDate(id, new Date(h.at))) === h.day ? { id, at: h.at } : null;
  });
  const [held, setHeld] = useState<Date | null>(() => (resumed ? new Date(resumed.at) : null));
  const lastRead = useRef(resumed?.at ?? 0);
  useEffect(() => {
    setHeld((h) => (h && Date.now() - lastRead.current > HOLD_MS ? null : h));
  }, [liveNow]);
  const now = route && routeService ? routeMoment(route.date, routeService) : (held ?? liveNow);
  const autoId = serviceForTime(now);
  // Σελίδα «σήμερα» (π.χ. «/esperinos/» από αναζήτηση): αυτή η ακολουθία, για σήμερα (χωρίς καρφωμένη ημερομηνία).
  const [manual, setManual] = useState<{ id: ServiceId; forAuto: ServiceId } | null>(() => {
    if (resumed) return { id: resumed.id, forAuto: serviceForTime(new Date(resumed.at)) };
    const t = parseTodayRoute(window.location.pathname);
    return t && t !== 'fast' ? { id: t, forAuto: serviceForTime(liveNow) } : null;
  });
  const serviceId = routeService ?? (manual && manual.forAuto === autoId ? manual.id : autoId);
  // Άλλη ημέρα από τη σημερινή (η διεύθυνση της σημερινής ημέρας μετρά ως «σήμερα»: ισχύουν το «Τώρα» κ.λπ.).
  // (Και όταν πέρασαν τα μεσάνυχτα μέσα στην ανάγνωση.)
  const otherDay = route ? liturgicalDate(serviceId, liveNow).getTime() !== route.date.getTime() : startOfDay(now).getTime() !== startOfDay(liveNow).getTime();
  const liveId = celebratedAt(liveNow);
  // Η σελίδα «σήμερα» μιας ακολουθίας («/orthros/»), μέσα στην εφαρμογή (υποσέλιδο).
  const openToday = (id: ServiceId) => {
    const path = `/${SERVICE_SLUGS[id]}/`;
    if (window.location.pathname !== path) window.history.pushState(null, '', path + window.location.search);
    setRoute(null);
    setHeld(null);
    setManual({ id, forAuto: serviceForTime(liveNow) });
  };
  const selectService = (id: ServiceId) => {
    // Ίδια ημέρα τέλεσης (κεφαλίδα): ο Εσπερινός της ημέρας αυτής ανήκει λειτουργικά στην επόμενη.
    if (route) navigate(routeOn(servedDay(route), id));
    else {
      setHeld(null);
      setManual({ id, forAuto: serviceForTime(liveNow) });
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
        ? `${SERVICE_NAMES[serviceId]}, ${formatLong(servedDay(route))} | Ακόλουθος`
        : 'Ακόλουθος: Όρθρος, Θεία Λειτουργία, Εσπερινός και νηστεία σήμερα';
  }, [route, serviceId, dialog]);

  const [here, setHere] = useState<string | null>(null);
  // Τα κλειστά κομμάτια που άνοιξε κάποιος (π.χ. οι στίχοι πριν από τα στιχηρά): «ακολουθία-ημέρα-ενότητα-κείμενο».
  const [openFolds, setOpenFolds] = useState<ReadonlySet<string>>(() => new Set());
  const [toast, setToast] = useState<string | null>(null);
  // Ενεργή ενότητα και μπάρες: αλλάζουν στην κύλιση, χωρίς να ξανασχεδιάζεται η ακολουθία.
  const [reading] = useState(createReadingStore);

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
    // (variantKey: η ακολουθία και η λειτουργική ημέρα. Όχι η ώρα: ξαναχτιζόταν κάθε λεπτό, και κολλούσε η κύλιση.)
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [variantKey, settings.church, dataVer, variant, artoklasia],
  );
  // Ημέρα χωρίς πηγή (έξω από όσα καλύπτει το αρχικό κείμενο): καμία ακολουθία, μόνο το μήνυμα της κεφαλίδας.
  const covered = isCovered(ctx.date);
  const service = useMemo(() => (covered ? built : { ...built, notes: [], sections: [] }), [built, covered]);
  // Η κεφαλίδα δείχνει πάντα την ημέρα τέλεσης (σήμερα ή την επιλεγμένη), όχι τη λειτουργική ημέρα της ακολουθίας:
  // ο Εσπερινός ανήκει στην επόμενη ημέρα, αλλά η κεφαλίδα μένει στη σημερινή (η μπάρα ανάγνωσης δείχνει της ακολουθίας).
  const heroDate = route ? servedDay(route) : startOfDay(now);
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
  // Τι ακολουθεί στο ναό, και από ποιο σημείο (κουμπί εκεί, ή κάτω από το τελευταίο κείμενο).
  const next = useMemo(
    () => (covered ? nextService(serviceId, ctx) : null),
    [covered, serviceId, ctx],
  );
  const nextAt = useMemo(() => nextServiceAt(service, next), [service, next]);
  // (Σε ref: το κουμπί μέσα στα κείμενα δεν ξανασχεδιάζεται με το ρολόι.)
  const selectRef = useRef(selectService);
  selectRef.current = selectService;
  const changeRef = useRef<(id: ServiceId) => void>(() => undefined);
  const nextButton = next && <NextServiceTile id={next} label={CONTINUE[next] ?? ''} onClick={() => changeRef.current(next)} />;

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
  }, [settings.theme]);
  useEffect(() => {
    const root = document.documentElement;
    const size = `${TEXT_SIZES[settings.textSize]}rem`;
    const leading = String(LINE_HEIGHTS[settings.lineHeight]);
    const changed = root.style.getPropertyValue('--text-size') !== size || root.style.getPropertyValue('--text-leading') !== leading;
    // Με άλλο μέγεθος ή διάστιχο αλλάζει το ύψος όλων των κειμένων: το σημείο που διαβάζεται μένει στη θέση του στην οθόνη.
    // (Ποσοστό μέσα στο κομμάτι, όχι px: και το ίδιο το κομμάτι ψηλώνει. Στην κεφαλίδα δε χρειάζεται.)
    const sc = scroller.current;
    const reads = !!sc && sc.scrollTop > (readingStart.current?.offsetTop ?? 0);
    const piece = reads && changed ? pieceAtReadingLine() : null;
    const line = window.innerHeight * READING_LINE;
    const before = piece?.getBoundingClientRect();
    const part = before?.height ? Math.min(1, (line - before.top) / before.height) : 0;
    root.style.setProperty('--text-size', size);
    root.style.setProperty('--text-leading', leading);
    if (!sc || !piece) return;
    const after = piece.getBoundingClientRect();
    scrollPageTo(Math.max(0, sc.scrollTop + after.top + part * after.height - line));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.textSize, settings.lineHeight]);

  // Εφαρμογή κινητού: η γραμμή κατάστασης κατά το θέμα (και κατά το θέμα της συσκευής, όταν είναι «Αυτόματο»).
  useEffect(() => {
    if (!isNative) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => void setStatusBarDark(settings.theme === 'dark' || (settings.theme === 'auto' && media.matches));
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [settings.theme]);

  // Οι ειδοποιήσεις (αύριο εορτή / νηστεία), σε κάθε άνοιγμα και σε κάθε αλλαγή της ρύθμισης: στην εφαρμογή κινητού
  // γράφονται ξανά για τις επόμενες 60 ημέρες· στον browser η εγγραφή στον server του Web Push (μόνο όταν αλλάξει).
  useEffect(() => {
    if (canNotify) void syncNotifications(settings.notify, settings.notifyHour).catch(() => undefined);
  }, [settings.notify, settings.notifyHour]);
  // Πάτημα σε ειδοποίηση (εφαρμογή κινητού): η σελίδα της ημέρας της, στη θέση ό,τι φαίνεται (και ανοιχτού διαλόγου).
  useEffect(
    () =>
      onNotificationTap((path) => {
        if (window.location.pathname !== path) window.history.pushState(null, '', path);
        setDialog(null);
        setManual(null);
        setRoute(parseRoute(path));
      }),
    [],
  );

  // Η σελίδα κυλά μέσα στο ScrollArea (shadcn/ui), όχι στο παράθυρο.
  const scroller = useRef<HTMLDivElement>(null);
  const lenis = useLenis(scroller);
  /** Η ενότητα του τελευταίου άλματος (από chip): ενεργή ώσπου να κυλήσει κανείς μόνος του. */
  const jumpLock = useRef<string | null>(null);
  const scrollPageTo = (top: number, smooth = false) => {
    const el = scroller.current;
    if (!el) return;
    if (lenis.current) {
      // (Νέες διαστάσεις πριν από το άλμα: η ακολουθία μπορεί μόλις να άλλαξε.)
      lenis.current.resize();
      lenis.current.scrollTo(top, smooth ? { duration: 0.8 } : { immediate: true, force: true });
    } else if (typeof el.scrollTo === 'function') el.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' });
    else el.scrollTop = top;
  };

  // Νέα ακολουθία: στην αρχή του κειμένου της (κάτω από την κεφαλίδα), όχι στην κορυφή της σελίδας.
  // Αν κάποιος είναι ακόμη στην κεφαλίδα (π.χ. διαλέγει ημέρα), η θέση μένει ως έχει. Από τα πλακίδια: απαλά στο κείμενο.
  const readingStart = useRef<HTMLDivElement>(null);
  /** Η μεγάλη μπάρα ανάγνωσης (στη θέση της, πριν από το κείμενο). */
  const bar = useRef<HTMLDivElement>(null);
  /** Πατήθηκε πλακίδιο ακολουθίας: η σελίδα κυλά στην αρχή του κειμένου της, αφού σχεδιαστεί. */
  const toText = useRef(false);
  const glideTimer = useRef(0);
  const glideToText = () => {
    window.clearTimeout(glideTimer.current);
    // (Η κίνηση ξεκινά αφού σχεδιαστεί η ακολουθία: αλλιώς χάνονταν τα πρώτα
    // καρέ της και έμοιαζε με πήδημα.)
    glideTimer.current = window.setTimeout(
      () =>
        requestAnimationFrame(() => {
          const top = readingStart.current?.offsetTop ?? 0;
          if (!lenis.current) return scrollPageTo(top, true);
          lenis.current.resize();
          lenis.current.scrollTo(top, { duration: 1.2, easing: easeInOut });
        }),
      50,
    );
  };
  /** Η περιοχή της ανάγνωσης (τίτλος και κείμενα), που σβήνει και εμφανίζεται όταν αλλάζει η ακολουθία. */
  const reader = useRef<HTMLDivElement>(null);
  const fade = (to: '0' | '1', ms: number) => {
    const el = reader.current;
    if (!el) return;
    el.style.transition = `opacity ${ms}ms ease-in-out`;
    el.style.opacity = to;
  };
  /** Η ακολουθία που μόλις πατήθηκε: το πλακίδιό της επιλέγεται αμέσως, πριν αλλάξει το κείμενο. */
  const [picked, setPicked] = useState<ServiceId | null>(null);
  const swapTimer = useRef(0);
  // Αλλαγή ακολουθίας με σβήσιμο: το παλιό κείμενο σβήνει, αλλάζει όσο δε φαίνεται, και εμφανίζεται το νέο.
  // (Χωρίς κίνηση για όσους έχουν ζητήσει λιγότερη: τότε δεν υπάρχει Lenis.)
  const changeService = (id: ServiceId, glide = false) => {
    window.clearTimeout(swapTimer.current);
    const swap = () => {
      toText.current = glide;
      selectRef.current(id);
      setPicked(null);
    };
    if (!lenis.current) return swap();
    setPicked(id);
    fade('0', FADE_OUT_MS);
    swapTimer.current = window.setTimeout(() => {
      flushSync(swap);
      // (Αφού φανεί στην οθόνη το πρώτο καρέ της νέας ακολουθίας, που αργεί: αλλιώς η εμφάνιση τελείωνε πριν τη δει κανείς.)
      requestAnimationFrame(() => {
        swapTimer.current = window.setTimeout(() => requestAnimationFrame(() => fade('1', FADE_IN_MS)));
      });
    }, FADE_OUT_MS);
  };
  changeRef.current = changeService;
  /** Η καρτέλα που μόλις πατήθηκε μέσα στο κείμενο: επιλέγεται αμέσως, πριν αλλάξουν τα κείμενα. */
  const [pickedTab, setPickedTab] = useState<{ name: string; value: string } | null>(null);
  const tabTimer = useRef(0);
  // Αλλαγή καρτέλας μέσα στο κείμενο (Μηναίο ή Άγιος, με ή χωρίς αρτοκλασία): το ίδιο σβήσιμο με την αλλαγή ακολουθίας,
  // μόνο σε ό,τι ακολουθεί την καρτέλα (data-swap, styles.css).
  const changeTab = (from: HTMLElement | null, tab: { name: string; value: string }) => {
    window.clearTimeout(tabTimer.current);
    const swap = () => {
      if (tab.name === 'apolytikion') setVariantPick({ key: variantKey, value: tab.value as ServiceVariant });
      else setArtoPick({ key: variantKey, value: tab.value === 'with' });
      setPickedTab(null);
    };
    if (!lenis.current || !from) return swap();
    const fadeTab = (to: 'out' | 'in', ms: number) => {
      reader.current?.style.setProperty('--swap-ms', `${ms}ms`);
      from.dataset.swap = to;
    };
    setPickedTab(tab);
    fadeTab('out', FADE_OUT_MS);
    tabTimer.current = window.setTimeout(() => {
      flushSync(swap);
      requestAnimationFrame(() => {
        tabTimer.current = window.setTimeout(() => requestAnimationFrame(() => fadeTab('in', FADE_IN_MS)));
      });
    }, FADE_OUT_MS);
  };
  const openService = (id: ServiceId) => {
    // (Η ήδη επιλεγμένη: τίποτα δεν ξανασχεδιάζεται.)
    if (id === serviceId) {
      // (Και όταν μόλις είχε πατηθεί άλλη, που δεν πρόλαβε να αλλάξει.)
      window.clearTimeout(swapTimer.current);
      setPicked(null);
      fade('1', FADE_IN_MS);
      return glideToText();
    }
    changeService(id, true);
  };
  /** Η ακολουθία και ημέρα που φαίνεται (όχι στο πρώτο άνοιγμα, ούτε όταν το effect ξανατρέχει χωρίς αλλαγή). */
  const shownService = useRef<string | null>(null);
  useEffect(() => {
    const start = readingStart.current?.offsetTop ?? 0;
    const shown = `${service.id}|${ctx.date.getTime()}`;
    if (toText.current) glideToText();
    else if (shownService.current !== null && shownService.current !== shown && (scroller.current?.scrollTop ?? 0) > start) scrollPageTo(start);
    toText.current = false;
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
      const at = pieceAtReadingLine();
      if (!at?.dataset.code) return;
      lastRead.current = Date.now();
      setHeld((h) => h ?? liveNowRef.current);
      writePosition({
        key: readingKeyRef.current,
        code: at.dataset.code,
        text: snippet(at.textContent ?? ''),
        offset: line - at.getBoundingClientRect().top,
        at: Date.now(),
      });
    }, 500);
  }, []);

  // Η μπάρα: μεγάλη στη θέση της (όχι sticky). Μόλις φύγει από την οθόνη, εμφανίζεται από πάνω μικρή και sticky.
  const compactNow = useRef(false);
  // Η γραμμή προόδου κάτω από τη μικρή μπάρα (απευθείας στο DOM: αλλάζει σε κάθε κύλιση).
  const progress = useRef<HTMLDivElement>(null);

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

  const chips = useMemo(() => visible.map(({ s }) => ({ id: s.id, title: s.title })), [visible]);

  // Μέτρηση θέσης: η ενεργή ενότητα.
  const measure = useCallback(() => {
    const line = window.innerHeight * READING_LINE;
    // Scroll-spy: η τελευταία ενότητα που έχει περάσει τη γραμμή ανάγνωσης (για το ενεργό chip).
    // (Ανοχή: μετά από μετάβαση η ενότητα κάθεται πάνω στη γραμμή.)
    // Μετά από άλμα (από chip) μένει ενεργή η ενότητα του άλματος, ώσπου να κυλήσει κανείς μόνος του:
    // η ενότητα μπορεί να σταθεί λίγο κάτω από τη γραμμή (στρογγυλοποίηση, ή τέλος της σελίδας).
    let section: string | null = jumpLock.current;
    if (!section)
      for (const el of document.querySelectorAll<HTMLElement>('[data-section]')) {
        if (el.getBoundingClientRect().top <= line + 12) section = el.dataset.section ?? null;
        else break;
      }
    reading.set({ section });
    // (visible: άλλη ακολουθία, νέα μέτρηση.)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, reading]);

  // Πάτημα έξω από τα κείμενα: φεύγει το «είμαι εδώ» (το τονισμένο κομμάτι).
  useEffect(() => {
    const clear = (e: MouseEvent) => {
      const t = e.target as Element | null;
      if (!t?.closest?.('[data-part="piece"], [data-part="var-stanza"], [data-part="rubric"], [role="tooltip"], [role="dialog"]')) setHere(null);
    };
    document.addEventListener('click', clear);
    return () => document.removeEventListener('click', clear);
  }, []);

  // Πόσο από την ακολουθία έχει διαβαστεί: από το τέλος της μεγάλης μπάρας ώς το τέλος του κειμένου (όσο φαίνεται:
  // τα κλειστά κομμάτια δε μετρούν). Στην κύλιση ακολουθεί αμέσως, στην αλλαγή ύψους με μετάβαση.
  const textHeight = useRef(0);
  const animateUntil = useRef(0);
  const updateProgress = useCallback(() => {
    const line = progress.current;
    const sc = scroller.current;
    const text = document.querySelector<HTMLElement>('main');
    if (!line || !sc || !text) return;
    const top = sc.scrollTop;
    const start = (readingStart.current?.offsetTop ?? 0) + (bar.current?.offsetHeight ?? 0);
    const last = text.getBoundingClientRect().bottom + top - sc.getBoundingClientRect().bottom;
    const done = last > start ? Math.min(1, Math.max(0, (top - start) / (last - start))) : 1;
    // (Πλάτος και όχι scaleX: το transform σε κίνηση ζωγραφίζεται σε δικό του επίπεδο και άλλαζε το πάχος της γραμμής.)
    // Άλλαξε το ύψος: μετάβαση, που δεν τη διακόπτει η μικρή κύλιση που κάνει τότε μόνος του ο browser.
    if (text.offsetHeight !== textHeight.current) {
      textHeight.current = text.offsetHeight;
      animateUntil.current = performance.now() + 200;
    }
    line.style.transition = performance.now() < animateUntil.current ? 'transform 200ms' : 'none';
    line.style.transform = `translateX(${(done - 1) * 100}%)`;
  }, []);
  // Αλλάζει το ύψος του κειμένου χωρίς κύλιση: ανοίγει/κλείνει κομμάτι, με ή χωρίς αρτοκλασία, άλλη ακολουθία.
  useEffect(() => {
    const text = document.querySelector<HTMLElement>('main');
    if (!text) return;
    const ro = new ResizeObserver(() => updateProgress());
    ro.observe(text);
    return () => ro.disconnect();
  }, [updateProgress]);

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
    const footer = document.querySelector<HTMLElement>('[data-part="footer"]');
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
        const on = covered && (compactNow.current ? stuck : top >= largeEnd + 160);
        compactNow.current = on;
        updateProgress();
        // Πλωτά κουμπιά: μαζί με τη μικρή μπάρα, εκτός όταν φαίνεται το υποσέλιδο (που έχει τις ίδιες ενέργειες).
        const footerVisible = !!footer && !!sc && footer.getBoundingClientRect().top < sc.getBoundingClientRect().bottom;
        reading.set({ compact: on, floating: on && !footerVisible });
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
  }, [measure, rememberPosition, updateProgress, reading, covered]);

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
    reading.set({ section: sectionId });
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
    const foldOf = (b: Block) => (b.kind === 'choice' ? undefined : b.fold);
    for (let i = 0; i < blocks.length; ) {
      const { b, bi } = blocks[i]!;
      if (nextAt?.si === si && nextAt.bi === bi) out.push(<li key="next-service">{nextButton}</li>);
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
    if (nextAt?.si === si && nextAt.bi === service.sections[si]?.blocks.length) out.push(<li key="next-service">{nextButton}</li>);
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
      const active = pickedTab?.name === b.name ? pickedTab.value : b.value;
      return (
        <li key={bi}>
          {tip}
          <div role="radiogroup" aria-label={b.options.map((o) => o.label).join(' / ')} className={`mb-2 mt-6 ${SEGMENTS} print:hidden ${b.options.length > 2 ? 'grid-cols-3' : 'grid-cols-2'}`}>
            {b.options.map((o) => (
              <button
                key={o.value}
                type="button"
                role="radio"
                aria-checked={active === o.value}
                data-state={active === o.value ? 'active' : 'inactive'}
                onClick={(e) => active !== o.value && changeTab(e.currentTarget.closest('li'), { name: b.name, value: o.value })}
                className={SEGMENT}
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


  // Τα κείμενα ξανασχεδιάζονται μόνο όταν αλλάζει κάτι δικό τους (όχι με το ρολόι, τα παράθυρα κ.λπ.).
  const texts = useMemo(
    () =>
      visible.map(({ s, si, blocks }) => (
        <div key={`${service.id}-${s.id}`} id={`sec-${si}`} data-section={s.id} data-book={service.fixedBook}>
          <Section id={`title-${si}`} title={s.title}>
            {renderBlocks(blocks, si)}
          </Section>
        </div>
      )),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [visible, openFolds, here, settings.checkMode, openDialog, variantKey, next, nextAt, pickedTab],
  );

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
          today={startOfDay(liveNow)}
          onPickDate={(date) => {
            if (settings.testDateTime) update({ testDateTime: null });
            // Η σημερινή ημέρα: πίσω στο «τώρα» (χωρίς καρφωμένη διεύθυνση).
            // Αλλιώς η ακολουθία που τελείται εκείνη την ημέρα (ο Εσπερινός της ανήκει λειτουργικά στην επόμενη).
            navigate(date.getTime() === startOfDay(liveNow).getTime() ? null : routeOn(date, serviceId));
          }}
          uncovered={!covered}
          onToday={() => {
            if (settings.testDateTime) update({ testDateTime: null });
            navigate(null);
          }}
          onFast={() => openDialog('fast')}
          onChurch={() => openSettings('general')}
          churchSearching={churchSearching}
          onSettings={() => openSettings('general')}
          tiles={<ServiceTabs active={picked ?? serviceId} current={otherDay ? null : liveId} onSelect={openService} available={servicesOn(route?.date ?? liturgicalDate('matins', now))} />}
        />

        {/* (Χωρίς κείμενα για την ημέρα: κρυμμένη, μένει μόνο η κεφαλίδα με το μήνυμα.) */}
        <div ref={reader} className={`mx-auto w-full max-w-3xl flex-1 ${covered ? '' : 'invisible h-0 flex-none overflow-hidden'}`}>
        <div ref={readingStart} aria-hidden="true" />
        {/* Η μπάρα ανάγνωσης σε δύο μορφές. Μεγάλη, στη θέση της (κυλά με τη σελίδα): στο κέντρο, όπως οι τίτλοι των ενοτήτων,
            η ακολουθία, η μνήμη και το PDF. Μικρή (sticky), που εμφανίζεται από πάνω αφού η μεγάλη φύγει από την οθόνη:
            μόνο οι ενότητες ως chips.
            (Ύψη και κενά πολλαπλάσια του 8. Μεγάλη, ίδια σε κάθε οθόνη: 32 + τίτλος 32 + 8 + μνήμη 24 + 24 + PDF 40 + 32
            = 192px. Μικρή: 16 + 32 + 16 = 64px.) */}
        <div ref={bar} className="relative px-4 py-8 print:hidden">
          {/* Separator λίγο πέρα από το κείμενο (στο κινητό από άκρη σε άκρη). */}
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 sm:-inset-x-4">
            <Separator />
          </div>
          <h2 className="truncate text-center font-display text-2xl font-bold leading-8">{service.title}</h2>
          {/* Η μνήμη πάντα σε μία γραμμή (24px, και όταν λείπει): ίδιο ύψος μπάρας κάθε ημέρα. */}
          <div className="mt-2 flex h-6 justify-center">
            <MemoryLine commemorations={ctx.commemorations} className="text-sm" />
          </div>
          <div className="mt-6 flex h-10 justify-center">
            <Button onClick={() => void downloadPdf()} disabled={pdfBusy} className="disabled:opacity-100">
              {pdfBusy ? <IconSpinner className="animate-spin" /> : <IconPdf />}
              Λήψη σε PDF
            </Button>
          </div>
        </div>
        <CompactBar reading={reading} progress={progress} sections={chips} onJump={jumpToSection} />

        <main className="px-4 pb-6 pt-6 print:p-0">
          {/* Μόνο στην εκτύπωση/PDF: η ακολουθία, η ημέρα και η μνήμη. */}
          <div className="mb-6 hidden print:block">
            <h1 className="font-display text-2xl font-bold">{service.title}</h1>
            <p className="text-sm">{formatLong(servedDay({ date: ctx.date, service: service.id }))}</p>
            {ctx.commemorations.map((c) => (
              <p key={c} className="text-sm">
                {c}
              </p>
            ))}
          </div>
          {service.notes.map((n) => (
            <NoteBox key={n} icon={IconInfo} part="note" className="mt-4">
              {n}
            </NoteBox>
          ))}
          {texts}
          {!nextAt && nextButton}
        </main>


        <FloatingBar
          reading={reading}
          scroller={scroller}
          lenis={lenis}
          onSearch={() => openDialog('search')}
          onSettings={() => openSettings('reading')}
        />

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
          reading={reading}
          onClose={closeDialog}
          onSection={(id) => {
            closeDialog();
            jumpToSection(id);
          }}
          onSelect={(m) => {
            closeDialog();
            setFindTarget(m);
          }}
        />
        {/* (Μέσα στην ίδια την εφαρμογή κινητού δε χρειάζεται.) */}
        <Settings
          open={dialog === 'settings'}
          tab={settingsTab}
            settings={settings}
            update={update}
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
        <Footer onService={openToday} onFast={() => openDialog('fast')} onSettings={() => openSettings('general')} storeBadge={!isNative} />
      </div>
    </ScrollArea>
    {/* Οι ζώνες του συστήματος στο κινητό (ώρα πάνω, κουμπιά πλοήγησης κάτω) είναι διάφανες: από πίσω φόντο, αλλιώς το κείμενο
        και τα κουμπιά της σελίδας μπλέκονται μαζί τους. (Κάτω από τις μπάρες ανάγνωσης, z-20. Χωρίς ζώνες: ύψος 0.) */}
    <div aria-hidden="true" data-part="system-bar" className="pointer-events-none fixed inset-x-0 top-0 z-10 h-[env(safe-area-inset-top,0px)] bg-card print:hidden" />
    <div aria-hidden="true" data-part="system-bar" className="pointer-events-none fixed inset-x-0 bottom-0 z-10 h-[env(safe-area-inset-bottom,0px)] bg-paper print:hidden" />
    </TooltipProvider>
  );
}
