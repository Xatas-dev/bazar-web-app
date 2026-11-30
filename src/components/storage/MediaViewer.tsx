import { useEffect, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { AlertCircle, ChevronLeft, ChevronRight, Download, Expand, Loader2, Pause, Play, Volume2, VolumeX, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PersonAvatar } from "@/components/PersonAvatar";
import { useNodeUrl } from "@/hooks/useStorage";
import { formatFileDate, formatFileSize, getNodeName, type MediaKind } from "@/lib/files";
import { spiceFor } from "@/lib/spice";
import { cn } from "@/lib/utils";
import type { V1GetNodesResponse } from "@/types/storage";

export interface ViewerItem {
  node: V1GetNodesResponse;
  kind: MediaKind;
}

interface MediaViewerProps {
  spaceId: number;
  items: ViewerItem[];
  /** Index of the open item; null = closed */
  index: number | null;
  onIndexChange: (index: number | null) => void;
  onDownload: (node: V1GetNodesResponse) => void;
}

/** How many neighbours on each side the filmstrip shows (each thumbnail fetches its own URL) */
const STRIP_RADIUS = 6;

const THUMB_TINT = {
  indigo: "bg-spice-indigo/30",
  saffron: "bg-spice-saffron/30",
  paprika: "bg-spice-paprika/30",
  cardamom: "bg-spice-cardamom/30",
  sumac: "bg-spice-sumac/30",
  clay: "bg-spice-clay/30",
} as const;

const roundFrostButton =
  "surface-frost grid h-control-touch w-control-touch shrink-0 place-items-center rounded-capsule text-foreground shadow-float transition-colors duration-fast hover:bg-frost-strong";

const formatClock = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

function StageState({ error }: { error?: boolean }) {
  return error ? (
    <div className="grid justify-items-center gap-2 text-center text-[13.5px] font-medium text-muted-foreground">
      <AlertCircle className="h-[22px] w-[22px]" />
      Не удалось открыть файл
    </div>
  ) : (
    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-label="Загрузка" />
  );
}

function VideoStage({ src, name }: { src: string; name: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);

  const toggle = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) void video.play();
    else video.pause();
  };

  return (
    <>
      <div className="relative flex min-h-0 items-center justify-center">
        <video
          ref={videoRef}
          src={src}
          playsInline
          aria-label={name}
          onClick={toggle}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onTimeUpdate={(e) => setPosition(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
          className="max-h-full max-w-full rounded-tile shadow-overlay"
        />
        {!playing ? (
          <button
            type="button"
            onClick={toggle}
            aria-label="Смотреть"
            className={cn(roundFrostButton, "absolute left-1/2 top-1/2 h-[72px] w-[72px] -translate-x-1/2 -translate-y-1/2")}
          >
            <Play className="ml-1 h-6 w-6 fill-current" />
          </button>
        ) : null}
      </div>

      <div className="surface-frost flex h-12 w-[min(680px,100%)] items-center gap-2.5 justify-self-center rounded-capsule pl-1 pr-2 font-mono text-xs text-muted-foreground shadow-float">
        <Button variant="ghost" size="icon" onClick={toggle} aria-label={playing ? "Пауза" : "Смотреть"} className="rounded-capsule text-foreground">
          {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
        </Button>
        <span className="tabular-nums">{formatClock(position)}</span>
        <input
          type="range"
          min={0}
          max={duration || 0}
          step={0.1}
          value={position}
          onChange={(e) => {
            const video = videoRef.current;
            if (video) video.currentTime = Number(e.target.value);
          }}
          aria-label="Перемотка"
          aria-valuetext={`${formatClock(position)} из ${formatClock(duration)}`}
          className="h-1 min-w-0 flex-1 cursor-pointer accent-primary-text"
        />
        <span className="tabular-nums">{formatClock(duration)}</span>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => {
            const video = videoRef.current;
            if (!video) return;
            video.muted = !video.muted;
            setMuted(video.muted);
          }}
          aria-label={muted ? "Включить звук" : "Выключить звук"}
          title={muted ? "Включить звук" : "Выключить звук"}
          className="rounded-capsule max-md:hidden"
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => void videoRef.current?.requestFullscreen?.()}
          aria-label="На весь экран"
          title="На весь экран"
          className="rounded-capsule max-md:hidden"
        >
          <Expand className="h-4 w-4" />
        </Button>
      </div>
    </>
  );
}

