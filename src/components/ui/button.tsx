import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-row border border-transparent text-[13.5px] font-[650] leading-none transition-[background-color,color,transform] duration-fast active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow-button hover:bg-primary-hover",
        destructive: "bg-destructive text-destructive-foreground shadow-button",
        // Solid surface + hairline: the quiet companion of a primary button
        outline: "border-hairline bg-surface text-foreground hover:bg-active",
        secondary: "border-hairline bg-surface text-foreground hover:bg-active",
        ghost: "bg-transparent text-muted-foreground hover:bg-hover hover:text-foreground",
        link: "text-primary-text underline-offset-4 hover:underline",
      },
      size: {
        default: "h-control px-3.5 pointer-coarse:h-control-touch",
        sm: "h-8 px-3 text-[13px]",
        lg: "h-control-touch px-[18px] text-[15px]",
        icon: "h-control w-control pointer-coarse:h-control-touch pointer-coarse:w-control-touch",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
