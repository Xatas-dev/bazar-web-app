import { cn } from "@/lib/utils";

/** The Bazar mark: a rounded bracket pair. Takes the text colour. */
export function BazarLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="20 20 80 80" fill="currentColor" aria-hidden="true" className={cn("h-5 w-5", className)}>
      <path d="M 52 20 L 36 20 A 16 16 0 0 0 20 36 L 20 84 A 16 16 0 0 0 36 100 L 52 100 L 52 80 L 40 80 L 40 40 L 52 40 Z" />
      <path d="M 68 20 L 84 20 A 16 16 0 0 1 100 36 L 100 84 A 16 16 0 0 1 84 100 L 68 100 L 68 80 L 80 80 L 80 40 L 68 40 Z" />
    </svg>
  );
}
