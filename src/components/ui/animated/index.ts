// Όλα τα animated εικονίδια της εφαρμογής: από το lucide-animated όσα υπάρχουν, τα υπόλοιπα με animateIcon.
import { Church, Music, UtensilsCrossed } from 'lucide-react';
import { animateIcon, type AnimatedIcon } from './make';
import { SettingsIcon } from './settings';
import { XIcon } from './x';
import { ChevronRightIcon } from './chevron-right';
import { ChevronLeftIcon } from './chevron-left';
import { MapPinIcon } from './map-pin';
import { CalendarDaysIcon } from './calendar-days';
import { BookTextIcon } from './book-text';

export { animateIcon, useIconHover, type AnimatedIcon, type AnimatedIconHandle } from './make';

export const AnimSettings = SettingsIcon as AnimatedIcon;
export const AnimClose = XIcon as AnimatedIcon;
export const AnimChevronRight = ChevronRightIcon as AnimatedIcon;
export const AnimChevronLeft = ChevronLeftIcon as AnimatedIcon;
export const AnimPin = MapPinIcon as AnimatedIcon;
export const AnimCalendar = CalendarDaysIcon as AnimatedIcon;
export const AnimBook = BookTextIcon as AnimatedIcon;
export const AnimChurch = animateIcon(Church, { y: [0, -2, 0] });
export const AnimMusic = animateIcon(Music, { rotate: [0, -12, 10, 0] });
export const AnimUtensils = animateIcon(UtensilsCrossed, { rotate: [0, -14, 12, 0] });
