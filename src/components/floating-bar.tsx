import { type RefObject, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { type ReadingStore, useReading } from '../lib/reading-state';
import { Button, COARSE, IconButton, IconMinus, IconPause, IconPlay, IconPlus, IconSearch, IconSettings, IS_MAC } from './kit';
import { Kbd, KbdGroup } from './ui/kbd';

/** Αυτόματη κύλιση: pixel ανά δευτερόλεπτο (στο 100% των γραμμάτων), από την πιο αργή στην πιο γρήγορη. */
const SCROLL_SPEEDS = [8, 13, 18, 24, 31, 39, 50];
const LAST = SCROLL_SPEEDS.length - 1;
const DEFAULT_LEVEL = 3;
const LEVEL_KEY = 'analogion.scroll-level';

function loadLevel(): number {
  try {
    const n = Number(localStorage.getItem(LEVEL_KEY) ?? DEFAULT_LEVEL);
    return Number.isInteger(n) && n >= 0 && n <= LAST ? n : DEFAULT_LEVEL;
  } catch {
    return DEFAULT_LEVEL;
  }
}

/** Πλωτό κουμπί: στον υπολογιστή εικονίδιο και κείμενο σε μία γραμμή (40px)· στο κινητό, μέσα στην κάτω μπάρα, το εικονίδιο πάνω
 *  από το κείμενο, χωρίς δικό του πλαίσιο. */
const FLOAT_BTN =
  'h-10 shadow-lg dark:bg-card dark:hover:bg-accent max-sm:h-auto max-sm:w-full max-sm:flex-col max-sm:gap-1 max-sm:border-0 max-sm:bg-transparent max-sm:py-2 max-sm:text-sm max-sm:shadow-none max-sm:dark:bg-transparent max-sm:dark:hover:bg-accent';

/** Στο όριο της ταχύτητας: aria-disabled και όχι disabled, γιατί το disabled δε δέχεται πάτημα· αυτό περνούσε από πίσω, σταματούσε
 *  την κύλιση και, αφού άλλαζαν τα κουμπιά, άνοιγε τις Ρυθμίσεις ή την Αναζήτηση. */
const AT_LIMIT = 'aria-disabled:cursor-default aria-disabled:text-muted-foreground/40 aria-disabled:hover:bg-transparent sm:aria-disabled:hover:bg-card';

/**
 * Κουμπιά κάτω, μόλις φύγει η μεγάλη μπάρα: αναζήτηση αριστερά, αυτόματη κύλιση στη μέση, ρυθμίσεις δεξιά (μόνο ό,τι
 * χρειάζεται κανείς ενώ διαβάζει· το PDF είναι στη μπάρα). Όσο κυλά, η ταχύτητα: στον υπολογιστή − και + δίπλα
 * στην παύση, στο κινητό στη θέση των δύο άλλων (δε χωρούν και τα πέντε). Με κείμενο: στο κινητό μπάρα με τρία ίσα κουμπιά, το
 * εικονίδιο πάνω από το κείμενο, στον υπολογιστή πλωτά χωριστά.
 *
 * Χωριστό component με δική του κατάσταση (και η ταχύτητα εκτός Ρυθμίσεων): αλλιώς κάθε πάτημα ξανασχεδίαζε όλη την
 * ακολουθία και η κύλιση κολλούσε.
 */
export function FloatingBar({ reading, scroller, fontScale, paused, onSearch, onSettings }: {
  reading: ReadingStore;
  scroller: RefObject<HTMLDivElement | null>;
  fontScale: number;
  /** Ανοιχτό παράθυρο: η κύλιση σταματά. */
  paused: boolean;
  onSearch: () => void;
  onSettings: () => void;
}) {
  // Όσο κυλά, τα κουμπιά μένουν (η παύση είναι πάντα ένα πάτημα μακριά).
  const [autoScroll, setAutoScroll] = useState(false);
  const shown = useReading(reading, 'floating') || autoScroll;
  const [scrollLevel, setScrollLevel] = useState(loadLevel);
  // (Σε ref: αλλάζει χωρίς να ξαναρχίζει η κύλιση.)
  const speed = useRef(0);
  useEffect(() => {
    speed.current = SCROLL_SPEEDS[scrollLevel]! * Math.min(1.5, Math.max(0.85, fontScale));
  }, [scrollLevel, fontScale]);
  const changeSpeed = (d: 1 | -1) => {
    const next = Math.min(LAST, Math.max(0, scrollLevel + d));
    setScrollLevel(next);
    try {
      localStorage.setItem(LEVEL_KEY, String(next));
    } catch {
      /* ιδιωτική περιήγηση: χωρίς αποθήκευση */
    }
  };

  // Αυτόματη κύλιση με requestAnimationFrame πάνω στο scrollTop. Η θέση κρατιέται ως δεκαδικός (η αργή ταχύτητα είναι κάτω
  // από 1px ανά frame, που ο browser στρογγυλεύει). Σταματά με κάθε κίνηση του χρήστη (τροχός, αφή, πάτημα, πλήκτρο), με
  // παράθυρο, και στο υποσέλιδο.
  useEffect(() => {
    if (paused) setAutoScroll(false);
  }, [paused]);
  useEffect(() => {
    const el = scroller.current;
    if (!autoScroll || !el) return;
    let pos = el.scrollTop;
    let last = performance.now();
    let id = 0;
    const text = el.querySelector<HTMLElement>('main');
    if (text) text.style.willChange = 'transform';
    const footer = document.querySelector<HTMLElement>('[data-part="footer"]');
    const step = (now: number) => {
      // (Το πολύ 0,1s ανά βήμα: μετά από κρυμμένη καρτέλα δεν πηδά.)
      const dt = Math.min(0.1, Math.max(0, now - last) / 1000);
      last = now;
      // Αν η σελίδα μετακινήθηκε αλλιώς (π.χ. σύρσιμο της μπάρας κύλισης), συνεχίζει από εκεί.
      if (Math.abs(el.scrollTop - pos) > 2) pos = el.scrollTop;
      pos += speed.current * dt;
      const atEnd = pos >= el.scrollHeight - el.clientHeight || (!!footer && footer.getBoundingClientRect().top < el.getBoundingClientRect().bottom);
      if (atEnd) return setAutoScroll(false);
      // Ο browser κυλά μόνο κατά ολόκληρα pixel της οθόνης: στις αργές ταχύτητες το κείμενο κινιόταν σε κάποια καρέ και σε άλλα
      // όχι (τρεμόπαιζε). Το κλάσμα που λείπει το δίνει το transform, ώστε να προχωρά λίγο σε κάθε καρέ.
      const dpr = window.devicePixelRatio || 1;
      el.scrollTop = Math.floor(pos * dpr) / dpr;
      if (text) text.style.transform = `translate3d(0, ${(el.scrollTop - pos).toFixed(3)}px, 0)`;
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    // (Τα πατήματα στην ίδια την κάτω μπάρα δε μετρούν ως κίνηση του χρήστη. Ο τροχός μετρά παντού.)
    const stop = (e: Event) => {
      if (e.type === 'wheel' || !(e.target as Element | null)?.closest?.('[data-autoscroll]')) setAutoScroll(false);
    };
    const opts = { passive: true, capture: true } as const;
    const events = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
    for (const e of events) window.addEventListener(e, stop, opts);
    return () => {
      cancelAnimationFrame(id);
      if (text) {
        text.style.transform = '';
        text.style.willChange = '';
      }
      for (const e of events) window.removeEventListener(e, stop, opts);
    };
  }, [autoScroll, scroller]);

  return createPortal(
    // Έξω από την περιοχή κύλισης (portal): μέσα της τα tooltips έκλειναν σε κάθε βήμα της αυτόματης κύλισης.
    <div
      // (Ο τροχός πάνω στα κουμπιά κυλά τη σελίδα.)
      onWheel={(e) => scroller.current?.scrollBy({ top: e.deltaY })}
      // (Ούτε το πάτημα ανάμεσα στα κουμπιά της μπάρας σταματά την κύλιση.)
      data-autoscroll
      aria-hidden={!shown}
      // (Στο κινητό: μπάρα απ' άκρη σ' άκρη, ίδια με την πάνω sticky: χρώμα της σελίδας και Separator, εδώ από πάνω. Ίδιο
      // κενό πάνω και κάτω (12px, όσο το pt-3 της πάνω μπάρας), και από κάτω μόνο η περιοχή της home bar.)
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-20 pb-safe transition duration-200 max-sm:border-t max-sm:bg-paper max-sm:pb-[env(safe-area-inset-bottom,0px)] ${shown ? 'translate-y-0 opacity-100 max-sm:pointer-events-auto' : 'translate-y-4 opacity-0'}`}
    >
      <div className="mx-auto max-w-3xl px-4 pb-4 max-sm:pt-1 max-sm:pb-1">
        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2 max-sm:grid-cols-3 max-sm:gap-1">
          {autoScroll && (
            <Button
              onClick={() => changeSpeed(-1)}
              aria-disabled={scrollLevel === 0}
              className={`${FLOAT_BTN} ${AT_LIMIT} pointer-events-auto sm:hidden`}
            >
              <IconMinus />
              <span>Πιο αργά</span>
            </Button>
          )}
          <Button
            onClick={() => onSearch()}
            aria-keyshortcuts="Control+F Meta+F"
            tabIndex={shown ? 0 : -1}
            className={`${FLOAT_BTN} ${autoScroll ? 'max-sm:hidden' : ''} justify-self-start ${shown ? 'pointer-events-auto' : ''}`}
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
          <div className="flex justify-center gap-2">
            {autoScroll && (
              <IconButton
                aria-label="Πιο αργά"
                onClick={() => changeSpeed(-1)}
                aria-disabled={scrollLevel === 0}
                className={`pointer-events-auto shadow-lg max-sm:hidden dark:bg-card dark:hover:bg-accent ${AT_LIMIT}`}
              >
                <IconMinus />
              </IconButton>
            )}
            <Button
              onClick={() => setAutoScroll((a) => !a)}
              tabIndex={shown ? 0 : -1}
              className={`${FLOAT_BTN} ${shown ? 'pointer-events-auto' : ''}`}
            >
              {autoScroll ? <IconPause /> : <IconPlay />}
              <span>{autoScroll ? 'Παύση' : 'Κύλιση'}</span>
            </Button>
            {autoScroll && (
              <IconButton
                aria-label="Πιο γρήγορα"
                onClick={() => changeSpeed(1)}
                aria-disabled={scrollLevel === LAST}
                className={`pointer-events-auto shadow-lg max-sm:hidden dark:bg-card dark:hover:bg-accent ${AT_LIMIT}`}
              >
                <IconPlus />
              </IconButton>
            )}
          </div>
          <Button
            onClick={() => onSettings()}
            tabIndex={shown ? 0 : -1}
            className={`${FLOAT_BTN} ${autoScroll ? 'max-sm:hidden' : ''} justify-self-end ${shown ? 'pointer-events-auto' : ''}`}
          >
            <IconSettings />
            <span>Ρυθμίσεις</span>
          </Button>
          {autoScroll && (
            <Button
              onClick={() => changeSpeed(1)}
              aria-disabled={scrollLevel === LAST}
              className={`${FLOAT_BTN} ${AT_LIMIT} pointer-events-auto sm:hidden`}
            >
              <IconPlus />
              <span>Πιο γρήγορα</span>
            </Button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
