import { GooglePlayLogo } from "@phosphor-icons/react";
import { Button } from "./kit";
import { isIOS } from "../lib/install";

/**
 * Το Google Play: η διεύθυνση (από το appId του capacitor.config.json) και αν η εφαρμογή έχει δημοσιευτεί. (Μόνο Android.)
 */
const PLAY = { url: "https://play.google.com/store/apps/details?id=gr.akolouthos.app", live: false };

/** Κουμπί του Google Play (υποσέλιδο): κατευθείαν στο κατάστημα. Τίποτα όσο η εφαρμογή δεν έχει δημοσιευτεί, και στο iPhone. */
export function StoreBadges() {
  if (isIOS || !PLAY.live) return null;
  return (
    <Button asChild className="mt-4 gap-2">
      <a href={PLAY.url} target="_blank" rel="noopener noreferrer">
        <GooglePlayLogo className="size-4" />
        Google Play
      </a>
    </Button>
  );
}
