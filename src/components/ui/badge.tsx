import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex h-[22px] items-center gap-1 rounded-capsule border px-[9px] text-[11.5px] font-[650] leading-none transition-colors",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary-soft text-primary-text",
        secondary:
          "border-transparent bg-well text-muted-foreground",
        destructive:
          "border-transparent bg-destructive-soft text-destructive",
        outline: "text-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants }

