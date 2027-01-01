import * as React from "react"
import { cn } from "@/lib/utils"
import { Progress as ProgressPrimitive } from "radix-ui"

/** (indicatorRef: όταν η τιμή αλλάζει σε κάθε κύλιση, το transform γράφεται απευθείας στο DOM, χωρίς νέο render.) */
function Progress({
  className,
  value,
  indicatorRef,
  ...props
}: React.ComponentProps<typeof ProgressPrimitive.Root> & {
  indicatorRef?: React.Ref<HTMLDivElement>
}) {
  return (
    <ProgressPrimitive.Root
      data-slot="progress"
      className={cn(
        "relative h-2 w-full overflow-hidden rounded-full bg-primary/20",
        className
      )}
      value={value}
      {...props}
    >
      <ProgressPrimitive.Indicator
        ref={indicatorRef}
        data-slot="progress-indicator"
        className="h-full w-full flex-1 rounded-[inherit] bg-primary transition-all"
        style={{ transform: `translateX(-${100 - (value || 0)}%)` }}
      />
    </ProgressPrimitive.Root>
  )
}

export { Progress }
