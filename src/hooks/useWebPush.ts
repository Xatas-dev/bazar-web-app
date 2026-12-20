import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  dropPushWithoutSession,
  registerServiceWorker,
  setPushNavigator,
  syncPushOnLaunch,
} from '@/services/pushService';

/**
 * Push housekeeping for every launch (RootLayout). Never asks for permission:
 * that only happens from a click (the account switch, the home card, the sign-in popup).
 *
 * @param userId the signed-in user, once known
 * @param signedOut the session check came back 401
 */
export const useWebPush = (userId: string | undefined, signedOut: boolean) => {
  const navigate = useNavigate();

  useEffect(() => {
    void registerServiceWorker();
  }, []);

  // Notification clicks route inside the open app instead of reloading it
  useEffect(() => {
    setPushNavigator((url) => navigate(url));
    return () => setPushNavigator(null);
  }, [navigate]);

  useEffect(() => {
    if (userId) void syncPushOnLaunch(userId);
  }, [userId]);

  useEffect(() => {
    if (signedOut) void dropPushWithoutSession();
  }, [signedOut]);
};
