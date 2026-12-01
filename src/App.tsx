import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Block, ServiceId } from './data/types';
import { buildDay, composeAt, liturgicalDate, serviceForTime, SERVICE_CODES, SERVICE_NAMES } from './typikon';
import { formatLong, servedOnText, startOfDay } from './calendar';
import { parseRoute, parseTodayRoute, routeMoment, routePath, SERVICE_SLUGS, type Route } from './lib/route';
import { useSettings, episkoposText } from './hooks/useSettings';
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
import { Button, HEADING, IconBook, IconButton, IconPdf, IconSettings, IconListen, IconMore, IconSpinner, IconTop, NOTE, TapTip } from './components/kit';
import { ScrollArea } from './components/ui/scroll-area';
import Lenis from 'lenis';
import { DropdownMenu } from 'radix-ui';
import { buildIndex, locate, type Match } from './lib/locate';
import { speechSupported, useListen } from './hooks/useListen';
import { TooltipProvider } from './components/ui/tooltip';
import { copyText, firstWords, substitute } from './lib/format';

interface VarTarget {
  id: string;
  sectionIndex: number;
  label: string;
  book: string;
}

const READING_LINE = 0.35;
/** Γραμμή του μενού των πλωτών κουμπιών (κινητό): ίδιο ύψος με τα κουμπιά (40), εικονίδιο 16, ήπιο τόνισμα. */
const MENU_ITEM =
  'flex h-10 cursor-pointer select-none items-center gap-2 rounded-md px-3 text-sm font-medium text-ink outline-none data-disabled:opacity-60 data-highlighted:bg-paper-2 [&_svg]:size-4 [&_svg]:flex-none';



