// Web Push (ειδοποιήσεις στον browser): ο server (push/, Cloudflare Worker) και το δημόσιο κλειδί VAPID του. Τα γράφει το
// «npm run vapid» στο push/ μαζί με το ιδιωτικό κλειδί στον server. Κενά: οι ειδοποιήσεις του browser δεν εμφανίζονται.
// (Δημόσια στοιχεία: το ιδιωτικό κλειδί δεν μπαίνει ποτέ εδώ.)
export const PUSH_URL = '';
export const VAPID_PUBLIC_KEY = '';
