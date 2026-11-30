import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials, personTintClass, spiceFor } from "@/lib/spice";
import { cn } from "@/lib/utils";

interface PersonAvatarProps {
  name: string;
  avatarUrl?: string | null;
  /** Stable id for the spice tint (the user id); defaults to the name */
  seed?: string | number;
  /** Size and initials size, e.g. "h-8 w-8 text-[11px]" */
  className?: string;
}

/** A person: their picture, or spice-tinted initials in a circle */
export function PersonAvatar({ name, avatarUrl, seed, className }: PersonAvatarProps) {
  return (
    <Avatar className={cn("h-10 w-10", className)}>
      {avatarUrl ? <AvatarImage src={avatarUrl} alt={name} className="object-cover" /> : null}
      <AvatarFallback className={cn("spice-person font-bold", personTintClass[spiceFor(seed ?? name)])}>
        {getInitials(name)}
      </AvatarFallback>
    </Avatar>
  );
}
