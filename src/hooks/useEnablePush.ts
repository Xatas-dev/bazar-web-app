import { useCallback } from 'react';
import { toast } from '@/hooks/use-toast';
import { notify } from '@/lib/notifications';
import { enablePush } from '@/services/pushService';

/**
 * Turning push on from any screen (account switch, home card, sign-in popup). Must run straight
 * from the click. A refusal needs no toast: the card turns into «Браузер запретил уведомления».
 */
export function useEnablePush() {
  return useCallback(async (userId: string) => {
    const result = await enablePush(userId);
    if (result === 'on') {
      toast({ title: 'Уведомления включены', description: 'Они будут приходить на это устройство.' });
    } else if (result === 'failed') {
      notify.error.generic('Не удалось включить уведомления. Попробуйте ещё раз.');
    }
    return result;
  }, []);
}
