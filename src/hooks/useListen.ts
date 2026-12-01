import { useRef, useState } from 'react';

// Αναγνώριση ομιλίας του browser (Web Speech API, ελληνικά). Στο Chrome/Edge/Safari ο ήχος επεξεργάζεται από την
// υπηρεσία του browser (θέλει σύνδεση)· όπου δεν υπάρχει (π.χ. Firefox), το «Πού είμαστε;» δεν εμφανίζεται.
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type RecognitionCtor = new () => Recognition;

const ctor = (): RecognitionCtor | undefined => {
  if (typeof window === 'undefined') return undefined;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

export const speechSupported = () => !!ctor();

/** Πόσο ακούει το πολύ, αν δεν βρεθεί νωρίτερα το σημείο. */
const MAX_MS = 12_000;

/**
 * Ακούει μία φορά (όχι συνεχώς): onText με όλο το κείμενο ως τώρα (true = βρέθηκε, σταματά),
 * onDone στο τέλος (βρέθηκε ή όχι, το κείμενο, και το σφάλμα του browser αν υπήρξε).
 */
export function useListen() {
  const [listening, setListening] = useState(false);
  const stopRef = useRef<(() => void) | null>(null);
  const start = (onText: (text: string) => boolean, onDone: (found: boolean, text: string, error?: string) => void) => {
    const C = ctor();
    if (!C) return onDone(false, '', 'unsupported');
    const r = new C();
    r.lang = 'el-GR';
    r.continuous = true;
    r.interimResults = true;
    let text = '';
    let found = false;
    let done = false;
    let timer = 0;
    const finish = (error?: string) => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      try {
        r.stop();
      } catch {
        /* ήδη σταματημένο */
      }
      stopRef.current = null;
      setListening(false);
      onDone(found, text, error);
    };
    r.onresult = (e) => {
      let all = '';
      for (let i = 0; i < e.results.length; i++) all += ` ${e.results[i]?.[0]?.transcript ?? ''}`;
      text = all.trim();
      if (onText(text)) {
        found = true;
        finish();
      }
    };
    r.onerror = (e) => finish(e.error);
    r.onend = () => finish();
    timer = window.setTimeout(() => finish(), MAX_MS);
    stopRef.current = () => finish();
    try {
      r.start();
      setListening(true);
    } catch {
      finish('start');
    }
  };
  const stop = () => stopRef.current?.();
  return { listening, start, stop };
}
