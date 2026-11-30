import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { storageAxiosInstance } from '@/lib/axios';
import {
  V1CreateNodeRequest,
  V1CreateNodeResponse,
  V1GetNodesPaginationResponse,
  V1GetDownloadUrlResponse,
  V1GetUploadUrlResponse,
  V1GetFileStatusResponse,
  StorageNodeType,
} from '@/types/storage';

interface GetNodesParams {
  spaceId: number;
  page?: number;
  pageSize?: number;
  parentId?: string | null;
}

const getNodes = async ({ spaceId, page = 0, pageSize = 20, parentId = null }: GetNodesParams): Promise<V1GetNodesPaginationResponse> => {
  const { data } = await storageAxiosInstance.get<V1GetNodesPaginationResponse>(
    `/v1/spaces/${spaceId}/nodes`,
    {
      params: {
        page,
        pageSize,
        parentId,
      },
    }
  );
  return data;
};

const getDownloadUrl = async ({ spaceId, nodeId }: { spaceId: number; nodeId: string }): Promise<V1GetDownloadUrlResponse> => {
  const { data } = await storageAxiosInstance.get<V1GetDownloadUrlResponse>(
    `/v1/spaces/${spaceId}/nodes/${nodeId}/download`
  );
  return data;
};

const deleteNode = async ({ spaceId, nodeId }: { spaceId: number; nodeId: string }): Promise<void> => {
  await storageAxiosInstance.delete(`/v1/spaces/${spaceId}/nodes/${nodeId}`);
};

const createNode = async ({ spaceId, name, size, type, parentId }: V1CreateNodeRequest & { spaceId: number }): Promise<V1CreateNodeResponse> => {
  const { data } = await storageAxiosInstance.post<V1CreateNodeResponse>(`/v1/spaces/${spaceId}/nodes`, {
    name,
    ...(size !== undefined ? { size } : {}),
    type,
    parentId,
  });
  return data;
};

const getUploadUrl = async ({ spaceId, nodeId }: { spaceId: number; nodeId: string }): Promise<V1GetUploadUrlResponse> => {
  const { data } = await storageAxiosInstance.get<V1GetUploadUrlResponse>(`/v1/spaces/${spaceId}/nodes/${nodeId}/upload`);
  return data;
};

const moveNode = async ({
  spaceId,
  nodeId,
  parentId,
}: {
  spaceId: number;
  nodeId: string;
  parentId: string | null;
}): Promise<void> => {
  await storageAxiosInstance.patch(`/v1/spaces/${spaceId}/nodes/${nodeId}`, {
    parentId,
  });
};

export const getFileStatus = async ({ spaceId, nodeId }: { spaceId: number; nodeId: string }): Promise<V1GetFileStatusResponse> => {
  const { data } = await storageAxiosInstance.get<V1GetFileStatusResponse>(`/v1/spaces/${spaceId}/nodes/${nodeId}/status`);
  return data;
};

export type NodesPages = InfiniteData<V1GetNodesPaginationResponse, number>;

export const nodesKey = (spaceId: number, parentId: string | null) => ['nodes', spaceId, parentId] as const;

/** One folder, loaded page by page as the list scrolls */
export const useNodes = ({ spaceId, pageSize = 30, parentId = null }: Omit<GetNodesParams, 'page'>) => {
  return useInfiniteQuery({
    queryKey: nodesKey(spaceId, parentId),
    queryFn: ({ pageParam }) => getNodes({ spaceId, page: pageParam, pageSize, parentId }),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => (lastPage.page < lastPage.totalPages - 1 ? lastPage.page + 1 : undefined),
  });
};

/** Removes nodes from every loaded page of a folder (and lowers its total) */
export const removeNodesFromPages = (data: NodesPages | undefined, nodeIds: string[]): NodesPages | undefined => {
  if (!data) return data;
  const ids = new Set(nodeIds);
  let removed = 0;
  const pages = data.pages.map((page) => {
    const content = page.content.filter((node) => !ids.has(node.nodeId));
    removed += page.content.length - content.length;
    return { ...page, content };
  });
  return { ...data, pages: pages.map((page) => ({ ...page, totalElements: Math.max(0, page.totalElements - removed) })) };
};

/**
 * Short-lived URL of a file's content, used as the viewer's image/video source. Same endpoint as
 * downloading, so only people allowed to download (or the file's author) can open the viewer.
 */
export const useNodeUrl = (spaceId: number, nodeId: string | null) => {
  return useQuery({
    queryKey: ['node-url', spaceId, nodeId],
    queryFn: () => getDownloadUrl({ spaceId, nodeId: nodeId as string }),
    enabled: !!nodeId,
    // Pre-signed links expire; refetch rather than reuse an old one
    staleTime: 4 * 60_000,
    gcTime: 5 * 60_000,
    retry: false,
  });
};

export const useDownloadUrl = () => {
  return useMutation({
    mutationFn: ({ spaceId, nodeId }: { spaceId: number; nodeId: string }) => getDownloadUrl({ spaceId, nodeId }),
  });
};

export function useDeleteNode() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ spaceId, nodeId }: { spaceId: number; nodeId: string }) => deleteNode({ spaceId, nodeId }),
    onMutate: async ({ spaceId, nodeId }) => {
      await queryClient.cancelQueries({ queryKey: ['nodes', spaceId] });

      const previousData = queryClient.getQueriesData<NodesPages>({ queryKey: ['nodes', spaceId] });

      queryClient.setQueriesData<NodesPages>({ queryKey: ['nodes', spaceId] }, (old) => removeNodesFromPages(old, [nodeId]));

      return { previousData };
    },
    onError: (_err, _vars, context) => {
      if (context?.previousData) {
        for (const [queryKey, data] of context.previousData) {
          queryClient.setQueryData(queryKey, data);
        }
      }
    },
    onSettled: (_data, _err, { spaceId }) => {
      queryClient.invalidateQueries({ queryKey: ['nodes', spaceId] });
    },
  });
};

export const useInitiateUpload = () => {
  return useMutation({
    mutationFn: ({ spaceId, fileName, size, parentId = null }: { spaceId: number; fileName: string; size: number; parentId?: string | null }) =>
      createNode({ spaceId, name: fileName, size, type: 'FILE' as StorageNodeType, parentId })
    ,
  });
};

export const useCreateNode = () => {
  return useMutation({
    mutationFn: ({
      spaceId,
      name,
      type,
      parentId,
      size,
    }: {
      spaceId: number;
      name: string;
      type: StorageNodeType;
      parentId?: string | null;
      size?: number;
    }) => createNode({ spaceId, name, type, parentId: parentId ?? null, size }),
  });
};

export const useMoveNode = () => {
  return useMutation({
    mutationFn: ({ spaceId, nodeId, parentId }: { spaceId: number; nodeId: string; parentId: string | null }) =>
      moveNode({ spaceId, nodeId, parentId }),
  });
};

export const useUploadUrl = () => {
  return useMutation({
    mutationFn: ({ spaceId, nodeId }: { spaceId: number; nodeId: string }) => getUploadUrl({ spaceId, nodeId }),
  });
};
