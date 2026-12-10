import type { ServiceId } from '../data/types';
import { StoreBadges } from './app-download';
import type { ReactNode } from 'react';
import { Separator } from '@/components/ui/separator';
import { Logo, LABEL, MOTION, NOTE, SECTION_TITLE } from './kit';

interface Props {
  /** Η σελίδα «σήμερα» μιας ακολουθίας, μέσα στην εφαρμογή (χωρίς νέα φόρτωση). */
  onService: (id: ServiceId) => void;
  onFast: () => void;
  onChurch: () => void;
  onSettings: () => void;
  /** «Προσθήκη στο ημερολόγιο» (το εορτολόγιο στο ημερολόγιο του κινητού). */
  onCalendar: () => void;
  /** Λήψη της ακολουθίας που φαίνεται σε PDF. */
  onPdf: () => void;
  /** Το κουμπί του Google Play (όχι μέσα στην ίδια την εφαρμογή). */
  storeBadge?: boolean;
}

/** Σύνδεσμος του υποσέλιδου: κείμενο σε γκρι, με χρώμα στο πέρασμα του δείκτη. */
function FooterLink({ href, onClick, children }: { href?: string; onClick?: () => void; children: ReactNode }) {
  const cls = `text-sm text-ink-soft underline-offset-4 hover:text-brand hover:underline ${MOTION}`;
  return (
    <li>
      {href ? (
        <a
          href={href}
          // Με onClick: το απλό κλικ μένει στην εφαρμογή (π.χ. ο διάλογος της νηστείας). Νέα καρτέλα ή παράθυρο ανοίγει τη διεύθυνση.
          onClick={
            onClick
              ? (e) => {
                  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  onClick();
                }
              : undefined
          }
          className={cls}
        >
          {children}
        </a>
      ) : (
        <button type="button" onClick={onClick} className={`cursor-pointer text-left ${cls}`}>
          {children}
        </button>
      )}
    </li>
  );
}

/**
 * Υποσέλιδο σε όλο το πλάτος (ίδιο φόντο με τη ζώνη της κεφαλίδας): το λογότυπο με μια φράση, σύνδεσμοι προς τις
 * σελίδες «σήμερα» (Όρθρος, Θεία Λειτουργία, Εσπερινός, Απόδειπνο, Νηστεία) και τα εργαλεία της εφαρμογής.
 */
export function Footer({ onService, onFast, onChurch, onSettings, onCalendar, onPdf, storeBadge = false }: Props) {
  return (
    <footer data-part="footer" className="mt-16 border-t border-line bg-paper-2 print:hidden">
      <div className="mx-auto grid max-w-3xl gap-8 px-4 py-12 sm:grid-cols-[2fr_1fr_1fr]">
        <div>
          <p className="flex items-center gap-2 font-display text-lg font-bold">
            <Logo className="size-8" />
            Ακόλουθος
          </p>
          <p className={`mt-4 max-w-xs ${NOTE} text-sm leading-6`}>Οι ορθόδοξες ακολουθίες της ημέρας, όπως ψάλλονται στον ναό, με οδηγίες για τους πιστούς, και σε PDF. Λειτουργεί και χωρίς σύνδεση.</p>
          {/* Σήματα καταστημάτων (όχι μέσα στην ίδια την εφαρμογή κινητού). */}
          {storeBadge && (
            <div className="mt-4">
              <StoreBadges />
            </div>
          )}
        </div>
        <nav aria-label="Σήμερα">
          <h2 className={`mb-4 ${SECTION_TITLE}`}>Σήμερα</h2>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            <FooterLink href="/orthros/" onClick={() => onService('matins')}>Όρθρος</FooterLink>
            <FooterLink href="/leitourgia/" onClick={() => onService('liturgy')}>Θεία Λειτουργία</FooterLink>
            <FooterLink href="/esperinos/" onClick={() => onService('vespers')}>Εσπερινός</FooterLink>
            <FooterLink href="/apodeipno/" onClick={() => onService('compline')}>Απόδειπνο</FooterLink>
            <FooterLink href="/nisteia/" onClick={onFast}>Νηστεία</FooterLink>
          </ul>
        </nav>
        <nav aria-label="Εφαρμογή">
          <h2 className={`mb-4 ${SECTION_TITLE}`}>Εφαρμογή</h2>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            <FooterLink onClick={onPdf}>Λήψη σε PDF</FooterLink>
            <FooterLink onClick={onFast}>Ημερολόγιο νηστείας</FooterLink>
            <FooterLink onClick={onCalendar}>Προσθήκη στο ημερολόγιο</FooterLink>
            <FooterLink onClick={onChurch}>Ναός</FooterLink>
            <FooterLink onClick={onSettings}>Ρυθμίσεις</FooterLink>
          </ul>
        </nav>
      </div>
      <div className="mx-auto max-w-3xl px-4">
        <Separator />
      </div>
      <div className="mx-auto max-w-3xl">
        <div className="flex flex-col gap-2 px-4 py-6 sm:flex-row sm:items-center sm:justify-between">
          <p className={NOTE}>Κείμενα από τα λειτουργικά βιβλία της Εκκλησίας.</p>
          <p className={`flex flex-none items-center gap-4 ${LABEL} text-xs`}>
            {/* (Ανεξάρτητη στατική σελίδα: πλήρης φόρτωση, όχι μέσα στην εφαρμογή.) */}
            <a href="/aporrito/" className="underline-offset-4 hover:underline">
              Απόρρητο
            </a>
            <span>© {new Date().getFullYear()} Ακόλουθος</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
