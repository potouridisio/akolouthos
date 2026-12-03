import { useSyncExternalStore } from "react";
import { DeviceMobile, DownloadSimple, Export, GooglePlayLogo } from "@phosphor-icons/react";
import { Modal } from "./modal";
import { Button, Card, COARSE, Hint, NOTE } from "./kit";
import { canInstall, isAndroid, isInstalled, isIOS, promptInstall, subscribeInstall } from "../lib/install";

/**
 * Το Google Play: η διεύθυνση (από το appId του capacitor.config.json) και αν η εφαρμογή έχει δημοσιευτεί. Μέχρι τότε το
 * κουμπί λέει «Σύντομα». (Μόνο Android. Στο iPhone: προσθήκη στην οθόνη Αφετηρίας από τον Safari.)
 */
const PLAY = { url: "https://play.google.com/store/apps/details?id=gr.akolouthos.app", live: false };

/**
 * Σήμα του Google Play (υποσέλιδο): οδηγεί στο κατάστημα όταν η εφαρμογή έχει δημοσιευτεί, αλλιώς ανοίγει το παράθυρο
 * «Εφαρμογή για κινητό» (onMore). Στο iPhone «Στην οθόνη Αφετηρίας», που ανοίγει τα βήματα.
 */
export function StoreBadges({ onMore }: { onMore: () => void }) {
  // (Στο iPhone το Google Play δεν αφορά: τα βήματα για την οθόνη Αφετηρίας.)
  if (isIOS)
    return (
      <Button onClick={onMore} className="gap-2">
        <DeviceMobile className="size-4" />
        Στην οθόνη Αφετηρίας
      </Button>
    );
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

/** Κουμπί Google Play (μεγάλο): «Σύντομα στο» όσο δεν έχει δημοσιευτεί, ανενεργό και χωρίς σύνδεσμο. */
function PlayButton() {
  const body = (
    <>
      <GooglePlayLogo className="size-6 flex-none" />
      <span className="flex flex-col items-start leading-tight">
        <span className="text-xs font-normal text-ink-soft">{PLAY.live ? "Διαθέσιμο στο" : "Σύντομα στο"}</span>
        <span className="font-semibold">Google Play</span>
      </span>
    </>
  );
  return PLAY.live ? (
    <Button asChild className="h-14 justify-start gap-3 px-4">
      <a href={PLAY.url} target="_blank" rel="noopener noreferrer">
        {body}
      </a>
    </Button>
  ) : (
    <Button disabled className="h-14 justify-start gap-3 px-4">
      {body}
    </Button>
  );
}

/** Βήματα με αριθμό (iPhone). */
function Steps({ children }: { children: React.ReactNode[] }) {
  return (
    <ol className="m-0 flex list-none flex-col gap-3 p-0 text-sm leading-6">
      {children.map((step, i) => (
        <li key={i} className="flex items-start gap-3">
          <span className="flex size-6 flex-none items-center justify-center rounded-full bg-paper-2 text-xs font-semibold text-ink">
            {i + 1}
          </span>
          <span className="pt-0.5">{step}</span>
        </li>
      ))}
    </ol>
  );
}

/**
 * «Εφαρμογή για κινητό» (/efarmogi/), ανάλογα με τη συσκευή:
 *   iPhone: τα βήματα για την οθόνη Αφετηρίας (δεν υπάρχει κουμπί εγκατάστασης στο iPhone).
 *   Android: Google Play, και «Εγκατάσταση» κατευθείαν από τον Chrome.
 *   Υπολογιστής: QR για άνοιγμα στο κινητό, Google Play, και «Εγκατάσταση» όπου το επιτρέπει ο browser.
 */
export function AppDownload({ open = true, onClose }: { open?: boolean; onClose: () => void }) {
  const installable = useSyncExternalStore(subscribeInstall, canInstall, () => false);
  const installed = isInstalled();
  const install = installable && (
    <Button onClick={() => void promptInstall()} className="h-14 justify-start gap-3 px-4">
      <DownloadSimple className="size-6 flex-none" />
      <span className="flex flex-col items-start leading-tight">
        <span className="text-xs font-normal text-ink-soft">Από τον browser, τώρα</span>
        <span className="font-semibold">Εγκατάσταση</span>
      </span>
    </Button>
  );

  return (
    <Modal open={open} title="Εφαρμογή για κινητό" onClose={onClose} size="narrow">
      <p className="mb-4 text-sm leading-6 text-ink">
        Ο Ακόλουθος στην αρχική οθόνη του κινητού σας: ανοίγει σαν εφαρμογή, κατευθείαν στην ακολουθία της ημέρας, και
        λειτουργεί χωρίς σύνδεση, και μέσα στον ναό.
      </p>

      {installed ? (
        <Hint>Ο Ακόλουθος είναι ήδη εγκατεστημένος σε αυτή τη συσκευή.</Hint>
      ) : isIOS ? (
        // iPhone: μόνο από τον Safari, με την Κοινοποίηση.
        <Card title="Στο iPhone">
          <Steps>
            {[
              <>
                Στον Safari, πατήστε <Export aria-label="Κοινοποίηση" className="inline size-5 -translate-y-0.5 align-middle text-brand" /> Κοινοποίηση
                (κάτω ή δίπλα στη διεύθυνση).
              </>,
              <>Κάντε κύλιση και επιλέξτε «Προσθήκη στην οθόνη Αφετηρίας».</>,
              <>Πατήστε «Προσθήκη». Ο Ακόλουθος εμφανίζεται με το εικονίδιό του.</>,
            ]}
          </Steps>
        </Card>
      ) : (
        <div className="flex flex-col gap-2 sm:flex-row sm:*:flex-1">
          {install}
          <PlayButton />
        </div>
      )}

      {/* Android χωρίς κουμπί εγκατάστασης (π.χ. άλλος browser): η αντίστοιχη επιλογή του μενού. */}
      {!installed && isAndroid && !installable && (
        <p className={`mt-4 ${NOTE} text-sm leading-6`}>Ή από τον Chrome: μενού ⋮ → «Εγκατάσταση εφαρμογής».</p>
      )}

      {/* Στον υπολογιστή: QR για να ανοίξει η ίδια σελίδα στο κινητό (στο κινητό είναι ήδη εδώ). */}
      {!COARSE && !isIOS && !isAndroid && (
        <Card title="Στο κινητό" className="mt-4">
          <div className="flex items-center gap-4">
            <img src="/qr-efarmogi.svg" alt="QR για τη σελίδα akolouthos.gr/efarmogi" width={112} height={112} className="size-28 flex-none rounded-lg border" />
            <p className={`${NOTE} text-sm leading-6`}>Σκανάρετε τον κωδικό με την κάμερα του κινητού: ανοίγει αυτή η σελίδα, με τα βήματα για τη συσκευή σας.</p>
          </div>
        </Card>
      )}
    </Modal>
  );
}
