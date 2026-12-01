import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Block, ServiceId } from './data/types';
import { composeAt, liturgicalDate, serviceForTime, SERVICE_CODES, SERVICE_NAMES } from './typikon';
import { formatLong, startOfDay } from './calendar';
import { parseRoute, routeMoment, routePath, type Route } from './lib/route';
import { useSettings, episkoposText } from './hooks/useSettings';
import { useNow } from './hooks/useNow';
import { useNearestChurch } from './hooks/useNearestChurch';
import { Header } from './components/Header';
import { SectionChips, ServiceTabs } from './components/ServiceTabs';
import { Section } from './components/Section';
import { TextBlock } from './components/TextBlock';
import { VariableBlock } from './components/VariableBlock';
import { BottomBar } from './components/BottomBar';
import { FastCalendar } from './components/FastCalendar';
import { Settings } from './components/Settings';
import { ChurchPicker } from './components/ChurchPicker';
import { DayInfo } from './components/DayInfo';
import { IconButton, IconSliders } from './components/kit';
import { ScrollArea } from './components/ui/scroll-area';
import { TooltipProvider } from './components/ui/tooltip';
import { copyText, firstWords, substitute } from './lib/format';

interface VarTarget {
  id: string;
  sectionIndex: number;
  label: string;
  book: string;
}

const READING_LINE = 0.35;