function Stage({ spaceId, item }: { spaceId: number; item: ViewerItem }) {
  const { data, isLoading, isError } = useNodeUrl(spaceId, item.node.nodeId);
  const name = getNodeName(item.node);

  if (isLoading || isError || !data) {
    return (
      <div className="flex min-h-0 items-center justify-center">
        <StageState error={isError} />
      </div>
    );
  }
  if (item.kind === "video") return <VideoStage key={item.node.nodeId} src={data.downloadUrl} name={name} />;
  return (
    <div className="flex min-h-0 items-center justify-center">
      <img src={data.downloadUrl} alt={name} className="max-h-full max-w-full rounded-tile object-contain shadow-overlay" />
    </div>
  );
}

function Thumb({ spaceId, item, active, onClick }: { spaceId: number; item: ViewerItem; active: boolean; onClick: () => void }) {
  const isImage = item.kind === "image";
  const { data } = useNodeUrl(spaceId, isImage ? item.node.nodeId : null);
  const name = getNodeName(item.node);
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={name}
      aria-current={active ? "true" : undefined}
      className={cn(
        "relative grid h-[42px] w-[60px] shrink-0 place-items-center max-md:hidden overflow-hidden rounded-row transition-opacity duration-fast",
        THUMB_TINT[spiceFor(item.node.nodeId)],
        active
          ? "opacity-100 shadow-[0_0_0_2px_hsl(var(--scrim-media)),0_0_0_4px_hsl(var(--primary-text))]"
          : "opacity-50 hover:opacity-80"
      )}
    >
      {isImage && data ? <img src={data.downloadUrl} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" /> : null}
      {item.kind === "video" ? <Play className="relative h-4 w-4 fill-current text-foreground" /> : null}
    </button>
  );
}

/**
 * Full-screen viewer for pictures and videos in Files. Always dark, whatever the theme, so
 * pictures read true. ← / → step through the folder's media, Esc closes.
 */
