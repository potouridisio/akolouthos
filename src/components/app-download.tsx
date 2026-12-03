import { AppleLogo, GooglePlayLogo } from "@phosphor-icons/react";
import { Modal } from "./modal";
import { Button, Card, COARSE, Hint, NOTE } from "./kit";

/**
 * Τα καταστήματα: η διεύθυνση και αν η εφαρμογή έχει δημοσιευτεί εκεί. Μέχρι τότε το κουμπί λέει «Σύντομα».
 * (Google Play: η διεύθυνση βγαίνει από το appId του capacitor.config.json. App Store: όταν δημιουργηθεί η εφαρμογή.)
 */
const STORES = {
  android: { url: "https://play.google.com/store/apps/details?id=gr.akolouthos.app", live: false },
  ios: { url: "", live: false },
};

function StoreButton({ store, label, icon }: { store: { url: string; live: boolean }; label: string; icon: React.ReactNode }) {
  const body = (
    <>
      {icon}
      <span className="flex flex-col items-start leading-tight">
        <span className="text-xs font-normal text-ink-soft">{store.live ? "Διαθέσιμο στο" : "Σύντομα στο"}</span>
        <span className="font-semibold">{label}</span>
      </span>
    </>
  );
  // (Όσο δεν έχει δημοσιευτεί: ανενεργό, χωρίς σύνδεσμο που δεν οδηγεί πουθενά.)
  return store.live ? (
    <Button asChild className="h-14 flex-1 justify-start gap-3 px-4">
      <a href={store.url} target="_blank" rel="noopener noreferrer">
        {body}
      </a>
    </Button>
  ) : (
    <Button disabled className="h-14 flex-1 justify-start gap-3 px-4">
      {body}
    </Button>
  );
}

/**
 * Μικρά σήματα καταστημάτων (υποσέλιδο): οδηγούν στο κατάστημα όταν η εφαρμογή έχει δημοσιευτεί, αλλιώς ανοίγουν το
 * παράθυρο «Εφαρμογή για κινητό» (onMore).
 */
export function StoreBadges({ onMore }: { onMore: () => void }) {
  const badge = (store: { url: string; live: boolean }, label: string, icon: React.ReactNode) =>
    store.live ? (
      <Button asChild className="gap-2">
        <a href={store.url} target="_blank" rel="noopener noreferrer">
          {icon}
          {label}
        </a>
      </Button>
    ) : (
      <Button onClick={onMore} className="gap-2">
        {icon}
        {label}
      </Button>
    );
  return (
    <div className="flex flex-wrap gap-2">
      {badge(STORES.android, "Google Play", <GooglePlayLogo className="size-4" />)}
      {badge(STORES.ios, "App Store", <AppleLogo className="size-4" />)}
    </div>
  );
}

/**
 * «Εφαρμογή για κινητό» (/efarmogi/): τα καταστήματα, το QR για άνοιγμα από τον υπολογιστή, και η προσθήκη στην αρχική
 * οθόνη (λειτουργεί ήδη, χωρίς κατάστημα).
 */
export function AppDownload({ open = true, onClose }: { open?: boolean; onClose: () => void }) {
  return (
    <Modal open={open} title="Εφαρμογή για κινητό" onClose={onClose} size="narrow">
      <p className={`mb-4 text-sm leading-6 text-ink`}>
        Ο Ακόλουθος και ως εφαρμογή για Android και iPhone: ανοίγει κατευθείαν στην ακολουθία της ημέρας και λειτουργεί
        χωρίς σύνδεση, και μέσα στον ναό.
      </p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <StoreButton store={STORES.android} label="Google Play" icon={<GooglePlayLogo className="size-6 flex-none" />} />
        <StoreButton store={STORES.ios} label="App Store" icon={<AppleLogo className="size-6 flex-none" />} />
      </div>

      {/* Στον υπολογιστή: QR για να ανοίξει η ίδια σελίδα στο κινητό (στο κινητό είναι ήδη εδώ). */}
      {!COARSE && (
        <Card title="Από τον υπολογιστή" className="mt-4">
          <div className="flex items-center gap-4">
            <img src="/qr-efarmogi.svg" alt="QR για τη σελίδα akolouthos.gr/efarmogi" width={112} height={112} className="size-28 flex-none rounded-lg border" />
            <p className={`${NOTE} text-sm leading-6`}>Σκανάρετε τον κωδικό με την κάμερα του κινητού για να ανοίξει αυτή η σελίδα εκεί.</p>
          </div>
        </Card>
      )}

      {/* Χωρίς κατάστημα: ο ιστότοπος εγκαθίσταται ως εφαρμογή (PWA) από τον browser. */}
      <Card title="Ή στην αρχική οθόνη, από τώρα" className="mt-4">
        <ul className="m-0 flex list-none flex-col gap-2 p-0 text-sm leading-6">
          <li>
            <span className="font-semibold">iPhone (Safari):</span> Κοινοποίηση → «Προσθήκη στην οθόνη Αφετηρίας».
          </li>
          <li>
            <span className="font-semibold">Android (Chrome):</span> μενού ⋮ → «Εγκατάσταση εφαρμογής».
          </li>
        </ul>
        <Hint>Ανοίγει σαν εφαρμογή, με εικονίδιο, και λειτουργεί χωρίς σύνδεση.</Hint>
      </Card>
    </Modal>
  );
}
