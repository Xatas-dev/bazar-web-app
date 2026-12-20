import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { notificationAxiosInstance } from '@/lib/axios';
import { notify } from '@/lib/notifications';
import type {
  PushLevel,
  PushPreferencesResponse,
  SpacePushLevelRequest,
  SpacePushLevelResponse,
} from '@/types/push';

/**
 * Per-space notification levels from bazar-notification. A space switched off is silent on all
 * of the user's devices; a space with no setting is `all`. The space menu / sheet toggle and the
 * muted marks in the space lists share this one cache entry.
 */
export const PUSH_PREFERENCES_KEY = ['push-preferences'] as const;

const getPreferences = async (): Promise<PushPreferencesResponse> => {
  // Background data: if the service is down, the switches and muted marks simply don't show
  const { data } = await notificationAxiosInstance.get<PushPreferencesResponse>('/v1/preferences', {
    skipErrorToast: true,
  });
  return data;
};

const putSpaceLevel = async ({ spaceId, level }: { spaceId: number; level: PushLevel }) => {
  const body: SpacePushLevelRequest = { level };
  const { data } = await notificationAxiosInstance.put<SpacePushLevelResponse>(
    `/v1/preferences/spaces/${spaceId}`,
    body,
    { skipErrorToast: true },
  );
  return data;
};

export const usePushPreferences = (enabled = true) =>
  useQuery({
    queryKey: PUSH_PREFERENCES_KEY,
    queryFn: getPreferences,
    enabled,
  });

/** Ids of spaces switched off; empty until the preferences load */
export const useMutedSpaceIds = (): Set<number> => {
  const { data } = usePushPreferences();
  return useMemo(
    () => new Set((data?.spaces ?? []).filter((entry) => entry.level === 'none').map((entry) => entry.spaceId)),
    [data],
  );
};

/** Whether a space notifies you, or undefined while unknown (then the toggle stays hidden) */
export const useSpacePushOn = (spaceId: number): boolean | undefined => {
  const { data, isSuccess } = usePushPreferences();
  if (!isSuccess) return undefined;
  return data.spaces.find((entry) => entry.spaceId === spaceId)?.level !== 'none';
};

const withLevel = (data: PushPreferencesResponse | undefined, spaceId: number, level: PushLevel): PushPreferencesResponse => {
  const spaces = data?.spaces ?? [];
  const known = spaces.some((entry) => entry.spaceId === spaceId);
  return {
    spaces: known
      ? spaces.map((entry) => (entry.spaceId === spaceId ? { ...entry, level } : entry))
      : [...spaces, { spaceId, level }].sort((a, b) => a.spaceId - b.spaceId),
  };
};

/** Turn a space's notifications on or off; the switch flips at once and rolls back on failure */
export const useSetSpacePushLevel = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: putSpaceLevel,
    onMutate: async ({ spaceId, level }) => {
      await queryClient.cancelQueries({ queryKey: PUSH_PREFERENCES_KEY });
      const previous = queryClient.getQueryData<PushPreferencesResponse>(PUSH_PREFERENCES_KEY);
      queryClient.setQueryData<PushPreferencesResponse>(PUSH_PREFERENCES_KEY, (data) => withLevel(data, spaceId, level));
      return { previous };
    },
    onError: (_error, _variables, context) => {
      queryClient.setQueryData(PUSH_PREFERENCES_KEY, context?.previous);
      notify.error.generic('Не удалось изменить уведомления спейса. Попробуйте ещё раз.');
    },
    onSuccess: (saved, { spaceId }) => {
      // The switch already shows the result; no toast
      queryClient.setQueryData<PushPreferencesResponse>(PUSH_PREFERENCES_KEY, (data) => withLevel(data, spaceId, saved.level));
    },
  });
};
