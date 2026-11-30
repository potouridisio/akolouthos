import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Block, Church, ServiceId } from './data/types';
import { composeAt, serviceForTime, SERVICE_CODES } from './typikon';
import { useSettings, episkoposText } from './hooks/useSettings';
import { useNow } from './hooks/useNow';
import { useNearestChurch } from './hooks/useNearestChurch';
import { Header } from './components/Header';
import { SectionChips, ServiceTabs } from './components/ServiceTabs';
import { Section } from './components/Section';
import { TextBlock } from './components/TextBlock';
import { VariableBlock } from './components/VariableBlock';
import { BottomBar } from './components/BottomBar';
import { Settings } from './components/Settings';
import { ChurchPicker } from './components/ChurchPicker';
import { copyText, firstWords, refText, substitute } from './lib/format';

interface VarTarget {
  id: string;
  sectionIndex: number;
  label: string;
  book: string;
}

const READING_LINE = 0.35;

export default function App() {
  const [settings, update] = useSettings();
  const now = useNow(settings.testDateTime);
  const autoId = serviceForTime(now);
  const [manual, setManual] = useState<{ id: ServiceId; forAuto: ServiceId } | null>(null);
  const serviceId = manual && manual.forAuto === autoId ? manual.id : autoId;

  const [showSettings, setShowSettings] = useState(false);
  const [showChurch, setShowChurch] = useState(false);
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
    () => composeAt(serviceId, now, { church: settings.church, royalPsalms: settings.royalPsalms, paraklesis: settings.paraklesis }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [serviceId, minuteKey, settings.church, settings.royalPsalms, settings.paraklesis],
  );
  const episkopos = episkoposText(settings);
  const code = SERVICE_CODES[service.id];

  // Κοντινότερος ναός από προεπιλογή (μόνο αν δεν έχει επιλεγεί και η άδεια θέσης υπάρχει ήδη).
  useNearestChurch(!settings.church, (c) => update({ church: c }));

  // Θέμα και μέγεθος γραμμάτων
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'auto') delete root.dataset.theme;
    else root.dataset.theme = settings.theme;
    root.style.setProperty('--scale', String(Math.min(1.5, Math.max(0.85, settings.fontScale))));
  }, [settings.theme, settings.fontScale]);

  // Νέα ακολουθία: στην αρχή
  useEffect(() => {
    window.scrollTo({ top: 0 });
    setHere(null);
  }, [service.id, ctx.date.getTime()]);

  const isCollapsed = useCallback(
    (sectionId: string, optional?: boolean) => {
      const inList = settings.collapsed.includes(`${service.id}:${sectionId}`);
      return optional ? !inList : inList;
    },
    [settings.collapsed, service.id],
  );

  const toggle = useCallback(
    (sectionId: string) => {
      const key = `${service.id}:${sectionId}`;
      const list = settings.collapsed.includes(key)
        ? settings.collapsed.filter((k) => k !== key)
        : [...settings.collapsed, key];
      update({ collapsed: list });
    },
    [settings.collapsed, service.id, update],
  );

  const visible = useMemo(
    () =>
      service.sections
        .map((s, si) => ({
          s,
          si,
          blocks: s.blocks
            .map((b, bi) => ({ b, bi }))
            .filter(({ b }) => !settings.variablesOnly || b.kind === 'var'),
        }))
        .filter((x) => x.blocks.length > 0),
    [service, settings.variablesOnly],
  );

  const targets: VarTarget[] = useMemo(() => {
    const out: VarTarget[] = [];
    for (const { s, si } of visible) {
      s.blocks.forEach((b, bi) => {
        if (b.kind === 'var') out.push({ id: `v-${si}-${bi}`, sectionIndex: si, label: b.label, book: refText(b.ref) });
      });
    }
    return out;
  }, [visible]);

  const targetElement = useCallback(
    (t: VarTarget): HTMLElement | null => {
      const sec = service.sections[t.sectionIndex];
      if (sec && isCollapsed(sec.id, sec.optional)) return document.getElementById(`sec-${t.sectionIndex}`);
      return document.getElementById(t.id);
    },
    [service.sections, isCollapsed],
  );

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
      if (top > line + 4) {
        next = i;
        break;
      }
      if (top < line - 4) prev = i;
    }
    // Scroll-spy: η τελευταία ενότητα που έχει περάσει τη γραμμή ανάγνωσης (για το ενεργό chip).
    let section: string | null = null;
    for (const el of document.querySelectorAll<HTMLElement>('[data-section]')) {
      if (el.getBoundingClientRect().top <= line) section = el.dataset.section ?? null;
      else break;
    }
    setNav((n) =>
      n.book === book && n.next === next && n.prev === prev && n.section === section ? n : { book, next, prev, section },
    );
  }, [targets, targetElement, service.fixedBook]);

  const raf = useRef(0);
  useEffect(() => {
    const onScroll = () => {
      cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [measure]);

  const scrollToEl = (el: HTMLElement | null) => {
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.3;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  };

  const goTo = (i: number) => {
    const target = targets[i];
    if (!target) return;
    const sec = service.sections[target.sectionIndex];
    if (sec && isCollapsed(sec.id, sec.optional)) {
      toggle(sec.id);
      setTimeout(() => scrollToEl(document.getElementById(target.id)), 60);
    } else scrollToEl(document.getElementById(target.id));
    setHere(`${code}-${target.id}`);
  };

  const jumpToSection = (sectionId: string) => {
    const si = service.sections.findIndex((s) => s.id === sectionId);
    const sec = service.sections[si];
    if (sec && isCollapsed(sec.id, sec.optional)) toggle(sec.id);
    setTimeout(() => scrollToEl(document.getElementById(`sec-${si}`)), 30);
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
  const nextLabel = nextTarget ? `${nextTarget.label} · ${nextTarget.book.split(' · ')[0]}` : null;

  const addCustom = (c: Church) => update({ customChurches: [c, ...settings.customChurches] });

  return (
    <div className="mx-auto min-h-dvh max-w-3xl pb-44">
      <Header
        service={service}
        ctx={ctx}
        now={now}
        testMode={!!settings.testDateTime}
        onSettings={() => setShowSettings(true)}
        onChurch={() => setShowChurch(true)}
        nativityFast={settings.nativityFast}
      />
      <div className="sticky top-0 z-10 flex flex-col gap-2 bg-paper/90 px-4 pb-2 pt-3 backdrop-blur-md">
        <ServiceTabs active={serviceId} current={autoId} onSelect={(id) => setManual({ id, forAuto: autoId })} />
        <SectionChips
          sections={visible.map(({ s }) => ({ id: s.id, title: s.title, hasVariable: s.blocks.some((b) => b.kind === 'var') }))}
          activeId={nav.section}
          onJump={jumpToSection}
        />
      </div>

      <main className="px-4 pb-6 pt-2 font-serif text-lg leading-relaxed">
        {service.notes.map((n) => (
          <p key={n} className="mt-3 rounded-r-2xl rounded-l-md border-l-4 border-rubric bg-card px-4 py-2.5 font-sans text-sm text-ink-soft shadow-sm ring-1 ring-line">
            {n}
          </p>
        ))}
        {visible.map(({ s, si, blocks }) => (
          <div key={`${service.id}-${s.id}`} id={`sec-${si}`} data-section={s.id} data-book={service.fixedBook}>
            <Section
              id={`title-${si}`}
              index={si + 1}
              title={s.title}
              collapsed={isCollapsed(s.id, s.optional)}
              onToggle={() => toggle(s.id)}
            >
              {blocks.map(({ b, bi }) => renderBlock(b, si, bi))}
            </Section>
          </div>
        ))}
        <p className="mb-2 mt-8 text-center font-sans text-xs text-ink-soft">
          Τα κείμενα χρειάζονται έλεγχο με τα επίσημα λειτουργικά βιβλία. Όπου λείπει κείμενο, ακολουθήστε την παραπομπή.
        </p>
      </main>

      <BottomBar
        book={nav.book || service.fixedBook}
        nextLabel={nextLabel}
        hasPrev={nav.prev >= 0}
        onPrev={() => goTo(nav.prev)}
        onNext={() => goTo(nav.next)}
      />

      {toast && (
        <div className="pointer-events-none fixed inset-x-4 bottom-44 z-50 flex justify-center">
          <div className="rounded-full bg-ink px-4 py-2 text-sm text-paper shadow-lg">{toast}</div>
        </div>
      )}
      {showSettings && <Settings settings={settings} update={update} now={now} onClose={() => setShowSettings(false)} />}
      {showChurch && (
        <ChurchPicker
          current={settings.church}
          custom={settings.customChurches}
          onSelect={(c) => update({ church: c })}
          onAddCustom={addCustom}
          onClose={() => setShowChurch(false)}
        />
      )}
    </div>
  );
}
