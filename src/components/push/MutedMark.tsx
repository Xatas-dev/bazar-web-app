import { BellOff } from "lucide-react";

/** After a space name: this space's notifications are off (Bazar.SpaceRow `muted`) */
export function MutedMark() {
  return (
    <span role="img" aria-label="Уведомления выключены" title="Уведомления выключены" className="inline-flex shrink-0 text-faint-foreground">
      <BellOff className="h-[13px] w-[13px]" />
    </span>
  );
}
