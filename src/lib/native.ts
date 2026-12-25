// Εφαρμογή κινητού (Capacitor) ή browser: θέση και αποθήκευση αρχείων με τον σωστό τρόπο για το καθένα.
// Στην εφαρμογή το WebView δεν έχει λήψη αρχείων (<a download>) και η θέση θέλει άδεια της εφαρμογής: plugins του
// Capacitor. Στον browser τα API του browser, όπως πάντα.
import { Capacitor } from '@capacitor/core';

/** Τρέχει μέσα στην εφαρμογή κινητού (Android/iOS). */
export const isNative = Capacitor.isNativePlatform();

/** Θέση σε μορφή GeolocationPosition (coords) και σφάλμα με code (1 = άρνηση, 3 = χρονικό όριο), όπως του browser. */
async function currentPosition(options: PositionOptions): Promise<Pick<GeolocationPosition, 'coords' | 'timestamp'>> {
  if (!isNative) {
    return new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, options));
  }
  const { Geolocation } = await import('@capacitor/geolocation');
  try {
    // (Ζητά την άδεια της εφαρμογής την πρώτη φορά.)
    const p = await Geolocation.getCurrentPosition({
      enableHighAccuracy: options.enableHighAccuracy ?? false,
      timeout: options.timeout,
      maximumAge: options.maximumAge,
    });
    return { coords: p.coords as unknown as GeolocationCoordinates, timestamp: p.timestamp };
  } catch (e) {
    const msg = String((e as Error)?.message ?? e);
    throw { code: /denied|permission/i.test(msg) ? 1 : /time/i.test(msg) ? 3 : 2, message: msg };
  }
}

/** Πόσο παλιά μπορεί να είναι μια θέση (ms). Πιο παλιά: η συσκευή έδωσε την τελευταία γνωστή θέση (π.χ. της χθεσινής διαδρομής). */
const FRESH_MS = 120_000;

/**
 * Η τρέχουσα θέση της συσκευής, πάντα πρόσφατη. Πρώτα γρήγορα από δίκτυο/Wi-Fi (αρκεί για ναούς σε ακτίνα χιλιομέτρων).
 * Αν αυτή αποτύχει ή είναι παλιά, από το GPS με νέα μέτρηση. Παλιά θέση δε χρησιμοποιείται ποτέ: θα έδειχνε τους ναούς
 * του τόπου όπου ήταν η συσκευή την τελευταία φορά.
 */
export async function freshPosition(): Promise<Pick<GeolocationPosition, 'coords'>> {
  const fresh = (p: Pick<GeolocationPosition, 'timestamp'>) => !p.timestamp || Date.now() - p.timestamp <= FRESH_MS;
  try {
    const p = await currentPosition({ enableHighAccuracy: false, timeout: 8_000, maximumAge: 60_000 });
    if (fresh(p)) return p;
  } catch (e) {
    if ((e as GeolocationPositionError).code === 1) throw e;
  }
  return currentPosition({ enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 });
}

/** Η άδεια θέσης χωρίς να ζητηθεί: «granted», «denied» ή «prompt» (θα ρωτηθεί). */
export async function locationPermission(): Promise<'granted' | 'denied' | 'prompt'> {
  if (isNative) {
    const { Geolocation } = await import('@capacitor/geolocation');
    const st = (await Geolocation.checkPermissions()).location;
    return st === 'granted' ? 'granted' : st === 'denied' ? 'denied' : 'prompt';
  }
  if (!navigator.permissions) return 'prompt';
  try {
    return (await navigator.permissions.query({ name: 'geolocation' })).state;
  } catch {
    return 'prompt';
  }
}

/** Θέση διαθέσιμη (ασφαλής σύνδεση στον browser, ή εφαρμογή). */
export const canLocate = () => isNative || (window.isSecureContext && 'geolocation' in navigator);

/**
 * Αποθήκευση ενός αρχείου (PDF): στον browser λήψη, στην εφαρμογή αποθήκευση στη συσκευή και το μενού κοινοποίησης
 * (αποθήκευση στα Αρχεία, αποστολή, εκτύπωση).
 */
/** Αποθήκευση αρχείου. Επιστρέφει πού πήγε: λήψη του browser, «Λήψεις» της συσκευής ή μενού κοινοποίησης. */
export async function saveFile(blob: Blob, name: string): Promise<'browser' | 'downloads' | 'shared'> {
  if (!isNative) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
    return 'browser';
  }
  const [{ Filesystem, Directory }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
  const data = await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] ?? '');
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
  // Android 11 και νεότερα: κατευθείαν στις «Λήψεις» (χωρίς άδεια αποθήκευσης). Παλιότερα θα χρειαζόταν άδεια: μενού
  // κοινοποίησης, από όπου διαλέγει κανείς πού θα πάει.
  if (androidVersion() >= 11) {
    try {
      await Filesystem.writeFile({ path: `Download/${name}`, data, directory: Directory.ExternalStorage, recursive: true });
      return 'downloads';
    } catch {
      /* π.χ. αρχείο με το ίδιο όνομα από παλιότερη εγκατάσταση: μενού κοινοποίησης */
    }
  }
  const { uri } = await Filesystem.writeFile({ path: name, data, directory: Directory.Cache });
  await Share.share({ title: name, files: [uri] });
  return 'shared';
}

/**
 * Κοινοποίηση συνδέσμου: το μενού της συσκευής (εφαρμογή, ή browser σε οθόνη αφής). «unavailable»: δεν υπάρχει (υπολογιστής),
 * ο σύνδεσμος αντιγράφεται από όποιον την κάλεσε.
 */
export async function shareLink(title: string, url: string, touch: boolean): Promise<'done' | 'unavailable'> {
  if (isNative) {
    const { Share } = await import('@capacitor/share');
    // (Απορρίπτεται και όταν το μενού κλείσει χωρίς επιλογή.)
    await Share.share({ title, text: title, url }).catch(() => undefined);
    return 'done';
  }
  if (!touch || typeof navigator.share !== 'function') return 'unavailable';
  try {
    await navigator.share({ title, text: title, url });
    return 'done';
  } catch (e) {
    // AbortError: το μενού έκλεισε χωρίς επιλογή.
    return (e as Error)?.name === 'AbortError' ? 'done' : 'unavailable';
  }
}

/** Η έκδοση του Android (0 αν δεν είναι Android). */
function androidVersion(): number {
  return Number(/Android (\d+)/.exec(navigator.userAgent)?.[1] ?? 0);
}

/** Εικονίδια της γραμμής κατάστασης (ώρα, μπαταρία) ανοιχτά στο σκοτεινό θέμα, σκούρα στο φωτεινό. Μόνο στην εφαρμογή. */
export async function setStatusBarDark(dark: boolean): Promise<void> {
  if (!isNative) return;
  const { StatusBar, Style } = await import('@capacitor/status-bar');
  // (Style.Dark = ανοιχτό κείμενο, για σκούρο φόντο.)
  await StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light }).catch(() => undefined);
}
