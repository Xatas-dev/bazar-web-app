import { useCallback, useRef } from "react";

/**
 * Callback ref that publishes the element's height as a CSS variable on its parent
 * (e.g. `--tray-h`), so siblings can pad for a floating bar whose height changes
 * (a reply strip, a multi-line composer).
 */
export function useHeightVar(name: string) {
  const observer = useRef<ResizeObserver | null>(null);

  return useCallback(
    (el: HTMLElement | null) => {
      observer.current?.disconnect();
      observer.current = null;
      if (!el) return;
      const parent = el.parentElement;
      if (!parent) return;
      const update = () => parent.style.setProperty(name, `${el.offsetHeight}px`);
      update();
      observer.current = new ResizeObserver(update);
      observer.current.observe(el);
    },
    [name]
  );
}
