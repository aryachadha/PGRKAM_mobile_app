import { useEffect } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import {
  configureNotificationHandler,
  navigateFromNotificationData,
} from '../services/notificationService';

/**
 * Sets up foreground notification handler and deep-link navigation on notification tap
 * (handles both warm background taps and cold app launches).
 */
export function useNotificationSetup() {
  const router = useRouter();

  useEffect(() => {
    configureNotificationHandler();

    if (Platform.OS === 'web') return undefined;

    let mounted = true;
    let subscription = null;

    try {
      Notifications.getLastNotificationResponseAsync?.()
        ?.then((response) => {
          if (!mounted || !response) return;
          const data = response.notification?.request?.content?.data;
          navigateFromNotificationData(data, router);
        })
        ?.catch(() => {});

      subscription = Notifications.addNotificationResponseReceivedListener?.((response) => {
        const data = response?.notification?.request?.content?.data;
        navigateFromNotificationData(data, router);
      });
    } catch {
      // Safe no-op if native notification module isn't ready
    }

    return () => {
      mounted = false;
      subscription?.remove?.();
    };
  }, [router]);
}
