import { useCallback, useEffect, useState, type ComponentType, type Ref, type RefCallback } from "react";
import { useHeightVar } from "@/hooks/useHeightVar";
import { cn } from "@/lib/utils";

/** The on-screen keyboard takes at least this much of the visual viewport */
const KEYBOARD_MIN_PX = 120;

const isTextField = (node: EventTarget | null) =>
  node instanceof HTMLElement && (node.matches("textarea, input") || node.isContentEditable);

/**
 * True while the user types in the composer: a field in it has focus and the on-screen keyboard
 * is up. Watching the keyboard too means the tabs come back when Android's back button hides the
 * keyboard but leaves the field focused, and that a hardware keyboard never hides them.
 */
function useComposerTyping(composer: HTMLElement | null) {
  const [focused, setFocused] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  // Native listeners: the composer is portalled in, so React focus events never reach the tray
  useEffect(() => {
    if (!composer) return;
    const onFocusIn = (event: FocusEvent) => setFocused(isTextField(event.target));
    const onFocusOut = (event: FocusEvent) =>
      setFocused(composer.contains(event.relatedTarget as Node | null) && isTextField(event.relatedTarget));
    composer.addEventListener("focusin", onFocusIn);
    composer.addEventListener("focusout", onFocusOut);
    setFocused(composer.contains(document.activeElement) && isTextField(document.activeElement));
    return () => {
      composer.removeEventListener("focusin", onFocusIn);
      composer.removeEventListener("focusout", onFocusOut);
    };
  }, [composer]);

  // The viewport's full height is the tallest seen at this width (rotation starts over)
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    let width = viewport.width;
    let full = viewport.height;
    const update = () => {
      if (Math.abs(viewport.scale - 1) > 0.01) return;
      if (Math.abs(viewport.width - width) > 1) {
        width = viewport.width;
        full = viewport.height;
      }
      full = Math.max(full, viewport.height);
      setKeyboardOpen(full - viewport.height > KEYBOARD_MIN_PX);
    };
    viewport.addEventListener("resize", update);
    return () => viewport.removeEventListener("resize", update);
  }, []);

  return focused && keyboardOpen;
}

export interface PhoneTrayModule {
  id: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
}

interface PhoneTrayProps {
  modules: PhoneTrayModule[];
  active: string;
  onSelect: (id: string) => void;
  /** Where the chat renders its composer (shown only while the chat is open) */
  composerRef?: Ref<HTMLDivElement>;
  showComposer?: boolean;
}

/**
 * Phone tray: a frosted strip at the bottom of a space with the composer (in the chat) and the
 * space's modules. Its height is published as `--tray-h` so the content can pad for it.
 * While the user types in the composer the module tabs step aside, so the keyboard leaves more
 * room for the chat.
 */
export function PhoneTray({ modules, active, onSelect, composerRef, showComposer }: PhoneTrayProps) {
  const heightRef = useHeightVar("--tray-h");
  const [composer, setComposer] = useState<HTMLDivElement | null>(null);
  const typing = useComposerTyping(showComposer ? composer : null);

  const composerSlotRef = useCallback<RefCallback<HTMLDivElement>>(
    (node) => {
      setComposer(node);
      if (typeof composerRef === "function") composerRef(node);
      else if (composerRef) (composerRef as { current: HTMLDivElement | null }).current = node;
    },
    [composerRef]
  );

  return (
    <div
      ref={heightRef}
      className="surface-frost absolute inset-x-0 bottom-0 z-[5] grid gap-1.5 rounded-t-sheet border-x-0 border-b-0 px-2 pb-[calc(env(safe-area-inset-bottom)+10px)] pt-2"
    >
      <div ref={composerSlotRef} className={cn(!showComposer && "hidden")} />
      {modules.length > 0 && !typing ? (
        <nav aria-label="Модули спейса" className="grid auto-cols-fr grid-flow-col">
          {modules.map(({ id, label, icon: Icon }) => {
            const isActive = id === active;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelect(id)}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "grid min-h-control-touch justify-items-center gap-1 pb-0.5 pt-1 text-label transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-text rounded-row",
                  isActive ? "text-primary-text" : "text-muted-foreground"
                )}
              >
                <span
                  className={cn(
                    "grid h-7 w-[52px] place-items-center rounded-capsule transition-colors duration-base",
                    isActive && "bg-primary-soft"
                  )}
                >
                  <Icon className="h-5 w-5" />
                </span>
                {label}
              </button>
            );
          })}
        </nav>
      ) : null}
    </div>
  );
}
