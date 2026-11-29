import { KATAVASIAI, type Katavasia } from '../data/katavasiai';
import { inRangeMMDD } from './dates';
import { paschaOffset, P } from './pascha';

/** Καταβασίες της λειτουργικής ημέρας. */
export function katavasiaFor(d: Date): Katavasia {
  const o = paschaOffset(d);
  const k = KATAVASIAI;
  if (o >= 0 && o <= P.apodosiPascha) return k.pascha!;
  if (o >= P.analipsi && o < P.pentikosti) return k.analipsi!;
  if (o >= P.pentikosti && o < P.agionPanton) return k.pentikosti!;
  if (o >= P.telonou && o < P.katharaDeftera) return k.triodion!;
  if (o >= P.vaion && o < 0) return k.triodion!;
  if (inRangeMMDD(d, '11-21', '12-31')) return k.christougenna!;
  if (inRangeMMDD(d, '01-01', '01-14')) return k.theofaneia!;
  if (inRangeMMDD(d, '08-01', '08-05')) return k.stavros!;
  if (inRangeMMDD(d, '08-06', '08-13')) return k.metamorfosi!;
  if (inRangeMMDD(d, '08-14', '08-23')) return k.koimisi!;
  if (inRangeMMDD(d, '09-13', '09-21')) return k.stavros!;
  return k.anoixo!;
}