/** Ημέρες σε γενική («της Τετάρτης»). */
const WEEKDAYS_GEN = ['Κυριακής', 'Δευτέρας', 'Τρίτης', 'Τετάρτης', 'Πέμπτης', 'Παρασκευής', 'Σαββάτου'];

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
  const [manual, setManual] = useState<{ id: ServiceId; forAuto: ServiceId } | null>(null);
  const serviceId = routeService ?? (manual && manual.forAuto === autoId ? manual.id : autoId);
  // Άλλη ημέρα από τη σημερινή (η διεύθυνση της σημερινής ημέρας μετρά ως «σήμερα»: ισχύουν το «Τώρα» κ.λπ.).
  const otherDay = !!route && liturgicalDate(serviceId, liveNow).getTime() !== route.date.getTime();
  const liveId = serviceForTime(liveNow);
  // Εσπερινός και Απόδειπνο ανήκουν στην επόμενη (λειτουργική) ημέρα: σημείωση μέσα στο πλακίδιο.
  const eveningNotes = useMemo(() => {
    const of = (id: ServiceId) => {
      const d = route ? route.date : liturgicalDate(id, now);
      return `της ${WEEKDAYS_GEN[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`;
    };
    return { vespers: of('vespers'), compline: of('compline') };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route?.date.getTime(), Math.floor(now.getTime() / 60_000)]);
  const selectService = (id: ServiceId) => {
    if (route) navigate({ date: route.date, service: id });
    else setManual({ id, forAuto: autoId });
  };

  // Τίτλος καρτέλας: η ακολουθία και η ημέρα όταν η διεύθυνση δείχνει συγκεκριμένη ημέρα.
  useEffect(() => {
    document.title = route ? `${SERVICE_NAMES[serviceId]} · ${formatLong(route.date)} | Ακόλουθος` : 'Ακόλουθος · Οι ορθόδοξες ακολουθίες της ημέρας';
  }, [route, serviceId]);

  const [showSettings, setShowSettings] = useState(false);
  const [showChurch, setShowChurch] = useState(false);
  const [showDay, setShowDay] = useState(false);
  const [showFast, setShowFast] = useState(false);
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
  const episkopos = episkoposText(settings);
  const code = SERVICE_CODES[service.id];

  // Αυτόματος ναός: ο κοντινότερος, σε κάθε άνοιγμα (μέχρι να διαλέξει κάποιος ναό με το χέρι).
  useNearestChurch(settings.churchAuto, settings.church, (c) => update({ church: c }));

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
  const firstService = useRef(true);
  useEffect(() => {
    const start = readingStart.current?.offsetTop ?? 0;
    if (firstService.current) firstService.current = false;
    else if ((scroller.current?.scrollTop ?? 0) > start) scrollPageTo(start);
    setHere(null);
    jumpLock.current = null;
  }, [service.id, ctx.date.getTime()]);

  // Η γραμμή εφαρμογής (με τις ρυθμίσεις) έχει φύγει από την οθόνη: οι ρυθμίσεις εμφανίζονται στη σταθερή μπάρα.
  const [barSettings, setBarSettings] = useState(false);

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
        // (64px: το ύψος της γραμμής εφαρμογής.)
        setBarSettings((scroller.current?.scrollTop ?? 0) > 64);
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

  const goTo = (i: number) => {
    const target = targets[i];
    if (!target) return;
    lockTo(service.sections[target.sectionIndex]?.id);
    scrollToEl(document.getElementById(target.id));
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
      showToast(ok ? `Αντιγράφηκε: ${blockCode}` : 'Η αντιγραφή απέτυχε');
      return;
    }
    setHere((h) => (h === blockCode ? null : blockCode));
  };

  const renderBlock = (b: Block, si: number, bi: number) => {
    const blockCode = `${code}-${si + 1}.${bi + 1}`;
    const isHere = here === blockCode;
    if (b.kind === 'var') {
      const text = b.text ? substitute(b.text, episkopos) : undefined;
      return (
        <VariableBlock
          key={bi}
          id={`v-${si}-${bi}`}
          block={b}
          code={blockCode}
          here={isHere || here === `${code}-v-${si}-${bi}`}
          checkMode={settings.checkMode}
          text={text}
          onTap={() => onTapBlock(blockCode, text ?? b.label)}
        />
      );
    }
    const text = substitute(b.text, episkopos);
    return (
      <div key={bi} data-book={service.fixedBook}>
        <TextBlock block={b} code={blockCode} here={isHere} checkMode={settings.checkMode} text={text} onTap={() => onTapBlock(blockCode, text)} />
      </div>
    );
  };

  const nextTarget = targets[nav.next];
  const nextLabel = nextTarget ? nextTarget.label : null;
  const prevLabel = targets[nav.prev]?.label ?? null;


  return (
    <TooltipProvider delayDuration={300}>
    <ScrollArea className="h-dvh" viewportRef={scroller}>
      <div className="min-h-dvh pb-32">
        {/* Η κεφαλίδα σε όλο το πλάτος· τα κείμενα στη στήλη τους. */}
        <Header
          service={service}
          ctx={ctx}
          now={now}
          testMode={!route && !!settings.testDateTime}
          pinned={otherDay}
          onToday={() => navigate(null)}
          onFast={() => setShowFast(true)}
          onChurch={() => setShowChurch(true)}
          onSettings={() => setShowSettings(true)}
          tiles={<ServiceTabs active={serviceId} current={otherDay ? null : route ? liveId : autoId} onSelect={selectService} notes={eveningNotes} />}
        />

        <div className="mx-auto max-w-3xl">
        {/* Σταθερή μπάρα ανάγνωσης: ακολουθία, ενότητα, βιβλίο, και οι ενότητες για γρήγορο άλμα. */}
        <div ref={readingStart} aria-hidden="true" />
        <div className="sticky top-0 z-10 px-4 py-4">
          {/* Φόντο σε όλο το πλάτος της οθόνης (όπως η γραμμή εφαρμογής), με λεπτή γραμμή από κάτω. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-1/2 -z-10 w-screen -translate-x-1/2 border-b border-line bg-card/90 backdrop-blur-xl" />
          <div className="mb-3 flex items-center gap-4">
            {/* Ακολουθία και μνήμη: ανοίγουν την καρτέλα «Σήμερα» (μνήμη, ήχος, νηστεία, ανάγνωσμα, ναός). */}
            <button type="button" onClick={() => setShowDay(true)} aria-label="Η ημέρα" className="flex h-10 min-w-0 flex-1 flex-col justify-center text-left">
              <p className="truncate text-base font-bold leading-tight">
                <span className="font-serif text-lg">{service.title}</span>
                <span className="ml-2 text-xs font-semibold text-brand">{nav.book || service.fixedBook}</span>
              </p>
              <p className="truncate text-xs font-medium text-ink-soft">{ctx.commemorations.join(' · ')}</p>
            </button>
            {/* Οι ρυθμίσεις μένουν προσβάσιμες στην ανάγνωση: εδώ μόνο όταν η γραμμή εφαρμογής έχει κυλήσει έξω. */}
            {barSettings && (
              <IconButton onClick={() => setShowSettings(true)} aria-label="Ρυθμίσεις">
                <IconSliders />
              </IconButton>
            )}
          </div>
          <SectionChips
            sections={visible.map(({ s }) => ({ id: s.id, title: s.title, hasVariable: s.blocks.some((b) => b.kind === 'var') }))}
            activeId={nav.section}
            onJump={jumpToSection}
          />
        </div>

        <main className="px-4 pb-6 pt-6 text-base leading-relaxed">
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
          <p className="mb-2 mt-10 text-center text-xs text-ink-soft">
            Τα κείμενα χρειάζονται έλεγχο με τα επίσημα λειτουργικά βιβλία. Όπου λείπει κείμενο, ακολουθήστε την παραπομπή.
          </p>
        </main>

        <BottomBar nextLabel={nextLabel} prevLabel={prevLabel} onPrev={() => goTo(nav.prev)} onNext={() => goTo(nav.next)} />

        {toast && (
          <div className="pointer-events-none fixed inset-x-4 bottom-24 z-50 flex justify-center">
            <div className="rounded-lg bg-ink px-4 py-2 text-sm text-paper shadow-lg">{toast}</div>
          </div>
        )}
        {showDay && (
          <DayInfo
            ctx={ctx}
            now={now}
            onClose={() => setShowDay(false)}
            onChurch={() => {
              setShowDay(false);
              setShowChurch(true);
            }}
            onFast={() => {
              setShowDay(false);
              setShowFast(true);
            }}
          />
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
            auto={settings.churchAuto}
            onAuto={(on) => update({ churchAuto: on })}
            // Επιλογή με το χέρι: ο ναός δεν αλλάζει πια αυτόματα.
            onSelect={(c) => update({ church: c, churchAuto: false })}
            onClose={() => setShowChurch(false)}
          />
        )}
        </div>
      </div>
    </ScrollArea>
    </TooltipProvider>
  );
}
