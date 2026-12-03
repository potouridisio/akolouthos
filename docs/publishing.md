# Δημοσίευση της εφαρμογής κινητού

Βήμα προς βήμα, για το Google Play (Android). Αρχικά μόνο Android: στο iPhone ο ιστότοπος προστίθεται στην οθόνη Αφετηρίας. Το iOS (App Store) είναι έτοιμο για αργότερα, στο τέλος.

Τα κείμενα για τα καταστήματα είναι στο [store-listing.md](store-listing.md).

## Έτοιμα στο repo

| Τι                                                      | Πού                              |
| ------------------------------------------------------- | -------------------------------- |
| Εφαρμογή Android, με εικονίδια, splash και άδειες θέσης | `android/`                       |
| Εφαρμογή iOS (για Xcode σε Mac)                         | `ios/`                           |
| Στιγμιότυπα για το Google Play (1080×2400)              | `docs/store/android/01–05`       |
| Feature graphic (1024×500)                              | `docs/store/feature-graphic.png` |
| Εικονίδιο 512×512 για το Google Play                    | `public/icon-512.png`            |
| Πολιτική απορρήτου                                      | https://akolouthos.gr/aporrito/  |
| Κείμενα και απαντήσεις στις φόρμες                      | `docs/store-listing.md`          |

## 1. Κλειδί υπογραφής (μία φορά)

Το κλειδί αποδεικνύει ότι οι ενημερώσεις έρχονται από εσάς. Αν χαθεί, θα χρειαστεί διαδικασία ανάκτησης μέσω της Google. Κρατήστε το έξω από το repo, και αντίγραφο ασφαλείας του και των κωδικών σε ασφαλές μέρος (π.χ. διαχειριστή κωδικών).

Σε PowerShell:

```powershell
mkdir $HOME\keys -Force
& "C:\Program Files\Android\Android Studio\jbr\bin\keytool.exe" -genkeypair -v `
  -keystore $HOME\keys\akolouthos-release.jks -alias akolouthos `
  -keyalg RSA -keysize 2048 -validity 10000
```

Θα σας ζητηθεί κωδικός και στοιχεία: όνομα, οργανισμός, πόλη, χώρα (GR).

Μετά δημιουργήστε το αρχείο `android/keystore.properties`. Δεν ανεβαίνει στο git, αποκλείεται αυτόματα:

```properties
storeFile=C:/Users/<χρήστης>/keys/akolouthos-release.jks
storePassword=<ο κωδικός του keystore>
keyAlias=akolouthos
keyPassword=<ο κωδικός του κλειδιού>
```

## 2. Πακέτο για το Google Play

```powershell
./scripts/android-release.ps1
```

Βγάζει το `android/app/build/outputs/bundle/release/app-release.aab`, υπογεγραμμένο. Χωρίς το `keystore.properties` βγαίνει χωρίς υπογραφή, με προειδοποίηση.

## 3. Δοκιμή στο κινητό σας (προαιρετικό, συνιστάται)

1. Στο κινητό: Ρυθμίσεις → Σχετικά με το τηλέφωνο → πατήστε 7 φορές τον «Αριθμό έκδοσης». Μετά, Επιλογές για προγραμματιστές → «Εντοπισμός σφαλμάτων USB».
2. Συνδέστε το με USB, ανοίξτε το project (`npx cap open android`) και πατήστε Run ▶ στο Android Studio.

## 4. Google Play Console

1. **Λογαριασμός:** https://play.google.com/console. Χρέωση 25$ εφάπαξ, με επαλήθευση ταυτότητας.
2. **Δημιουργία εφαρμογής:** όνομα «Ακόλουθος», γλώσσα Ελληνικά, Εφαρμογή, Δωρεάν.
3. **Ρύθμιση εφαρμογής (Dashboard):** συμπληρώστε από το `store-listing.md`:
   - πολιτική απορρήτου (https://akolouthos.gr/aporrito/);
   - πρόσβαση εφαρμογής (όλες οι λειτουργίες χωρίς σύνδεση χρήστη);
   - διαφημίσεις (όχι);
   - ηλικιακή διαβάθμιση;
   - κοινό-στόχος (όλες οι ηλικίες, όχι ειδικά για παιδιά);
   - Ασφάλεια δεδομένων;
   - κατηγορία και email (info@akolouthos.gr).
4. **Κύρια καταχώριση:**
   - σύντομη και πλήρης περιγραφή;
   - εικονίδιο (`public/icon-512.png`);
   - feature graphic (`docs/store/feature-graphic.png`);
   - στιγμιότυπα (`docs/store/android/*.png`).
5. **Δοκιμή:** Κλειστή δοκιμή → Δημιουργία νέας έκδοσης → ανέβασμα του `.aab`. Αποδεχθείτε την «Υπογραφή εφαρμογών Play» (Play App Signing): η Google κρατά το τελικό κλειδί, και το δικό σας γίνεται το κλειδί ανεβάσματος.
6. **Δοκιμαστές:** για νέους προσωπικούς λογαριασμούς χρειάζονται τουλάχιστον 12 δοκιμαστές για 14 ημέρες συνεχόμενα. Προσθέστε τα email τους (λίστα δοκιμαστών) και στείλτε τους τον σύνδεσμο συμμετοχής.
7. **Δημοσίευση:** μετά τις 14 ημέρες, αίτηση για Παραγωγή (Production). Ο έλεγχος διαρκεί συνήθως λίγες ημέρες.

## 5. Μετά τη δημοσίευση

- Στο `src/components/app-download.tsx`, `PLAY.live = true`. Τα κουμπιά του ιστότοπου οδηγούν πλέον στο Google Play.
- Για κάθε νέα έκδοση:
  1. στο `android/app/build.gradle`, `versionCode` +1 (υποχρεωτικό) και `versionName` (π.χ. "1.1");
  2. τρέξτε `./scripts/android-release.ps1`;
  3. ανεβάστε το νέο `.aab`.

## iOS (App Store)

Χρειάζεται Mac με Xcode, ή υπηρεσία build στο cloud (π.χ. Codemagic, που χτίζει από αυτό το repo), και λογαριασμός Apple Developer (99$ τον χρόνο). Στο Mac:

1. `npm ci && npm run build:app`
2. `npx cap open ios`
3. Στο Xcode: Signing & Capabilities → ομάδα (Team), μετά Product → Archive → Distribute App.
4. Στο App Store Connect: τα κείμενα του `store-listing.md`, στιγμιότυπα iPhone, App Privacy, και υποβολή για έλεγχο.

Μετά τη δημοσίευση: στο `src/components/app-download.tsx` προστίθεται ξανά κουμπί «App Store» (με `AppleLogo`), δίπλα στο Google Play.
