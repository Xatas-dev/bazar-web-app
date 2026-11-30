import { useCallback, useState } from 'react';
import { isAxiosError } from 'axios';
import { useQueryClient } from '@tanstack/react-query';
import { notify } from '@/lib/notifications';
import { getFileStatus, useInitiateUpload, useUploadUrl } from '@/hooks/useStorage';
import type { V1ErrorDetail } from '@/types/storage';

type PollResult = { status: 'UPLOADED' } | { status: 'ERROR'; errors?: V1ErrorDetail[] } | { status: 'TIMEOUT' };

/** The storage service processes a file after the PUT; wait until it reports a final status */
const pollFileStatus = async (spaceId: number, nodeId: string): Promise<PollResult> => {
  const interval = 2000;
  const maxAttempts = 60;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const res = await getFileStatus({ spaceId, nodeId });
      if (res?.status === 'UPLOADED') return { status: 'UPLOADED' };
      if (res?.status === 'ERROR') return { status: 'ERROR', errors: res?.errors };
    } catch {
      // ignore transient errors while polling
    }
    await new Promise((resolve) => setTimeout(resolve, interval));
  }

  return { status: 'TIMEOUT' };
};

const showErrors = (errors: V1ErrorDetail[] | undefined, fallback: string) => {
  if (errors && errors.length > 0) errors.forEach((error) => notify.error.generic(error.description));
  else notify.error.generic(fallback);
};

/**
 * Uploads files into a folder one after another: create the node → get a pre-signed URL → PUT the
 * file → poll until processed. `progress` is «2 из 3» while a batch runs.
 */
export function useStorageUpload(spaceId: number, parentId: string | null) {
  const queryClient = useQueryClient();
  const { mutateAsync: initiateUpload } = useInitiateUpload();
  const { mutateAsync: getUploadUrl } = useUploadUrl();
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);

  const uploadOne = useCallback(
    async (file: File): Promise<boolean> => {
      try {
        const created = await initiateUpload({ spaceId, fileName: file.name, size: file.size, parentId });
        if (created.errors && created.errors.length > 0) {
          showErrors(created.errors, 'Не удалось загрузить файл.');
          return false;
        }

        const { uploadUrl } = await getUploadUrl({ spaceId, nodeId: created.nodeId });
        const putRes = await fetch(uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': file.type || 'application/octet-stream' },
          body: file,
        });
        if (!putRes.ok) {
          notify.error.generic(`Не удалось загрузить «${file.name}». Попробуйте снова.`);
          return false;
        }

        const result = await pollFileStatus(spaceId, created.nodeId);
        if (result.status === 'UPLOADED') return true;
        if (result.status === 'ERROR') showErrors(result.errors, `Не удалось обработать «${file.name}».`);
        else notify.error.timeout();
        return false;
      } catch (err) {
        // 403 and server errors already got a toast from the axios interceptor
        if (isAxiosError(err)) {
          const data: unknown = err.response?.data;
          if (err.response?.status === 400 && Array.isArray(data)) {
            showErrors(data as V1ErrorDetail[], 'Не удалось загрузить файл.');
          }
        } else {
          notify.error.generic(`Не удалось загрузить «${file.name}». Попробуйте снова.`);
        }
        return false;
      }
    },
    [getUploadUrl, initiateUpload, parentId, spaceId]
  );

  const upload = useCallback(
    async (files: File[] | FileList) => {
      const list = Array.from(files);
      if (list.length === 0) return;
      setProgress({ done: 0, total: list.length });
      let anyUploaded = false;
      for (let i = 0; i < list.length; i++) {
        if (await uploadOne(list[i])) anyUploaded = true;
        setProgress({ done: i + 1, total: list.length });
      }
      setProgress(null);
      if (anyUploaded) await queryClient.invalidateQueries({ queryKey: ['nodes', spaceId] });
    },
    [queryClient, spaceId, uploadOne]
  );

  return { upload, isUploading: progress !== null, progress };
}
