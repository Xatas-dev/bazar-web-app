import { useCallback, useEffect, useRef, useState } from "react";
import type { RefObject, TouchEvent as ReactTouchEvent } from "react";

/** Hold this long (ms) before an item lifts */
const HOLD_DELAY = 450;
/** A finger that moves farther (px) before the item lifts is scrolling, not holding */
const MOVE_TOLERANCE = 10;
/** Distance from the scroll edge (px) where the list starts scrolling by itself, and the step per frame */
const EDGE_ZONE = 64;
const EDGE_STEP = 10;

export interface TouchDragItem {
  id: string;
  label: string;
}

interface UseTouchDragOptions {
  enabled: boolean;
  /** The list that scrolls by itself while the finger is near its top or bottom edge */
  scrollRef: RefObject<HTMLElement>;
  /** Called on release over a drop target (`data-drop-target`, `root` = top level) */
  onDrop: (itemId: string, targetKey: string) => void;
}

/**
 * Touch drag-and-drop (the browser's own DnD never starts from a finger). Hold an item to lift it,
 * drag it over an element with `data-drop-target="<key>"` and let go. The ghost element follows the
 * finger through `ghostRef` (positioned with a transform, no React re-render per move).
 */
export function useTouchDrag({ enabled, scrollRef, onDrop }: UseTouchDragOptions) {
  const [dragging, setDragging] = useState<TouchDragItem | null>(null);
  const [overKey, setOverKey] = useState<string | null>(null);
  const ghostRef = useRef<HTMLDivElement>(null);

  const onDropRef = useRef(onDrop);
  useEffect(() => {
    onDropRef.current = onDrop;
  }, [onDrop]);

  // Everything the native listeners need, outside React state
  const session = useRef<{
    item: TouchDragItem;
    startX: number;
    startY: number;
    x: number;
    y: number;
    active: boolean;
    over: string | null;
    timer: number | null;
    frame: number | null;
    cleanup: () => void;
  } | null>(null);

  const placeGhost = useCallback((x: number, y: number) => {
    const ghost = ghostRef.current;
    if (!ghost) return;
    ghost.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -130%)`;
    ghost.style.visibility = "visible";
  }, []);

  const hitTest = useCallback((x: number, y: number) => {
    const current = session.current;
    if (!current) return;
    const target = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-drop-target]");
    const key = target?.dataset.dropTarget ?? null;
    const next = key && key !== current.item.id ? key : null;
    if (next !== current.over) {
      current.over = next;
      setOverKey(next);
    }
  }, []);

  const end = useCallback(() => {
    const current = session.current;
    if (!current) return;
    if (current.timer !== null) window.clearTimeout(current.timer);
    if (current.frame !== null) cancelAnimationFrame(current.frame);
    current.cleanup();
    session.current = null;
    setDragging(null);
    setOverKey(null);
  }, []);

  useEffect(() => end, [end]);

  const onTouchStart = useCallback(
    (event: ReactTouchEvent, item: TouchDragItem) => {
      if (!enabled || event.touches.length !== 1) return;
      // The row's own menu button keeps its tap
      if ((event.target as HTMLElement).closest("[aria-haspopup]")) return;
      end();
      const touch = event.touches[0];

      const autoScroll = () => {
        const current = session.current;
        const list = scrollRef.current;
        if (!current?.active) return;
        if (list) {
          const rect = list.getBoundingClientRect();
          const delta = current.y < rect.top + EDGE_ZONE ? -EDGE_STEP : current.y > rect.bottom - EDGE_ZONE ? EDGE_STEP : 0;
          if (delta) {
            list.scrollTop += delta;
            hitTest(current.x, current.y);
          }
        }
        current.frame = requestAnimationFrame(autoScroll);
      };

      const handleMove = (e: TouchEvent) => {
        const current = session.current;
        if (!current) return;
        const t = e.touches[0];
        current.x = t.clientX;
        current.y = t.clientY;
        if (!current.active) {
          // Moved before the hold finished: it's a scroll, let the browser have it
          if (Math.hypot(t.clientX - current.startX, t.clientY - current.startY) > MOVE_TOLERANCE) end();
          return;
        }
        e.preventDefault();
        placeGhost(t.clientX, t.clientY);
        hitTest(t.clientX, t.clientY);
      };

      const handleEnd = (e: TouchEvent) => {
        const current = session.current;
        if (!current) return;
        if (current.active) {
          // No click on the row (it would open the file) after a drag
          e.preventDefault();
          if (current.over) onDropRef.current(current.item.id, current.over);
        }
        end();
      };

      // Android also fires `contextmenu` on a long press; the drag replaces it
      const handleContextMenu = (e: Event) => {
        if (session.current) e.preventDefault();
      };

      document.addEventListener("touchmove", handleMove, { passive: false });
      document.addEventListener("touchend", handleEnd, { passive: false });
      document.addEventListener("touchcancel", end);
      document.addEventListener("contextmenu", handleContextMenu);

      session.current = {
        item,
        startX: touch.clientX,
        startY: touch.clientY,
        x: touch.clientX,
        y: touch.clientY,
        active: false,
        over: null,
        frame: null,
        timer: window.setTimeout(() => {
          const current = session.current;
          if (!current) return;
          current.timer = null;
          current.active = true;
          navigator.vibrate?.(10);
          setDragging(item);
          // The ghost mounts on the next render; place it once it exists
          requestAnimationFrame(() => placeGhost(current.x, current.y));
          current.frame = requestAnimationFrame(autoScroll);
        }, HOLD_DELAY),
        cleanup: () => {
          document.removeEventListener("touchmove", handleMove);
          document.removeEventListener("touchend", handleEnd);
          document.removeEventListener("touchcancel", end);
          document.removeEventListener("contextmenu", handleContextMenu);
        },
      };
    },
    [enabled, end, scrollRef, placeGhost, hitTest]
  );

  return { dragging, overKey, ghostRef, onTouchStart };
}
