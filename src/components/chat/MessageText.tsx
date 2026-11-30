import { memo, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** http(s) links and bare `www.` hosts */
const URL_PATTERN = /\b(?:https?:\/\/|www\.)[^\s<>"]+/gi;
/** Sentence punctuation right after a link belongs to the text, not the URL */
const TRAILING_PUNCTUATION = /[.,;:!?'»”)\]]+$/;

/** Keeps a closing paren that is part of the URL itself, e.g. wiki/Foo_(bar) */
function trimTrailing(url: string): string {
  const match = url.match(TRAILING_PUNCTUATION);
  if (!match) return url;
  let trimmed = url.slice(0, -match[0].length);
  for (const char of match[0]) {
    const opens = (trimmed.match(/\(/g) ?? []).length;
    const closes = (trimmed.match(/\)/g) ?? []).length;
    if (char === ")" && opens > closes) trimmed += char;
    else break;
  }
  return trimmed;
}

interface MessageTextProps {
  content: string;
  /** Own messages sit on the self-block colour, so links reuse its foreground */
  isOwn?: boolean;
  className?: string;
  /** Rendered after the text inside the same block, e.g. the floating time */
  trailing?: ReactNode;
}

/** Message body with clickable links that open in a new browser tab */
export const MessageText = memo(function MessageText({ content, isOwn = false, className, trailing }: MessageTextProps) {
  const parts: ReactNode[] = [];
  let lastIndex = 0;

  for (const match of content.matchAll(URL_PATTERN)) {
    const start = match.index ?? 0;
    const url = trimTrailing(match[0]);
    if (!url) continue;
    if (start > lastIndex) parts.push(content.slice(lastIndex, start));
    const href = url.startsWith("www.") ? `https://${url}` : url;
    parts.push(
      <a
        key={start}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          "break-all underline underline-offset-2 transition-opacity hover:opacity-80",
          isOwn ? "text-self-block-foreground decoration-self-block-foreground/60" : "text-primary-text decoration-primary-text/50"
        )}
      >
        {url}
      </a>
    );
    lastIndex = start + url.length;
  }
  if (lastIndex < content.length) parts.push(content.slice(lastIndex));

  // flow-root: the floating time stays inside the bubble when it wraps to its own line
  return (
    <p className={cn("flow-root min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere]", className)}>
      {parts}
      {trailing}
    </p>
  );
});
