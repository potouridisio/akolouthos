import { GooglePlayLogo } from "@phosphor-icons/react";
import { Modal } from "./modal";
import { Button, Card, COARSE, Hint, NOTE } from "./kit";

/**
 * Το Google Play: η διεύθυνση (από το appId του capacitor.config.json) και αν η εφαρμογή έχει δημοσιευτεί. Μέχρι τότε το
 * κουμπί λέει «Σύντομα». (Αρχικά μόνο Android. Στο iPhone: προσθήκη στην οθόνη Αφετηρίας από τον Safari.)
 */
const PLAY = { url: "https://play.google.com/store/apps/details?id=gr.akolouthos.app", live: false };

/**
 * Σήμα του Google Play (υποσέλιδο): οδηγεί στο κατάστημα όταν η εφαρμογή έχει δημοσιευτεί, αλλιώς ανοίγει το παράθυρο
 * «Εφαρμογή για κινητό» (onMore).
 */
export function StoreBadges({ onMore }: { onMore: () => void }) {
  const icon = <GooglePlayLogo className="size-4" />;
  return PLAY.live ? (
    <Button asChild className="gap-2">
      <a href={PLAY.url} target="_blank" rel="noopener noreferrer">
        {icon}
        Google Play
      </a>
    </Button>
  ) : (
    <Button onClick={onMore} className="gap-2">
      {icon}
      Google Play
    </Button>
  );
}

/**
 * «Εφαρμογή για κινητό» (/efarmogi/): το Google Play, το QR για άνοιγμα από τον υπολογιστή, και για το iPhone (και όσους
 * δε θέλουν κατάστημα) η προσθήκη στην αρχική οθόνη, που λειτουργεί ήδη.
 */
export function AppDownload({ open = true, onClose }: { open?: boolean; onClose: () => void }) {
  const body = (
    <>
      <GooglePlayLogo className="size-6 flex-none" />
      <span className="flex flex-col items-start leading-tight">
        <span className="text-xs font-normal text-ink-soft">{PLAY.live ? "Διαθέσιμο στο" : "Σύντομα στο"}</span>
        <span className="font-semibold">Google Play</span>
      </span>
    </>
  );
  return (
    <Modal open={open} title="Εφαρμογή για κινητό" onClose={onClose} size="narrow">
      <p className="mb-4 text-sm leading-6 text-ink">
        Ο Ακόλουθος και ως εφαρμογή για Android: ανοίγει κατευθείαν στην ακολουθία της ημέρας και λειτουργεί χωρίς σύνδεση,
        και μέσα στον ναό.
      </p>
      {/* (Όσο δεν έχει δημοσιευτεί: ανενεργό, χωρίς σύνδεσμο που δεν οδηγεί πουθενά.) */}
      {PLAY.live ? (
        <Button asChild className="h-14 w-full justify-start gap-3 px-4 sm:w-auto">
          <a href={PLAY.url} target="_blank" rel="noopener noreferrer">
            {body}
          </a>
        </Button>
      ) : (
        <Button disabled className="h-14 w-full justify-start gap-3 px-4 sm:w-auto">
          {body}
        </Button>
      )}

      {/* Στον υπολογιστή: QR για να ανοίξει η ίδια σελίδα στο κινητό (στο κινητό είναι ήδη εδώ). */}
      {!COARSE && (
        <Card title="Από τον υπολογιστή" className="mt-4">
          <div className="flex items-center gap-4">
            <img src="/qr-efarmogi.svg" alt="QR για τη σελίδα akolouthos.gr/efarmogi" width={112} height={112} className="size-28 flex-none rounded-lg border" />
            <p className={`${NOTE} text-sm leading-6`}>Σκανάρετε τον κωδικό με την κάμερα του κινητού για να ανοίξει αυτή η σελίδα εκεί.</p>
          </div>
        </Card>
      )}

      {/* iPhone (και χωρίς κατάστημα): ο ιστότοπος εγκαθίσταται ως εφαρμογή (PWA) από τον browser. */}
      <Card title="iPhone και αρχική οθόνη" className="mt-4">
        <ul className="m-0 flex list-none flex-col gap-2 p-0 text-sm leading-6">
          <li>
            <span className="font-semibold">iPhone (Safari):</span> κουμπί Κοινοποίηση (τετράγωνο με βέλος, ή ⋯ → Κοινοποίηση) → πιο κάτω στη λίστα, «Προσθήκη στην οθόνη Αφετηρίας».
          </li>
          <li>
            <span className="font-semibold">Android (Chrome):</span> μενού ⋮ → «Προσθήκη στην αρχική οθόνη» ή «Εγκατάσταση εφαρμογής».
          </li>
        </ul>
        <Hint>Ανοίγει σαν εφαρμογή, με εικονίδιο, και λειτουργεί χωρίς σύνδεση.</Hint>
      </Card>
    </Modal>
  );
}
