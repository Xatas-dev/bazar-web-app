import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { floatButtonClass } from "./floating";

interface PhoneScreenProps {
  onBack: () => void;
  backLabel?: string;
  /** Floating controls on the right of the top bar (an add button, «Сохранить») */
  actions?: ReactNode;
  children: ReactNode;
}

/**
 * A full-screen phone page over the space (Участники, Настройки, Роли): solid surface, a floating
 * back button with optional actions on the right, and one scroll that fades out under them.
 */
export function PhoneScreen({ onBack, backLabel = "Назад", actions, children }: PhoneScreenProps) {
  return (
    <div className="absolute inset-0 z-[6] bg-surface [--phone-top:calc(env(safe-area-inset-top)+64px)]">
      <div className="phone-top-fade h-full overflow-y-auto overflow-x-hidden overscroll-contain pb-[calc(env(safe-area-inset-bottom)+24px)] pt-[var(--phone-top)]">
        {children}
      </div>
      <div className="absolute inset-x-2.5 top-[calc(env(safe-area-inset-top)+8px)] z-[5] flex items-center gap-2">
        <button type="button" onClick={onBack} aria-label={backLabel} className={floatButtonClass}>
          <ArrowLeft className="h-5 w-5" />
        </button>
        <span className="flex-1" />
        {actions}
      </div>
    </div>
  );
}

/** «Участники · 12»-style large title row of a phone page */
export function PhoneScreenTitle({ children, meta }: { children: ReactNode; meta?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 px-[18px] pb-2.5">
      <h2 className="min-w-0 truncate text-large-title">{children}</h2>
      {meta !== undefined && meta !== null ? (
        <span className="shrink-0 font-mono text-[12px] font-medium leading-none text-muted-foreground">{meta}</span>
      ) : null}
    </div>
  );
}
