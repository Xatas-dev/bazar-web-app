import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isAxiosError } from 'axios';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  CornerLeftUp,
  Download,
  EllipsisVertical,
  Folder,
  FolderInput,
  FolderOpen,
  FolderPlus,
  Loader2,
  Lock,
  Trash2,
  Upload,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PersonAvatar } from '@/components/PersonAvatar';
import { confirmDialog, promptDialog } from '@/lib/dialogs';
import { notify } from '@/lib/notifications';
import { cn } from '@/lib/utils';
import {
  formatFileDate,
  formatFileSize,
  getExtLabel,
  getFileKind,
  getMediaKind,
  getNodeName,
  pluralizeItems,
} from '@/lib/files';
import { useUser } from '@/hooks/useUser';
import { BREAKPOINTS, useMediaQuery } from '@/hooks/useMediaQuery';
import { useTouchDrag } from '@/hooks/useTouchDrag';
import {
  nodesKey,
  removeNodesFromPages,
  useCreateNode,
  useDeleteNode,
  useDownloadUrl,
  useMoveNode,
  useNodes,
  type NodesPages,
} from '@/hooks/useStorage';
import { useStorageUpload } from '@/hooks/useStorageUpload';
import type { V1GetNodesAuthorResponse, V1GetNodesResponse } from '@/types/storage';
import { StorageTabSkeleton } from './StorageTabSkeleton';
import { FileTag } from './FileTag';
import { MediaViewer, type ViewerItem } from './MediaViewer';

interface StorageTabProps {
  spaceId: number;
  canUpload?: boolean;
  canDownload?: boolean;
  canDelete?: boolean;
}

/** Desktop: tag · name · author · changed · size · actions. Phones: tag · name with meta · actions */
const ROW_GRID = 'grid grid-cols-[40px_minmax(0,1fr)_44px] gap-3 md:grid-cols-[40px_minmax(0,1fr)_160px_140px_100px_36px] md:gap-3.5';
/** Start loading the next page this far before the end of the list */
const PRELOAD_MARGIN = '0px 0px 600px 0px';

const getAuthorName = (author: V1GetNodesAuthorResponse | null) => author?.displayName?.trim() || 'Неизвестно';

