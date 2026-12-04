import { GooglePlayLogo } from "@phosphor-icons/react";
import { Button, TapTip } from "./kit";
import { buttonVariants } from "./ui/button";
import { cn } from "@/lib/utils";
import { isIOS } from "../lib/install";

/**
 * Το Google Play: η διεύθυνση (από το appId του capacitor.config.json) και αν η εφαρμογή έχει δημοσιευτεί. (Μόνο Android.)
 */
const PLAY = { url: "https://play.google.com/store/apps/details?id=gr.akolouthos.app", live: false };

/**
 * Κουμπί του Google Play (υποσέλιδο): κατευθείαν στο κατάστημα. Όσο η εφαρμογή δεν έχει δημοσιευτεί, χωρίς σύνδεσμο,
 * ανενεργό, με tooltip. Στο iPhone (όπου το Google Play δεν αφορά) τίποτα.
 */
export function StoreBadges() {
  if (isIOS) return null;
  const icon = <GooglePlayLogo className="size-4" />;
  return PLAY.live ? (
    <Button asChild className="gap-2">
      <a href={PLAY.url} target="_blank" rel="noopener noreferrer">
        {icon}
        Google Play
      </a>
    </Button>
  ) : (
    // Όσο δεν έχει δημοσιευτεί: ανενεργό, με tooltip (hover, ή πάτημα στην αφή). (Το tooltip στο περίβλημα: ένα
    // πραγματικά disabled κουμπί δεν δέχεται hover.)
    <TapTip text="Η εφαρμογή για Android θα είναι σύντομα διαθέσιμη στο Google Play." className="w-fit">
      <span aria-disabled="true" className={cn(buttonVariants({ variant: "outline" }), "pointer-events-none gap-2 bg-card opacity-50")}>
        {icon}
        Google Play
      </span>
    </TapTip>
  );
}
