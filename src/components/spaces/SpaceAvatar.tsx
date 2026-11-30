import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { getInitials, spaceFillClass, spiceFor } from "@/lib/spice";

interface SpaceAvatarProps {
  name: string;
  avatarUrl?: string | null;
  className?: string;
  fallbackClassName?: string;
  /** Render a blurred copy of the avatar behind it, so its edge colors bleed outside the block */
  glow?: boolean;
  /** Tunes glow spread/intensity per size (blur-*, opacity-*, scale-*) */
  glowClassName?: string;
  /** Space avatars are squircles (`radius-space`) at every size; `round` is kept for legacy callers */
  shape?: "round" | "squircle";
  /** Stable id for the spice colour of the initials fallback (the space id); defaults to the name */
  seed?: string | number;
}

const shapeClass = {
  round: "rounded-full",
  squircle: "rounded-space",
} as const;

export function SpaceAvatar({
  name,
  avatarUrl,
  className,
  fallbackClassName,
  glow = false,
  glowClassName,
  shape = "squircle",
  seed,
}: SpaceAvatarProps) {
  const radius = shapeClass[shape];
  const fill = spaceFillClass[spiceFor(seed ?? name)];
  const avatar = (
    <Avatar className={cn(radius, className)}>
      {avatarUrl ? <AvatarImage src={avatarUrl} alt={`Аватар спейса ${name}`} className="object-cover" /> : null}
      <AvatarFallback
        className={cn(radius, fill, "font-bold", fallbackClassName)}
      >
        {getInitials(name)}
      </AvatarFallback>
    </Avatar>
  );

  if (!glow) return avatar;

  return (
    <div className="relative isolate shrink-0">
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-0 -z-10 scale-110 overflow-hidden opacity-60 blur-md transition-opacity duration-300",
          radius,
          !avatarUrl && fill,
          glowClassName
        )}
      >
        {avatarUrl ? <img src={avatarUrl} alt="" className="h-full w-full object-cover" /> : null}
      </div>
      {avatar}
    </div>
  );
}