export const StorageTab: React.FC<StorageTabProps> = ({ spaceId, canUpload = false, canDownload = false, canDelete = false }) => {
  const [currentParentId, setCurrentParentId] = useState<string | null>(null);
  const [folderTrail, setFolderTrail] = useState<Array<{ id: string; name: string }>>([]);
  const [pendingDeleteNodeIds, setPendingDeleteNodeIds] = useState<Set<string>>(new Set());
  const [draggedNodeId, setDraggedNodeId] = useState<string | null>(null);
  // Folder (or breadcrumb; `root` for the space) currently highlighted as a drop target
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  // Files dragged in from the desktop are over the list
  const [isFileDragOver, setIsFileDragOver] = useState(false);
  // Node picked for "Переместить в…" (the keyboard/touch alternative to drag-and-drop)
  const [moveNode, setMoveNode] = useState<V1GetNodesResponse | null>(null);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  // Phones: the whole view is one scroll under the floating header; desktop scrolls only the list
  const isDesktop = useMediaQuery(BREAKPOINTS.md);
  const queryClient = useQueryClient();
  const { user: currentUser } = useUser();

  const { data, isLoading, error, fetchNextPage, hasNextPage, isFetchingNextPage } = useNodes({
    spaceId,
    parentId: currentParentId,
  });
  const { upload, isUploading, progress } = useStorageUpload(spaceId, currentParentId);

  const downloadUrlMutation = useDownloadUrl();
  const deleteNodeMutation = useDeleteNode();
  const createNodeMutation = useCreateNode();
  const moveNodeMutation = useMoveNode();

  const total = data?.pages[0]?.totalElements ?? 0;
  // Folders first, then files; API order within each group
  const nodes = useMemo(() => {
    const all = data?.pages.flatMap((page) => page.content ?? []) ?? [];
    return [...all].sort((a, b) => Number(b.type === 'FOLDER') - Number(a.type === 'FOLDER'));
  }, [data]);

  const isOwnedByCurrentUser = useCallback(
    (author: V1GetNodesAuthorResponse | null) => {
      if (!author || !currentUser) return false;
      const authorName = (author.displayName || '').trim().toLowerCase();
      const currentName = (currentUser.displayName || '').trim().toLowerCase();
      return authorName !== '' && authorName === currentName;
    },
    [currentUser]
  );
  // Authors can always get their own files back
  const canDownloadNode = useCallback(
    (node: V1GetNodesResponse) => canDownload || isOwnedByCurrentUser(node.author),
    [canDownload, isOwnedByCurrentUser]
  );

  // Pictures and videos open in the viewer for people who may download them
  const viewerItems = useMemo<ViewerItem[]>(
    () =>
      nodes.flatMap((node) => {
        const kind = getMediaKind(node);
        return kind && canDownloadNode(node) ? [{ node, kind }] : [];
      }),
    [nodes, canDownloadNode]
  );

  // Infinite list: fetch the next page well before the end is reached
  useEffect(() => {
    const root = scrollRef.current;
    const sentinel = sentinelRef.current;
    if (!root || !sentinel || !hasNextPage || isFetchingNextPage) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void fetchNextPage();
      },
      { root, rootMargin: PRELOAD_MARGIN }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage, nodes.length, isDesktop]);

  const goToFolder = (trail: Array<{ id: string; name: string }>) => {
    setFolderTrail(trail);
    setCurrentParentId(trail.at(-1)?.id ?? null);
    setViewerIndex(null);
    scrollRef.current?.scrollTo({ top: 0 });
  };

  const handleOpenFolder = (node: V1GetNodesResponse) => goToFolder([...folderTrail, { id: node.nodeId, name: getNodeName(node) }]);

  const handleCreateFolder = async () => {
    const name = await promptDialog({
      title: 'Новая папка',
      placeholder: 'Название папки',
      confirmLabel: 'Создать',
    });
    if (!name) return;

    try {
      const created = await createNodeMutation.mutateAsync({
        spaceId,
        name: name.trim(),
        type: 'FOLDER',
        parentId: currentParentId,
      });
      if (created.errors && created.errors.length > 0) {
        created.errors.forEach((err) => notify.error.generic(err.description));
        return;
      }
      await queryClient.invalidateQueries({ queryKey: nodesKey(spaceId, currentParentId) });
    } catch (err) {
      const status = isAxiosError(err) ? err.response?.status : undefined;
      if (status === undefined) notify.error.generic('Не удалось создать папку. Попробуйте позже.');
    }
  };

  const handleDownload = async (node: V1GetNodesResponse) => {
    if (!canDownloadNode(node)) return;
    try {
      const response = await downloadUrlMutation.mutateAsync({ spaceId, nodeId: node.nodeId });
      const link = document.createElement('a');
      link.href = response.downloadUrl;
      link.download = node.nodeName ?? node.fileName ?? 'file';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      // HTTP errors already got a toast from the axios interceptor
      if (!isAxiosError(err)) notify.error.generic('Не удалось скачать файл. Попробуйте снова.');
    }
  };

  const handleDelete = async (node: V1GetNodesResponse) => {
    const { nodeId } = node;
    if (!canDelete || pendingDeleteNodeIds.has(nodeId)) return;
    const confirmed = await confirmDialog({
      title: `Удалить «${getNodeName(node)}»?`,
      description:
        node.type === 'FOLDER'
          ? 'Папка и всё, что в ней, будут удалены из файлов спейса.'
          : 'Файл будет удалён из файлов спейса.',
      confirmLabel: 'Удалить',
      destructive: true,
    });
    if (!confirmed) return;

    setPendingDeleteNodeIds((prev) => new Set(prev).add(nodeId));
    try {
      await deleteNodeMutation.mutateAsync({ spaceId, nodeId });
    } catch (err) {
      if (!isAxiosError(err)) notify.error.generic('Не удалось удалить. Попробуйте снова.');
    } finally {
      setPendingDeleteNodeIds((prev) => {
        const next = new Set(prev);
        next.delete(nodeId);
        return next;
      });
    }
  };

  const moveNodeToTarget = async (nodeId: string, targetParentId: string | null) => {
    if (!nodeId || targetParentId === currentParentId) return;
    try {
      await moveNodeMutation.mutateAsync({ spaceId, nodeId, parentId: targetParentId });
      queryClient.setQueryData<NodesPages>(nodesKey(spaceId, currentParentId), (old) => removeNodesFromPages(old, [nodeId]));
      await queryClient.invalidateQueries({ queryKey: nodesKey(spaceId, targetParentId) });
    } catch (err) {
      const status = isAxiosError(err) ? err.response?.status : undefined;
      if (status === 409) notify.error.generic('Сюда этот элемент переместить нельзя.');
      else if (status === undefined) notify.error.generic('Не удалось переместить. Попробуйте снова.');
    }
  };

  const handleMoveTo = async (targetParentId: string | null) => {
    if (!moveNode) return;
    const nodeId = moveNode.nodeId;
    setMoveNode(null);
    await moveNodeToTarget(nodeId, targetParentId);
  };

  // Touch: hold a row, drag it onto a folder or a breadcrumb (the browser's DnD needs a mouse)
  const touchDrag = useTouchDrag({
    enabled: canUpload,
    scrollRef,
    onDrop: (nodeId, key) => void moveNodeToTarget(nodeId, key === 'root' ? null : key),
  });
  // What's being dragged and where it would land, by mouse or by finger
  const activeDragId = draggedNodeId ?? touchDrag.dragging?.id ?? null;
  const activeDropTarget = dropTargetId ?? touchDrag.overKey;

  // Drag a row onto a folder or a breadcrumb to move it
  const dropTargetProps = (targetId: string | null) => {
    const key = targetId ?? 'root';
    return {
      // Found by the touch drag's hit test
      'data-drop-target': key,
      onDragOver: (event: React.DragEvent) => {
        if (!draggedNodeId || draggedNodeId === targetId) return;
        event.preventDefault();
        event.stopPropagation();
        if (dropTargetId !== key) setDropTargetId(key);
      },
      onDragLeave: () => setDropTargetId((current) => (current === key ? null : current)),
      onDrop: async (event: React.DragEvent) => {
        if (!draggedNodeId) return;
        event.preventDefault();
        event.stopPropagation();
        const nodeId = draggedNodeId;
        setDropTargetId(null);
        setDraggedNodeId(null);
        await moveNodeToTarget(nodeId, targetId);
      },
    };
  };

  // Files dragged in from the computer upload into the open folder
  const fileDropProps = canUpload
    ? {
        onDragOver: (event: React.DragEvent) => {
          if (draggedNodeId || !event.dataTransfer.types.includes('Files')) return;
          event.preventDefault();
          if (!isFileDragOver) setIsFileDragOver(true);
        },
        onDragLeave: (event: React.DragEvent) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsFileDragOver(false);
        },
        onDrop: (event: React.DragEvent) => {
          if (draggedNodeId || event.dataTransfer.files.length === 0) return;
          event.preventDefault();
          setIsFileDragOver(false);
          void upload(event.dataTransfer.files);
        },
      }
    : {};

  const parentFolder = folderTrail.length > 0 ? folderTrail.at(-2) ?? null : undefined;
  const moveTargets = moveNode ? nodes.filter((node) => node.type === 'FOLDER' && node.nodeId !== moveNode.nodeId) : [];

  if (isLoading) {
    return <StorageTabSkeleton />;
  }

  if (error) {
    return (
      <div className="grid h-full place-items-center p-6">
        <div className="grid justify-items-center gap-2.5 text-center">
          <span className="grid h-[52px] w-[52px] place-items-center rounded-[18px] bg-destructive-soft text-destructive">
            <AlertCircle className="h-[22px] w-[22px]" />
          </span>
          <h3 className="text-heading">Не удалось загрузить файлы</h3>
          <p className="max-w-[34ch] text-[13.5px] font-medium leading-[19px] text-muted-foreground">
            Попробуйте обновить страницу чуть позже.
          </p>
        </div>
      </div>
    );
  }

  const lockNote = !canDownload
    ? canUpload
      ? 'Вы можете смотреть файлы и загружать свои, но не скачивать чужие.'
      : 'Вы можете смотреть файлы, но не скачивать и не загружать их.'
    : null;

  const crumbClass = (isDropTarget: boolean) =>
    cn(
      'max-w-[14rem] shrink-0 truncate rounded-row px-1.5 py-1 transition-colors duration-fast hover:bg-hover hover:text-foreground',
      isDropTarget && 'bg-primary-soft text-primary-text'
    );

  const dropZone = canUpload ? (
    <button
      type="button"
      onClick={() => fileInputRef.current?.click()}
      disabled={isUploading}
      className={cn(
        'mb-4 mr-3 mt-4 flex w-[calc(100%-0.75rem)] items-center justify-center gap-2 rounded-float border-[1.5px] border-dashed border-primary-text bg-primary-soft p-4 text-[13.5px] font-[650] leading-none text-primary-text transition-shadow duration-fast max-md:hidden pointer-coarse:hidden md:mr-6 md:w-[calc(100%-1.5rem)]',
        isFileDragOver && 'ring-2 ring-primary-text'
      )}
    >
      <Upload className="h-4 w-4" />
      {isFileDragOver ? 'Отпустите, чтобы загрузить' : 'Перетащите файлы сюда, чтобы загрузить'}
    </button>
  ) : null;

  return (
    <div className="relative flex h-full min-h-0 flex-col" {...fileDropProps}>
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(event) => {
          const files = event.target.files;
          if (files && files.length > 0) void upload(Array.from(files));
          event.target.value = '';
        }}
      />

      <div
        ref={isDesktop ? undefined : scrollRef}
        className="mx-auto flex min-h-0 w-full max-w-[1360px] flex-1 flex-col max-md:phone-top-fade max-md:overflow-y-auto max-md:overscroll-contain max-md:pb-[calc(var(--tray-h,80px)+88px)] max-md:pt-[var(--phone-top,56px)]"
      >
        {/* Phones: a large title (the open folder or «Файлы») with the item count */}
        <div className="flex items-center gap-2 pb-1 pl-[18px] pr-2.5 pt-1 md:hidden">
          <h2 className="min-w-0 flex-1 truncate text-large-title">{folderTrail.at(-1)?.name ?? 'Файлы'}</h2>
          {total > 0 ? (
            <span className="shrink-0 font-mono text-[12px] font-medium leading-none text-muted-foreground" aria-label={pluralizeItems(total)}>
              {total}
            </span>
          ) : null}
          {canUpload ? (
            <Button variant="ghost" size="icon" onClick={handleCreateFolder} disabled={createNodeMutation.isPending} aria-label="Новая папка" title="Новая папка">
              <FolderPlus className="h-[18px] w-[18px]" />
            </Button>
          ) : null}
        </div>

        {/* Path on the left, folder actions on the right (phones: the path only, inside a folder) */}
        <div className={cn('flex flex-wrap items-center gap-3 px-3 py-3.5 max-md:pb-2 max-md:pt-0 md:px-6', folderTrail.length === 0 && 'max-md:hidden')}>
          <nav aria-label="Путь" className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto text-[13px] text-muted-foreground">
            {folderTrail.length === 0 ? (
              <b className="shrink-0 px-1.5 py-1 font-semibold text-foreground" aria-current="page">
                Все файлы
              </b>
            ) : (
              <button type="button" onClick={() => goToFolder([])} className={crumbClass(activeDropTarget === 'root')} {...dropTargetProps(null)}>
                Все файлы
              </button>
            )}
            {folderTrail.map((folder, index) => {
              const isLast = index === folderTrail.length - 1;
              return (
                <span key={folder.id} className="flex shrink-0 items-center gap-0.5">
                  <span aria-hidden className="text-faint-foreground">/</span>
                  {isLast ? (
                    <b className="max-w-[14rem] truncate px-1.5 py-1 font-semibold text-foreground" aria-current="page">
                      {folder.name}
                    </b>
                  ) : (
                    <button
                      type="button"
                      onClick={() => goToFolder(folderTrail.slice(0, index + 1))}
                      className={crumbClass(activeDropTarget === folder.id)}
                      {...dropTargetProps(folder.id)}
                    >
                      {folder.name}
                    </button>
                  )}
                </span>
              );
            })}
            {total > 0 ? (
              <span className="shrink-0 pl-1 font-mono max-md:hidden text-[11.5px] font-medium leading-none text-faint-foreground" aria-label={pluralizeItems(total)}>
                · {total}
              </span>
            ) : null}
          </nav>

          {canUpload ? (
            <div className="flex shrink-0 items-center gap-2 max-md:hidden">
              <Button variant="secondary" onClick={handleCreateFolder} disabled={createNodeMutation.isPending}>
                <FolderPlus className="h-4 w-4" />
                Новая папка
              </Button>
              <Button onClick={() => fileInputRef.current?.click()} disabled={isUploading}>
                {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                {progress ? (progress.total > 1 ? `Загрузка ${Math.min(progress.done + 1, progress.total)} из ${progress.total}…` : 'Загрузка…') : 'Загрузить'}
              </Button>
            </div>
          ) : null}
        </div>

        {lockNote ? (
          <div role="status" className="flex items-center gap-2.5 px-3 pb-3 pt-0.5 text-[13.5px] font-medium leading-[1.35] text-muted-foreground md:px-6">
            <Lock className="h-[18px] w-[18px] shrink-0 text-faint-foreground" />
            {lockNote}
          </div>
        ) : null}

        <div
          ref={isDesktop ? scrollRef : undefined}
          className="ml-2 min-h-0 md:ml-6 md:flex-1 md:overflow-y-auto md:overscroll-contain"
        >
          {nodes.length === 0 ? (
            <div className="mr-3 grid justify-items-center gap-2.5 px-4 py-16 text-center md:mr-6">
              <span className="grid h-[52px] w-[52px] place-items-center rounded-[18px] bg-primary-soft text-primary-text">
                {currentParentId ? <FolderOpen className="h-[22px] w-[22px]" /> : <Folder className="h-[22px] w-[22px]" />}
              </span>
              <h3 className="text-heading">{currentParentId ? 'Папка пустая' : 'Здесь пока нет файлов'}</h3>
              <p className="max-w-[34ch] text-[13.5px] font-medium leading-[19px] text-muted-foreground">
                {canUpload ? 'Загрузите файлы или создайте папку.' : 'Участники с правом загрузки ещё ничего не добавили.'}
              </p>
            </div>
          ) : (
            <div role="table" aria-label="Файлы">
              <div
                role="row"
                className={cn(
                  ROW_GRID,
                  'sticky top-0 z-[1] h-9 items-center border-b border-hairline bg-surface pr-3 text-xs font-semibold text-muted-foreground max-md:hidden md:pr-6'
                )}
              >
                <span role="columnheader" aria-hidden />
                <span role="columnheader">Название</span>
                <span role="columnheader">Автор</span>
                <span role="columnheader">Изменён</span>
                <span role="columnheader">Размер</span>
                <span role="columnheader" aria-hidden />
              </div>

              {nodes.map((node) => {
                const name = getNodeName(node);
                const isFolder = node.type === 'FOLDER';
                const kind = getFileKind(node);
                const mayDownload = canDownloadNode(node);
                const viewerIndexOfNode = viewerItems.findIndex((item) => item.node.nodeId === node.nodeId);
                const isPendingDelete = pendingDeleteNodeIds.has(node.nodeId);
                const isDropTarget = isFolder && activeDropTarget === node.nodeId;
                const open = isFolder
                  ? () => handleOpenFolder(node)
                  : viewerIndexOfNode >= 0
                    ? () => setViewerIndex(viewerIndexOfNode)
                    : mayDownload
                      ? () => handleDownload(node)
                      : null;
                const openLabel = isFolder
                  ? `Открыть папку «${name}»`
                  : viewerIndexOfNode >= 0
                    ? `Открыть «${name}»`
                    : `Скачать «${name}»`;
                const hasMenu = (!isFolder && mayDownload) || canUpload || canDelete;
                const date = formatFileDate(node.uploadedAt);
                const size = isFolder ? '—' : formatFileSize(node.size);

                return (
                  <div
                    key={node.nodeId}
                    role="row"
                    draggable={canUpload}
                    onDragStart={() => setDraggedNodeId(node.nodeId)}
                    onTouchStart={(event) => touchDrag.onTouchStart(event, { id: node.nodeId, label: name })}
                    onDragEnd={() => {
                      setDraggedNodeId(null);
                      setDropTargetId(null);
                    }}
                    {...(isFolder ? dropTargetProps(node.nodeId) : {})}
                    className={cn(
                      ROW_GRID,
                      'group relative h-14 items-center border-b border-hairline pr-3 text-[13.5px] transition-colors duration-fast md:pr-6',
                      open && 'hover:bg-hover',
                      (isPendingDelete || activeDragId === node.nodeId) && 'opacity-50',
                      // Touch: a long press lifts the row instead of selecting text or opening the callout
                      canUpload && 'pointer-coarse:select-none pointer-coarse:[-webkit-touch-callout:none]',
                      isPendingDelete && 'pointer-events-none',
                      isDropTarget && 'bg-primary-soft'
                    )}
                  >
                    {/* The whole row opens the item; cells sit on top without catching clicks */}
                    {open ? (
                      <button type="button" onClick={open} aria-label={openLabel} className="absolute inset-0 rounded-row focus-visible:outline-offset-[-2px]" />
                    ) : null}
                    <span role="cell" className="pointer-events-none relative">
                      <FileTag kind={kind} ext={getExtLabel(node)} />
                    </span>
                    <span role="cell" className="pointer-events-none relative grid min-w-0">
                      <b className="truncate font-semibold">{name}</b>
                      <span className="truncate text-meta text-muted-foreground md:hidden">
                        {isFolder ? 'Папка' : [size, [date, node.author ? getAuthorName(node.author) : null].filter(Boolean).join(', ')].join(' · ')}
                      </span>
                    </span>
                    <span role="cell" className="pointer-events-none relative flex min-w-0 items-center gap-2 text-meta text-muted-foreground max-md:hidden">
                      {node.author ? (
                        <>
                          <PersonAvatar
                            name={getAuthorName(node.author)}
                            avatarUrl={node.author.avatarUrl}
                            className="h-[22px] w-[22px] text-[9px]"
                          />
                          <span className="truncate">{getAuthorName(node.author)}</span>
                        </>
                      ) : (
                        <span className="text-faint-foreground">—</span>
                      )}
                    </span>
                    <span role="cell" className="pointer-events-none relative font-mono text-[11.5px] font-medium leading-none text-muted-foreground max-md:hidden">
                      {date}
                    </span>
                    <span role="cell" className="pointer-events-none relative font-mono text-[11.5px] font-medium leading-none text-muted-foreground max-md:hidden">
                      {size}
                    </span>
                    <span role="cell" className="relative flex justify-end">
                      {isPendingDelete ? (
                        <span className="grid h-9 w-9 place-items-center text-muted-foreground">
                          <Loader2 className="h-4 w-4 animate-spin" aria-label="Удаление" />
                        </span>
                      ) : hasMenu ? (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" aria-label={`Действия: ${name}`} title="Действия с файлом">
                              <EllipsisVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {!isFolder && mayDownload ? (
                              <DropdownMenuItem
                                className="gap-[11px]"
                                disabled={downloadUrlMutation.isPending}
                                onSelect={() => handleDownload(node)}
                              >
                                <Download className="h-4 w-4" />
                                Скачать
                              </DropdownMenuItem>
                            ) : null}
                            {canUpload ? (
                              <DropdownMenuItem className="gap-[11px]" onSelect={() => setMoveNode(node)}>
                                <FolderInput className="h-4 w-4" />
                                Переместить в…
                              </DropdownMenuItem>
                            ) : null}
                            {canDelete ? (
                              <>
                                {(!isFolder && mayDownload) || canUpload ? <DropdownMenuSeparator /> : null}
                                <DropdownMenuItem
                                  className="gap-[11px] text-destructive focus:bg-destructive-soft focus:text-destructive [&_svg]:text-destructive"
                                  onSelect={() => handleDelete(node)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                  Удалить
                                </DropdownMenuItem>
                              </>
                            ) : null}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      ) : !mayDownload && !isFolder ? (
                        <span
                          role="img"
                          aria-label="Скачивание недоступно для вашей роли"
                          title="Скачивание недоступно для вашей роли"
                          className="grid h-9 w-9 place-items-center text-faint-foreground"
                        >
                          <Lock className="h-[17px] w-[17px]" />
                        </span>
                      ) : null}
                    </span>
                  </div>
                );
              })}

              <div ref={sentinelRef} aria-hidden />
              {isFetchingNextPage ? (
                <div className="flex h-12 items-center justify-center text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" aria-label="Загрузка" />
                </div>
              ) : null}
            </div>
          )}

          {!hasNextPage ? dropZone : null}
        </div>
      </div>

      {/* Touch drag: the lifted row follows the finger */}
      {touchDrag.dragging ? (
        <div
          ref={touchDrag.ghostRef}
          aria-hidden
          className="surface-frost-strong pointer-events-none invisible fixed left-0 top-0 z-50 flex h-10 max-w-[70vw] items-center gap-2 rounded-capsule px-4 text-ui"
        >
          <FolderInput className="h-4 w-4 shrink-0 text-muted-foreground" />
          <span className="truncate">{touchDrag.dragging.label}</span>
        </div>
      ) : null}

      {/* Phones: upload is a round button above the tray */}
      {canUpload ? (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          aria-label={isUploading ? 'Загрузка…' : 'Загрузить файл'}
          className="absolute bottom-[calc(var(--tray-h,80px)+16px)] right-4 z-[4] grid h-14 w-14 place-items-center rounded-capsule bg-primary text-primary-foreground shadow-float transition-[background-color,transform] duration-fast hover:bg-primary-hover active:scale-[0.96] disabled:opacity-70 md:hidden"
        >
          {isUploading ? <Loader2 className="h-[22px] w-[22px] animate-spin" /> : <Upload className="h-[22px] w-[22px]" />}
        </button>
      ) : null}

      <MediaViewer
        spaceId={spaceId}
        items={viewerItems}
        index={viewerIndex}
        onIndexChange={setViewerIndex}
        onDownload={handleDownload}
      />

      <Dialog open={!!moveNode} onOpenChange={(open) => !open && setMoveNode(null)}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-[420px] max-sm:top-[12%] max-sm:translate-y-0">
          <DialogHeader className="pr-6 text-left">
            <DialogTitle className="text-[20px] font-extrabold leading-[26px] tracking-[-0.02em]">Переместить в…</DialogTitle>
            <DialogDescription className="truncate">{moveNode ? getNodeName(moveNode) : ''}</DialogDescription>
          </DialogHeader>
          <div className="-mx-2 flex max-h-[50dvh] flex-col gap-px overflow-y-auto">
            {parentFolder !== undefined && (
              <Button variant="ghost" className="h-11 justify-start gap-3 px-3 font-medium text-foreground" onClick={() => handleMoveTo(parentFolder?.id ?? null)}>
                <CornerLeftUp className="h-4 w-4 text-muted-foreground" />
                <span className="truncate">{parentFolder ? parentFolder.name : 'Все файлы'}</span>
                <span className="ml-auto shrink-0 text-xs text-muted-foreground">уровнем выше</span>
              </Button>
            )}
            {moveTargets.map((folder) => (
              <Button
                key={folder.nodeId}
                variant="ghost"
                className="h-11 justify-start gap-3 px-3 font-medium text-foreground"
                onClick={() => handleMoveTo(folder.nodeId)}
              >
                <Folder className="h-4 w-4 text-primary-text" />
                <span className="truncate">{getNodeName(folder)}</span>
              </Button>
            ))}
            {parentFolder === undefined && moveTargets.length === 0 && (
              <p className="px-3 py-6 text-center text-[13.5px] text-muted-foreground">
                Здесь нет папок. Создайте папку, чтобы переместить элемент.
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
