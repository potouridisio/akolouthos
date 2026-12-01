// Κοινή βάση για τα animated εικονίδια: όσα δεν υπάρχουν στο lucide-animated παίρνουν ένα μικρό animation
// με το ίδιο API (startAnimation/stopAnimation), ώστε όλα να κινούνται όταν ο δείκτης περνά από το στοιχείο
// που τα περιέχει (κουμπί, πλακίδιο, κελί), όχι μόνο από το ίδιο το εικονίδιο.
import { motion, useAnimation, type Transition, type Variants } from 'motion/react';
import { forwardRef, useImperativeHandle, useMemo, useRef, type ComponentType, type ForwardRefExoticComponent, type RefAttributes } from 'react';
import { cn } from '@/lib/utils';

export interface AnimatedIconHandle {
  startAnimation: () => void;
  stopAnimation: () => void;
}

export type AnimatedIcon = ForwardRefExoticComponent<{ className?: string; size?: number } & RefAttributes<AnimatedIconHandle>>;

/** Τυλίγει ένα στατικό εικονίδιο (lucide ή δικό μας SVG) σε animation με το ίδιο API με το lucide-animated. */
export function animateIcon(
  Icon: ComponentType<{ className?: string; strokeWidth?: number }>,
  animate: Variants['animate'],
  transition: Transition = { duration: 0.6, ease: 'easeInOut' },
): AnimatedIcon {
  const C = forwardRef<AnimatedIconHandle, { className?: string; size?: number }>(({ className, size = 20 }, ref) => {
    const controls = useAnimation();
    useImperativeHandle(ref, () => ({ startAnimation: () => controls.start('animate'), stopAnimation: () => controls.start('normal') }));
    return (
      <motion.span
        className={cn('inline-flex flex-none', className)}
        style={{ width: size, height: size }}
        initial="normal"
        animate={controls}
        variants={{ normal: { x: 0, y: 0, rotate: 0, scale: 1 }, animate }}
        transition={transition}
      >
        <Icon className="size-full" strokeWidth={1.75} />
      </motion.span>
    );
  });
  C.displayName = `Animated(${Icon.displayName ?? Icon.name ?? 'Icon'})`;
  return C;
}

/** Hover/εστίαση στο στοιχείο-γονέα → animation του εικονιδίου (ένα ή περισσότερα). */
export function useIconHover(count = 1) {
  const refs = useRef<(AnimatedIconHandle | null)[]>([]);
  return useMemo(() => {
    const all = (fn: 'startAnimation' | 'stopAnimation') => () => refs.current.forEach((r) => r?.[fn]());
    return {
      ref: (i = 0) => (el: AnimatedIconHandle | null) => {
        refs.current[i] = el;
      },
      handlers: { onMouseEnter: all('startAnimation'), onMouseLeave: all('stopAnimation'), onFocus: all('startAnimation'), onBlur: all('stopAnimation') },
      count,
    };
  }, [count]);
}
