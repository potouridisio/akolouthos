import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Συνδυασμός κλάσεων Tailwind χωρίς συγκρούσεις (shadcn/ui). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
