import * as React from "react"
import { cn } from "@/lib/utils"

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "h-10 py-2 file:border-0 file:bg-transparent file:text-sm file:font-medium pointer-coarse:h-control-touch flex w-full rounded-row border border-input bg-surface px-3 text-base text-foreground md:text-sm placeholder:text-faint-foreground transition-[border-color,box-shadow] duration-fast focus-visible:border-primary-text focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary-soft aria-[invalid=true]:border-destructive disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"

export { Input }
