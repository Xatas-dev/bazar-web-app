import * as React from "react"
import * as SwitchPrimitives from "@radix-ui/react-switch"

import { cn } from "@/lib/utils"

// Frost switch (Bazar.Switch): a 40×24 capsule, grey input track off, petrol on, white thumb
const trackClass =
  "inline-flex h-6 w-10 shrink-0 items-center rounded-capsule p-[3px] transition-colors duration-fast motion-reduce:transition-none"
const thumbClass =
  "pointer-events-none block h-[18px] w-[18px] rounded-full bg-switch-thumb shadow-tile transition-transform duration-fast motion-reduce:transition-none"

/** On/off for a setting that applies at once (shadcn switch on Radix, restyled to Frost) */
const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitives.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitives.Root>
>(({ className, ...props }, ref) => (
  <SwitchPrimitives.Root
    className={cn(
      trackClass,
      "peer cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-text focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary data-[state=unchecked]:bg-input",
      className
    )}
    {...props}
    ref={ref}
  >
    <SwitchPrimitives.Thumb className={cn(thumbClass, "data-[state=checked]:translate-x-4 data-[state=unchecked]:translate-x-0")} />
  </SwitchPrimitives.Root>
))
Switch.displayName = SwitchPrimitives.Root.displayName

/**
 * The same look without its own focus or role, for a row that is itself the control
 * (a `menuitemcheckbox` or a `switch` button): one focusable thing per row.
 */
function SwitchIndicator({ checked, className }: { checked: boolean; className?: string }) {
  return (
    <span aria-hidden className={cn(trackClass, checked ? "bg-primary" : "bg-input", className)}>
      <span className={cn(thumbClass, checked ? "translate-x-4" : "translate-x-0")} />
    </span>
  )
}

export { Switch, SwitchIndicator }
