// Web Push (ειδοποιήσεις στον browser): ο server (push/, Cloudflare Worker) και το δημόσιο κλειδί VAPID του. Τα γράφει το
// «npm run vapid» στο push/ μαζί με το ιδιωτικό κλειδί στον server. Κενά: οι ειδοποιήσεις του browser δεν εμφανίζονται.
// (Δημόσια στοιχεία: το ιδιωτικό κλειδί δεν μπαίνει ποτέ εδώ.)
export const PUSH_URL = 'https://akolouthos-push.akolouthos.workers.dev';
export const VAPID_PUBLIC_KEY = 'BCO-5hRMRzPgC9Ximi13QmNl0EGu0h1KY8NwKI0L1q9XbeY4YDMdFXMTxOBKzsfO-5d4C3RPHQ-cD84U0R2pfkk';