export default function App() {
  const [settings, update] = useSettings();
  // Διεύθυνση ημέρας/ακολουθίας («/2026-11-09/orthros/»): δείχνει εκείνη την ακολουθία, χωρίς να αλλάζει τις ρυθμίσεις.
  const [route, setRoute] = useState<Route | null>(() => parseRoute(window.location.pathname));
  useEffect(() => {
    const onPop = () => setRoute(parseRoute(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const navigate = useCallback((next: Route | null) => {
    const path = next ? routePath(next.date, next.service) : '/';
    if (window.location.pathname !== path) window.history.pushState(null, '', path + window.location.search);
    setRoute(next);
  }, []);

  const liveNow = useNow(settings.testDateTime);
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
  const selectService = (id: ServiceId) => {
    if (route) navigate({ date: route.date, service: id });
    else {
      setManual({ id, forAuto: autoId });
      // Σε σελίδα «σήμερα» (π.χ. «/orthros/»): η διεύθυνση ακολουθεί την επιλεγμένη ακολουθία.
      const t = parseTodayRoute(window.location.pathname);
      if (t && t !== id) window.history.pushState(null, '', `/${SERVICE_SLUGS[id]}/${window.location.search}`);
    }
  };

  // Τίτλος καρτέλας: η ακολουθία και η ημέρα όταν η διεύθυνση δείχνει συγκεκριμένη ημέρα.
  useEffect(() => {
    document.title = route ? `${SERVICE_NAMES[serviceId]} · ${formatLong(route.date)} | Ακόλουθος` : 'Ακόλουθος · Όρθρος, Θεία Λειτουργία, Εσπερινός και νηστεία σήμερα';
  }, [route, serviceId]);

  const [showSettings, setShowSettings] = useState(false);
  const [showChurch, setShowChurch] = useState(false);
  // «/nisteia/»: ανοίγει κατευθείαν το ημερολόγιο νηστείας.
  const [showFast, setShowFast] = useState(() => parseTodayRoute(window.location.pathname) === 'nisteia');
  const [here, setHere] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [nav, setNav] = useState<{ book: string; next: number; prev: number; section: string | null }>({
    book: '',
    next: 0,
    prev: -1,
    section: null,
  });

  const minuteKey = Math.floor(now.getTime() / 60_000);
  const { ctx, service } = useMemo(
    () => composeAt(serviceId, now, { church: settings.church }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [serviceId, minuteKey, route?.date.getTime(), settings.church],
  );
  // Η κεφαλίδα δείχνει πάντα την ημέρα (σήμερα ή την επιλεγμένη), όχι τη λειτουργική ημέρα της ακολουθίας:
  // ο Εσπερινός ανήκει στην επόμενη ημέρα, αλλά η κεφαλίδα μένει στη σημερινή (η μπάρα ανάγνωσης δείχνει της ακολουθίας).
  const heroDate = route ? route.date : startOfDay(liveNow);
  const heroCtx = useMemo(
    () => buildDay(heroDate, { church: settings.church }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [heroDate.getTime(), settings.church],
  );
  const episkopos = episkoposText(settings);
  // PDF της επιλεγμένης ακολουθίας, φτιαγμένο από την εφαρμογή (το pdfmake φορτώνεται μόνο τότε).
  const [pdfBusy, setPdfBusy] = useState(false);
  const downloadPdf = async () => {
    setPdfBusy(true);
    try {
      const { downloadServicePdf } = await import('./lib/pdf');
      await downloadServicePdf({ service, day: formatLong(ctx.date), servedOn: servedOnText(service.id, ctx.date), commemorations: ctx.commemorations, episkopos });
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
  // Ομαλή κύλιση (Lenis) στον τροχό και στα άλματα· στο κινητό μένει η φυσική κύλιση της αφής.
  // Όχι για όσους έχουν ζητήσει λιγότερη κίνηση (και όχι στα τεστ, όπου δεν υπάρχει matchMedia).
  const lenis = useRef<Lenis | null>(null);
  useEffect(() => {
    const el = scroller.current;
    if (!el || typeof window.matchMedia !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const l = new Lenis({ wrapper: el, content: (el.firstElementChild as HTMLElement | null) ?? el, autoRaf: true, lerp: 0.12 });
    lenis.current = l;
    return () => {
      l.destroy();
      lenis.current = null;
    };
  }, []);
  const scrollPageTo = (top: number, smooth = false) => {
    const el = scroller.current;
    if (!el) return;
    if (lenis.current) lenis.current.scrollTo(top, smooth ? { duration: 0.8 } : { immediate: true });
    else if (typeof el.scrollTo === 'function') el.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' });
    else el.scrollTop = top;
  };

  // Νέα ακολουθία: στην αρχή του κειμένου της (κάτω από την κεφαλίδα), όχι στην κορυφή της σελίδας.
  // Αν κάποιος είναι ακόμη στην κεφαλίδα (π.χ. διαλέγει από τα πλακίδια), η θέση μένει ως έχει.
  const readingStart = useRef<HTMLDivElement>(null);
  /** Η σταθερή μπάρα ανάγνωσης (μικραίνει με την κύλιση). */
  const bar = useRef<HTMLDivElement>(null);
  const firstService = useRef(true);
  useEffect(() => {
    const start = readingStart.current?.offsetTop ?? 0;
    if (firstService.current) firstService.current = false;
    else if ((scroller.current?.scrollTop ?? 0) > start) scrollPageTo(start);
    setHere(null);
    jumpLock.current = null;
  }, [service.id, ctx.date.getTime()]);

  // Πλωτά κουμπιά (κάτω δεξιά): εμφανίζονται μαζί με την κύλιση όσο μικραίνει η μπάρα, και σβήνουν καθώς έρχεται το
  // υποσέλιδο (που έχει τις ίδιες ενέργειες). Η εμφάνιση με CSS μεταβλητή (--float, 0→1)· εδώ μόνο αν είναι πατήσιμα.
  const floating = useRef<HTMLDivElement>(null);
  const [floatOn, setFloatOn] = useState(false);
  const showFloatingSettings = floatOn;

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
      if (!t?.closest?.('[data-part="piece"], [data-part="var"], [data-part="rubric"], [role="tooltip"]')) setHere(null);
    };
    document.addEventListener('click', clear);
    return () => document.removeEventListener('click', clear);
  }, []);

  const raf = useRef(0);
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
        const clamp = (x: number) => Math.min(1, Math.max(0, x));
        // Η μπάρα μικραίνει μαζί με την κύλιση: 0 πριν κολλήσει, 1 μετά από 96px (όσο χάνει σε ύψος· χωρίς re-render: CSS μεταβλητή).
        const shrink = clamp((top - start) / 96);
        bar.current?.style.setProperty('--shrink', String(shrink));
        // Πλωτά κουμπιά: εμφανίζονται στα ίδια 96px και σβήνουν στα πρώτα 96px του υποσέλιδου που μπαίνουν στην οθόνη.
        const footer = document.querySelector<HTMLElement>('[data-part="footer"]');
        const footerIn = footer && sc ? clamp((sc.getBoundingClientRect().bottom - footer.getBoundingClientRect().top) / 96) : 0;
        const show = shrink * (1 - footerIn);
        floating.current?.style.setProperty('--float', String(show));
        setFloatOn(show > 0.5);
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

  const scrollToEl = (el: HTMLElement | null) => {
    if (!el) return;
    // Στη γραμμή ανάγνωσης (ίδια με τη μέτρηση), ώστε το «προηγούμενο» να μη δείχνει την ίδια θέση.
    const top = el.getBoundingClientRect().top + (scroller.current?.scrollTop ?? 0) - window.innerHeight * READING_LINE;
    scrollPageTo(Math.max(0, top), true);
  };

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
    listen.start(
      (text) => {
        const m = locate(index, text, near, 8);
        if (m) go(m);
        return !!m;
      },
      (found, text, error) => {
        if (found) return;
        const m = locate(index, text, near, 5);
        if (m) go(m);
        else if (error === 'not-allowed' || error === 'service-not-allowed') showToast('Δε δόθηκε άδεια για το μικρόφωνο.');
        else if (error === 'network') showToast('Χρειάζεται σύνδεση στο διαδίκτυο.');
        else showToast('Δε βρέθηκε το σημείο· δοκιμάστε ξανά.');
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
      const text = b.text ? substitute(b.text, episkopos) : undefined;
      return (
        <div key={bi}>
        {tip}
        <VariableBlock
          key={bi}
          id={`v-${si}-${bi}`}
          block={b}
          code={blockCode}
          here={isHere || here === `${code}-v-${si}-${bi}`}
          checkMode={settings.checkMode}
          text={text}
          onTap={() => onTapBlock(blockCode, text ?? b.label)}
          onChurch={() => setShowChurch(true)}
        />
        </div>
      );
    }
    const text = substitute(b.text, episkopos);
    return (
      <div key={bi} data-book={service.fixedBook}>
        {tip}
        <TextBlock block={b} code={blockCode} here={isHere} checkMode={settings.checkMode} text={text} onTap={() => onTapBlock(blockCode, text)} />
      </div>
    );
  };



  return (
    <TooltipProvider delayDuration={300}>
    <ScrollArea className="h-dvh" viewportRef={scroller}>
      <div className="flex min-h-dvh flex-col">
        {/* Η κεφαλίδα σε όλο το πλάτος· τα κείμενα στη στήλη τους. */}
        <Header
          service={service}
          ctx={heroCtx}
          now={heroDate}
          testMode={!route && !!settings.testDateTime}
          pinned={otherDay}
          onToday={() => navigate(null)}
          onFast={() => setShowFast(true)}
          onChurch={() => setShowChurch(true)}
          onSettings={() => setShowSettings(true)}
          tiles={<ServiceTabs active={serviceId} current={otherDay ? null : route ? liveId : autoId} onSelect={selectService} />}
        />

        <div className="mx-auto w-full max-w-3xl flex-1">
        {/* Σταθερή μπάρα ανάγνωσης: ακολουθία, ενότητα, βιβλίο, και οι ενότητες για γρήγορο άλμα. */}
        <div ref={readingStart} aria-hidden="true" />
        {/* Μπάρα (πολλαπλάσια του 4): 12 + γραμμή τίτλου 24 + 8 + chips 32 + 20 = 96px (h-24). Σε μεγάλη οθόνη, στη θέση της,
            64 + 24 + 8 + 32 + 64 = 192px (h-48), και μικραίνει μαζί με την κύλιση σε 96 (--shrink: 0→1 στα πρώτα 96px μετά το
            κόλλημα, από τον χειριστή της κύλισης). Όσο μικραίνει, μεγαλώνει ισόποσα το κενό από κάτω: το κείμενο δεν «πηδά». */}
        <div
          ref={bar}
          className="sticky top-0 z-10 px-4 pb-5 pt-3 sm:mb-[calc(6rem*var(--shrink,0))] sm:pb-[calc(4rem-2.75rem*var(--shrink,0))] sm:pt-[calc(4rem-3.25rem*var(--shrink,0))] print:hidden"
        >
          {/* Φόντο με τη λεπτή γραμμή από κάτω: στο κινητό σε όλο το πλάτος· σε μεγάλη οθόνη λίγο φαρδύτερο από τη στήλη και σβήνει στις άκρες (.reading-fade). */}
          <div
            aria-hidden="true"
            className="reading-fade pointer-events-none absolute inset-y-0 inset-x-0 -z-10 border-b border-line bg-paper sm:-inset-x-24"
          />
          {/* Μία γραμμή, κεντραρισμένα κάθετα (όλα σε ύψος 24px): ακολουθία (έντονα, 18px), μνήμη (16px), και δεξιά το βιβλίο (το πολύ 40%).
              Ποτέ δεύτερη σειρά: ό,τι δεν χωρά κόβεται με «…» και φαίνεται ολόκληρο στο hover. */}
          <div className="mb-2 flex h-6 items-center gap-4">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span className={`flex-none ${HEADING} leading-6`}>{service.title}</span>
              {/* Η μνήμη και το βιβλίο κόβονται με «…»· ολόκληρα στο tooltip (hover ή πάτημα στο κινητό). */}
              <TapTip
                title="Μνήμη"
                text={
                  <>
                    {ctx.commemorations.join(' · ')}
                    {/* Εσπερινός/Απόδειπνο: της επόμενης ημέρας, γι' αυτό η μνήμη διαφέρει από την κεφαλίδα. */}
                    {(service.id === 'vespers' || service.id === 'compline') && (
                      <span className="mt-1 block">
                        {service.id === 'vespers' ? 'Ο Εσπερινός' : 'Το Απόδειπνο'} ανήκει στην επόμενη ημέρα ({formatLong(ctx.date)}), γι' αυτό η μνήμη διαφέρει από την κεφαλίδα.
                      </span>
                    )}
                  </>
                }
              >
                <span className={`min-w-0 truncate ${NOTE} text-base leading-6`}>{ctx.commemorations.join(' · ')}</span>
              </TapTip>
            </div>
            {/* Στο κινητό μόνο το εικονίδιο του βιβλίου (το όνομα στο tooltip με πάτημα), για να μη στριμώχνεται η γραμμή. */}
            <TapTip title="Βιβλίο" text={nav.book || service.fixedBook} align="right" className="max-w-[40%]">
              <IconBook className={`size-4 flex-none ${NOTE}`} />
              <span className={`hidden min-w-0 truncate sm:inline ${NOTE} text-sm leading-6`}>{nav.book || service.fixedBook}</span>
            </TapTip>
          </div>
          <SectionChips
            sections={visible.map(({ s }) => ({ id: s.id, title: s.title, hasVariable: s.blocks.some((b) => b.kind === 'var') }))}
            activeId={nav.section}
            onJump={jumpToSection}
          />
        </div>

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
          {visible.map(({ s, si, blocks }, vi) => (
            <div key={`${service.id}-${s.id}`} id={`sec-${si}`} data-section={s.id} data-book={service.fixedBook}>
              <Section id={`title-${si}`} index={vi + 1} total={visible.length} title={s.title} optional={s.optional}>
                {blocks.map(({ b, bi }) => renderBlock(b, si, bi))}
              </Section>
            </div>
          ))}
        </main>


        {/* Ρυθμίσεις στην ανάγνωση: πλωτό κουμπί κάτω δεξιά, μόλις η σταθερή μπάρα κολλήσει πάνω. */}
        <div
          ref={floating}
          aria-hidden={!showFloatingSettings}
          className="pointer-events-none fixed inset-x-0 bottom-0 z-20 translate-y-[calc((1-var(--float,0))*1rem)] pb-safe opacity-[var(--float,0)]"
        >
          {/* (Στο κινητό: «Πού είμαστε;», μενού με PDF και Ρυθμίσεις, και «στην κορυφή»· σε μεγάλη οθόνη όλα ορατά.) */}
          <div className="mx-auto flex max-w-3xl flex-wrap justify-end gap-2 px-4 pb-4">
            {/* «Πού είμαστε;» (beta): primary κουμπί· όσο ακούει, το εικονίδιο πάλλεται και ξαναπάτημα σταματά. */}
            {canListen && (
              <Button
                onClick={whereAreWe}
                tabIndex={showFloatingSettings ? 0 : -1}
                aria-pressed={listen.listening}
                className={`border-brand bg-brand text-byz-ink shadow-lg hover:bg-rubric hover:text-byz-ink dark:border-brand dark:bg-brand dark:hover:bg-role-d ${showFloatingSettings ? 'pointer-events-auto' : ''}`}
              >
                <IconListen className={listen.listening ? 'animate-pulse' : ''} />
                {listen.listening ? 'Ακούω…' : 'Πού είμαστε;'}
                <span className="rounded-sm bg-byz-ink/20 px-1 text-xs font-medium leading-4">beta</span>
              </Button>
            )}
            {/* PDF της ακολουθίας που διαβάζεται· στην προετοιμασία γυρίζει μόνο το εικονίδιο. (Στο κινητό: στο μενού.) */}
            <Button
              onClick={() => void downloadPdf()}
              disabled={pdfBusy}
              tabIndex={showFloatingSettings ? 0 : -1}
              className={`shadow-lg disabled:opacity-100 max-sm:hidden dark:bg-card dark:hover:bg-accent ${showFloatingSettings ? 'pointer-events-auto' : ''}`}
            >
              {pdfBusy ? <IconSpinner className="animate-spin" /> : <IconPdf />}
              Λήψη σε PDF
            </Button>
            <IconButton
              onClick={() => setShowSettings(true)}
              aria-label="Ρυθμίσεις"
              tabIndex={showFloatingSettings ? 0 : -1}
              className={`shadow-lg max-sm:hidden dark:bg-card dark:hover:bg-accent ${showFloatingSettings ? 'pointer-events-auto' : ''}`}
            >
              <IconSettings />
            </IconButton>
            {/* Στο κινητό: «Λήψη σε PDF» και «Ρυθμίσεις» σε μενού, για να μη στριμώχνονται τα κουμπιά. */}
            <DropdownMenu.Root modal={false}>
              <DropdownMenu.Trigger asChild>
                <IconButton
                  aria-label="Περισσότερα"
                  tabIndex={showFloatingSettings ? 0 : -1}
                  className={`shadow-lg sm:hidden dark:bg-card dark:hover:bg-accent ${showFloatingSettings ? 'pointer-events-auto' : ''}`}
                >
                  <IconMore />
                </IconButton>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  side="top"
                  align="end"
                  sideOffset={8}
                  className="z-50 min-w-48 rounded-lg border bg-card p-1 shadow-lg"
                >
                  <DropdownMenu.Item
                    disabled={pdfBusy}
                    onSelect={() => void downloadPdf()}
                    className={MENU_ITEM}
                  >
                    {pdfBusy ? <IconSpinner className="animate-spin" /> : <IconPdf />}
                    Λήψη σε PDF
                  </DropdownMenu.Item>
                  <DropdownMenu.Item onSelect={() => setShowSettings(true)} className={MENU_ITEM}>
                    <IconSettings />
                    Ρυθμίσεις
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
            {/* Τέρμα δεξιά, στη γωνία, όπως συνηθίζεται για το «στην κορυφή». */}
            <IconButton
              onClick={() => scrollPageTo(0, true)}
              aria-label="Στην κορυφή"
              tabIndex={showFloatingSettings ? 0 : -1}
              className={`shadow-lg dark:bg-card dark:hover:bg-accent ${showFloatingSettings ? 'pointer-events-auto' : ''}`}
            >
              <IconTop />
            </IconButton>
          </div>
        </div>

        {toast && (
          <div className="pointer-events-none fixed inset-x-4 bottom-24 z-50 flex justify-center">
            <div className="rounded-lg bg-ink px-4 py-2 text-sm text-paper shadow-lg">{toast}</div>
          </div>
        )}
        {showFast && <FastCalendar now={now} onClose={() => setShowFast(false)} />}
        {showSettings && (
          <Settings
            settings={settings}
            update={update}
            day={route ? route.date : startOfDay(liveNow)}
            pinned={otherDay || !!settings.testDateTime}
            onPickDate={(date) => {
              if (settings.testDateTime) update({ testDateTime: null });
              // Η σημερινή ημέρα: πίσω στο «τώρα» (χωρίς καρφωμένη διεύθυνση).
              navigate(date.getTime() === startOfDay(liveNow).getTime() ? null : { date, service: serviceId });
              setShowSettings(false);
            }}
            onToday={() => {
              update({ testDateTime: null });
              navigate(null);
            }}
            onClose={() => setShowSettings(false)}
            onChurch={() => {
              setShowSettings(false);
              setShowChurch(true);
            }}
          />
        )}
        {showChurch && (
          <ChurchPicker
            current={settings.church}
            // Επιλογή με το χέρι: ο ναός δεν αλλάζει πια αυτόματα.
            onSelect={(c) => update({ church: c, churchAuto: false })}
            onClose={() => setShowChurch(false)}
          />
        )}
        </div>
        <Footer onFast={() => setShowFast(true)} onChurch={() => setShowChurch(true)} onSettings={() => setShowSettings(true)} />
      </div>
    </ScrollArea>
    </TooltipProvider>
  );
}
