import type Lenis from 'lenis';
import { type RefObject, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { type ReadingStore, useReading } from '../lib/reading-state';
import { Button, COARSE, IconButton, IconMinus, IconPause, IconPlay, IconPlus, IconSearch, IconSettings, IS_MAC } from './kit';
import { Kbd, KbdGroup } from './ui/kbd';

/** Αυτόματη κύλιση: κάθε πόσα δευτερόλεπτα ανεβαίνει το κείμενο, από την πιο αργή στην πιο γρήγορη. */
const INTERVALS = [15, 12.5, 10, 7.5, 5, 2.5];
const LAST = INTERVALS.length - 1;
/** Κάθε ανέβασμα: πόσες γραμμές και σε πόσα δευτερόλεπτα. */
const STEP_LINES = 4;
const GLIDE_SECONDS = 1;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const DEFAULT_LEVEL = INTERVALS.indexOf(5);
const INTERVAL_KEY = 'analogion.scroll-interval';

function loadLevel(): number {
  try {
    const level = INTERVALS.indexOf(Number(localStorage.getItem(INTERVAL_KEY)));
    return level >= 0 ? level : DEFAULT_LEVEL;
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
export function FloatingBar({ reading, scroller, lenis, paused, onSearch, onSettings }: {
  reading: ReadingStore;
  scroller: RefObject<HTMLDivElement | null>;
  lenis: RefObject<Lenis | null>;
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
  const interval = useRef(INTERVALS[scrollLevel]!);
  useEffect(() => {
    interval.current = INTERVALS[scrollLevel]!;
  }, [scrollLevel]);
  const changeSpeed = (d: 1 | -1) => {
    const next = Math.min(LAST, Math.max(0, scrollLevel + d));
    setScrollLevel(next);
    try {
      localStorage.setItem(INTERVAL_KEY, String(INTERVALS[next]));
    } catch {
      /* ιδιωτική περιήγηση: χωρίς αποθήκευση */
    }
  };

  // Αυτόματη κύλιση με στάσεις: το κείμενο μένει ακίνητο όσο διαβάζεται, και κάθε λίγα δευτερόλεπτα ανεβαίνει απαλά λίγες γραμμές.
  // (Η συνεχής αργή κίνηση κούραζε τα μάτια: ή πηδούσε ανά pixel ή θόλωνε τα γράμματα.) Σταματά με κάθε κίνηση του χρήστη
  // (τροχός, αφή, πάτημα, πλήκτρο), με παράθυρο, και στο υποσέλιδο.
  useEffect(() => {
    if (paused) setAutoScroll(false);
  }, [paused]);
  useEffect(() => {
    const el = scroller.current;
    if (!autoScroll || !el) return;
    const footer = document.querySelector<HTMLElement>('[data-part="footer"]');
    const line = parseFloat(getComputedStyle(el.querySelector('main') ?? el).lineHeight) || 28;
    const distance = Math.round(line * STEP_LINES);
    const atEnd = () =>
      el.scrollTop >= el.scrollHeight - el.clientHeight - 1 || (!!footer && footer.getBoundingClientRect().top < el.getBoundingClientRect().bottom);
    const glide = () => {
      if (atEnd()) return setAutoScroll(false);
      const top = Math.round(el.scrollTop) + distance;
      if (lenis.current) lenis.current.scrollTo(top, { duration: GLIDE_SECONDS, easing: easeInOut });
      else el.scrollTo({ top, behavior: 'smooth' });
    };
    // Πόσο της στάσης έχει περάσει (0 έως 1): έτσι η αλλαγή ταχύτητας ισχύει αμέσως, και στη μέση της.
    let waited = 0;
    let last = performance.now();
    let id = 0;
    const step = (now: number) => {
      // (Το πολύ 0,1s ανά βήμα: όσο η καρτέλα είναι κρυμμένη δεν προχωρά.)
      waited += Math.min(0.1, Math.max(0, now - last) / 1000) / interval.current;
      last = now;
      if (waited >= 1) {
        waited = 0;
        glide();
      }
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    // (Το πρώτο ανέβασμα αμέσως: φαίνεται ότι ξεκίνησε.)
    glide();
    // (Τα πατήματα στην ίδια την κάτω μπάρα δε μετρούν ως κίνηση του χρήστη. Ο τροχός μετρά παντού.)
    const stop = (e: Event) => {
      if (e.type !== 'wheel' && (e.target as Element | null)?.closest?.('[data-autoscroll]')) return;
      // (Αμέσως: ένα ακόμη βήμα θα έκοβε την κύλιση που μόλις ξεκίνησε ο τροχός.)
      cancelAnimationFrame(id);
      setAutoScroll(false);
    };
    const opts = { passive: true, capture: true } as const;
    const events = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
    for (const e of events) window.addEventListener(e, stop, opts);
    return () => {
      cancelAnimationFrame(id);
      for (const e of events) window.removeEventListener(e, stop, opts);
    };
  }, [autoScroll, scroller, lenis]);

  return createPortal(
    // Έξω από την περιοχή κύλισης (portal): μέσα της τα tooltips έκλειναν σε κάθε βήμα της αυτόματης κύλισης.
    <div
      // (Ο τροχός πάνω στα κουμπιά κυλά τη σελίδα.)
      onWheel={(e) => {
        const l = lenis.current;
        if (l) l.scrollTo(l.targetScroll + e.deltaY, { programmatic: false });
        else scroller.current?.scrollBy({ top: e.deltaY });
      }}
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
