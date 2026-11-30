import * as React from "react"
import { cn } from "@/lib/utils"

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          "min-h-[80px] py-2 flex w-full rounded-row border border-input bg-surface px-3 text-base text-foreground md:text-sm placeholder:text-faint-foreground transition-[border-color,box-shadow] duration-fast focus-visible:border-primary-text focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary-soft aria-[invalid=true]:border-destructive disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Textarea.displayName = "Textarea"

export { Textarea }
