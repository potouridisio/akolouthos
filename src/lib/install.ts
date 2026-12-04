// Η συσκευή: στο iPhone/iPad το Google Play δεν αφορά. (Την εγκατάσταση από τον browser την κάνει ο ίδιος ο browser.)
const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent;

/** iPhone/iPad (και iPad που δηλώνεται ως Mac, με οθόνη αφής). */
export const isIOS = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1);