export function MediaViewer({ spaceId, items, index, onIndexChange, onDownload }: MediaViewerProps) {
  const open = index !== null && index < items.length;
  const current = open ? items[index] : null;
  const total = items.length;

  // A deleted or moved file can shrink the list under the open viewer
  useEffect(() => {
    if (index !== null && index >= items.length) onIndexChange(items.length > 0 ? items.length - 1 : null);
  }, [index, items.length, onIndexChange]);

  const step = (delta: number) => {
    if (index === null || total < 2) return;
    onIndexChange((index + delta + total) % total);
  };

  const node = current?.node;
  const meta = node
    ? [formatFileSize(node.size), formatFileDate(node.uploadedAt), node.author?.displayName?.trim()].filter(Boolean).join(" · ")
    : "";
  // Phones: swipe left/right on the picture to step through the folder's media
  const swipeStartX = useRef<number | null>(null);
  const stripStart = index === null ? 0 : Math.max(0, index - STRIP_RADIUS);
  const strip = items.slice(stripStart, index === null ? 0 : index + STRIP_RADIUS + 1);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onIndexChange(null)}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="surface-overlay fixed inset-0 z-50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          onKeyDown={(e) => {
            if (e.target instanceof HTMLInputElement) return;
            if (e.key === "ArrowLeft") step(-1);
            if (e.key === "ArrowRight") step(1);
          }}
          className="dark fixed inset-0 z-50 grid grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)_auto_auto] gap-4 max-md:grid-rows-[auto_minmax(0,1fr)_auto_auto_auto] max-md:gap-3 overflow-hidden bg-scrim-media px-2.5 pb-[max(18px,env(safe-area-inset-bottom))] pt-[max(14px,env(safe-area-inset-top))] font-sans text-foreground shadow-overlay outline-none duration-slow data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:zoom-in-[0.98] md:inset-x-12 md:inset-y-7 md:rounded-sheet md:px-[18px]"
        >
          {node && current ? (
            <>
              <div className="flex min-w-0 items-center gap-1.5 max-md:gap-2">
                {/* Phones: close sits on the left as a floating button, the title is centred */}
                <DialogPrimitive.Close asChild>
                  <button type="button" aria-label="Закрыть" className={cn(roundFrostButton, "md:hidden")}>
                    <X className="h-5 w-5" />
                  </button>
                </DialogPrimitive.Close>
                <div className="flex min-w-0 flex-1 items-center gap-2.5 max-md:justify-center max-md:text-center">
                  {node.author?.displayName ? (
                    <PersonAvatar
                      name={node.author.displayName}
                      avatarUrl={node.author.avatarUrl}
                      className="h-8 w-8 text-[11px] max-md:hidden"
                    />
                  ) : null}
                  <span className="grid min-w-0">
                    <DialogPrimitive.Title className="truncate text-[15px] font-[650] leading-5">{getNodeName(node)}</DialogPrimitive.Title>
                    <small className="truncate font-mono text-[11.5px] font-medium leading-4 text-muted-foreground">{meta}</small>
                  </span>
                </div>
                {/* Keeps the phone title centred against the close button */}
                <span aria-hidden className="w-control-touch shrink-0 md:hidden" />
                <Button variant="secondary" onClick={() => onDownload(node)} className="max-md:hidden">
                  <Download className="h-4 w-4" />
                  Скачать
                </Button>
                <span aria-hidden className="mx-1.5 h-6 w-px bg-hairline max-md:hidden" />
                <DialogPrimitive.Close asChild>
                  <Button variant="ghost" size="icon" aria-label="Закрыть (Esc)" title="Закрыть (Esc)" className="max-md:hidden">
                    <X className="h-4 w-4" />
                  </Button>
                </DialogPrimitive.Close>
              </div>

              <div
                onTouchStart={(e) => {
                  swipeStartX.current = e.touches.length === 1 ? e.touches[0].clientX : null;
                }}
                onTouchEnd={(e) => {
                  const start = swipeStartX.current;
                  swipeStartX.current = null;
                  if (start === null || current.kind === "video") return;
                  const dx = e.changedTouches[0].clientX - start;
                  if (Math.abs(dx) > 56) step(dx < 0 ? 1 : -1);
                }}
                className={cn("relative grid min-h-0 grid-cols-[minmax(0,1fr)]", current.kind === "video" ? "row-span-2 grid-rows-[minmax(0,1fr)_auto] gap-4" : "row-span-2 grid-rows-[minmax(0,1fr)]", total > 1 && "md:px-[72px]")}>
                <Stage spaceId={spaceId} item={current} />
                {total > 1 ? (
                  <>
                    <button type="button" onClick={() => step(-1)} aria-label="Предыдущий (←)" className={cn(roundFrostButton, "absolute left-0 top-1/2 -mt-[22px] max-md:hidden")}>
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button type="button" onClick={() => step(1)} aria-label="Следующий (→)" className={cn(roundFrostButton, "absolute right-0 top-1/2 -mt-[22px] max-md:hidden")}>
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </>
                ) : null}
              </div>

              {/* Phones: the actions as a frosted bar */}
              <div className="surface-frost flex justify-self-center rounded-capsule p-1 shadow-float md:hidden">
                <button
                  type="button"
                  onClick={() => onDownload(node)}
                  className="grid min-w-[76px] justify-items-center gap-[3px] rounded-capsule px-2.5 pb-1.5 pt-[7px] text-[11px] font-semibold leading-[1.2] text-foreground transition-colors duration-fast active:bg-hover"
                >
                  <Download className="h-4 w-4" />
                  Скачать
                </button>
              </div>

              <div className="flex min-w-0 items-center justify-center gap-1.5 overflow-x-auto px-1 py-1 max-md:py-0">
                {total > 1
                  ? strip.map((item, i) => (
                      <Thumb
                        key={item.node.nodeId}
                        spaceId={spaceId}
                        item={item}
                        active={stripStart + i === index}
                        onClick={() => onIndexChange(stripStart + i)}
                      />
                    ))
                  : null}
                <span className="ml-3 shrink-0 font-mono text-xs text-muted-foreground max-md:ml-0">
                  {(index ?? 0) + 1} из {total}
                </span>
              </div>
            </>
          ) : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
