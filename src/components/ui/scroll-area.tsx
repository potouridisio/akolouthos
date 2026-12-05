import * as React from "react"
import { cn } from "@/lib/utils"
import { ScrollArea as ScrollAreaPrimitive } from "radix-ui"

/**
 * shadcn/ui ScrollArea με δύο προσθήκες για την εφαρμογή:
 * `viewportRef`/`viewportClassName` (ο κυλιόμενος κόμβος, π.χ. για scrollTo ή max-h)
 * και `orientation` (κάθετη ή οριζόντια κύλιση, `hideScrollbar` για λωρίδες chips).
 */
function ScrollArea({
  className,
  children,
  viewportRef,
  viewportClassName,
  orientation = "vertical",
  hideScrollbar = false,
  ...props
}: React.ComponentProps<typeof ScrollAreaPrimitive.Root> & {
  viewportRef?: React.Ref<HTMLDivElement>
  viewportClassName?: string
  orientation?: "vertical" | "horizontal"
  hideScrollbar?: boolean
}) {
  return (
    <ScrollAreaPrimitive.Root
      data-slot="scroll-area"
      // Η λωρίδα φαίνεται σταθερά όσο υπάρχει κύλιση, σε κάθε συσκευή (με το hover, την προεπιλογή, εμφανιζόταν και
      // χανόταν κατά την κύλιση στο κινητό). Χωρίς κύλιση δεν φαίνεται.
      type="auto"
      className={cn("relative overflow-hidden", className)}
      {...props}
    >
      <ScrollAreaPrimitive.Viewport
        ref={viewportRef}
        data-slot="scroll-area-viewport"
        className={cn(
          "size-full rounded-[inherit] transition-[color,box-shadow] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30",
          // Κάθετα: το περιεχόμενο παίρνει το πλάτος του viewport (όχι display:table), ώστε να δουλεύουν τα truncate.
          orientation === "vertical" && "[&>div]:block!",
          viewportClassName
        )}
      >
        {children}
      </ScrollAreaPrimitive.Viewport>
      {/* (Κρυφή, όχι απούσα: χωρίς μπάρα το Radix κλειδώνει την κύλιση, overflow hidden, και η αφή δεν κυλά.) */}
      <ScrollBar orientation={orientation} className={hideScrollbar ? "hidden" : undefined} />
      <ScrollAreaPrimitive.Corner />
    </ScrollAreaPrimitive.Root>
  )
}

function ScrollBar({
  className,
  orientation = "vertical",
  ...props
}: React.ComponentProps<typeof ScrollAreaPrimitive.ScrollAreaScrollbar>) {
  return (
    <ScrollAreaPrimitive.ScrollAreaScrollbar
      data-slot="scroll-area-scrollbar"
      orientation={orientation}
      className={cn(
        "z-30 flex touch-none p-px transition-colors select-none",
        orientation === "vertical" &&
          "h-full w-2.5 border-l border-l-transparent",
        orientation === "horizontal" &&
          "h-2.5 flex-col border-t border-t-transparent",
        className
      )}
      {...props}
    >
      <ScrollAreaPrimitive.ScrollAreaThumb
        data-slot="scroll-area-thumb"
        className="relative flex-1 rounded-full bg-ink-soft/40"
      />
    </ScrollAreaPrimitive.ScrollAreaScrollbar>
  )
}

export { ScrollArea, ScrollBar }
