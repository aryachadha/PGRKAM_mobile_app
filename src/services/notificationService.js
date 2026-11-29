import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { supabase, isSupabaseConfigured } from './supabaseClient';
import { useNotificationStore } from '../store/notificationStore';

function parseMinutes(hhmm) {
  const [h, m] = (hhmm || '00:00').split(':').map((v) => Number(v) || 0);
  return h * 60 + m;
}

/**
 * Checks if `date` falls inside [startHHMM, endHHMM], including overnight windows (e.g. 22:00 -> 07:00).
 */
export function isWithinQuietHours(date = new Date(), startHHMM = '22:00', endHHMM = '07:00') {
  if (!startHHMM || !endHHMM || startHHMM === endHHMM) return false;
  const nowMins = date.getHours() * 60 + date.getMinutes();
  const startMins = parseMinutes(startHHMM);
  const endMins = parseMinutes(endHHMM);

  if (startMins < endMins) {
    return nowMins >= startMins && nowMins < endMins;
  }
  // Overnight quiet hours (e.g., 22:00 to 07:00)
  return nowMins >= startMins || nowMins < endMins;
}

/**
 * Configures foreground notification behavior:
 * Suppresses redundant banners if the user is already viewing the target entity.
 */
export function configureNotificationHandler() {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async (notification) => {
        const data = notification?.request?.content?.data || {};
        const activeScreen = useNotificationStore.getState().activeScreen;
        const targetEntity = data.jobId || data.peerId || null;
        const isViewingSameContent =
          Boolean(targetEntity) && activeScreen?.entityId === targetEntity;

        return {
          shouldShowBanner: !isViewingSameContent,
          shouldShowList: !isViewingSameContent,
          shouldPlaySound: !isViewingSameContent,
          shouldSetBadge: false,
        };
      },
    });
  } catch {
    // Safe fallback in unsupported environments
  }
}

/**
 * Requests OS notification permission and prepares Expo Push token when supported.
 * Documents Expo Go limitation cleanly without throwing.
 */
export async function requestNotificationPermissions() {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'GeoCareer AR Alerts',
        importance: 3, // AndroidImportance.DEFAULT
      });
    }

    const existing = await Notifications.getPermissionsAsync();
    let finalStatus = existing.status;
    let canAskAgain = existing.canAskAgain ?? true;

    if (finalStatus !== 'granted') {
      const requested = await Notifications.requestPermissionsAsync();
      finalStatus = requested.status;
      canAskAgain = requested.canAskAgain ?? true;
    }

    if (finalStatus !== 'granted') {
      useNotificationStore.getState().setPermissionStatus('denied');
      return {
        granted: false,
        status: finalStatus,
        canAskAgain,
        pushToken: null,
        note: 'Notification permission was denied. Enable notifications in settings to receive nearby job alerts.',
      };
    }

    let pushToken = null;
    let note = 'Local notifications enabled in Expo Go.';
    const isExpoGo = Constants.appOwnership === 'expo';

    if (Device.isDevice && !isExpoGo) {
      try {
        const projectId =
          Constants?.expoConfig?.extra?.eas?.projectId || Constants?.easConfig?.projectId;
        if (projectId) {
          const tokenRes = await Notifications.getExpoPushTokenAsync({ projectId });
          pushToken = tokenRes.data;
          note = 'Remote Expo Push + local notifications enabled.';
        }
      } catch {
        note = 'Local notifications enabled (remote push requires EAS projectId).';
      }
    } else if (isExpoGo) {
      note =
        'Local notifications enabled. Remote push tokens on Android SDK 53+ require a Development Build.';
    }

    useNotificationStore.getState().setPermissionStatus('granted', pushToken);
    return {
      granted: true,
      status: 'granted',
      canAskAgain,
      pushToken,
      note,
    };
  } catch {
    return {
      granted: false,
      status: 'denied',
      canAskAgain: true,
      pushToken: null,
      note: 'Unable to initialize device notifications.',
    };
  }
}

/**
 * Schedules a local alert with active-screen suppression, quiet hours, frequency cap,
 * and daily dedupe enforcement.
 */
export async function dispatchLocalNotification({
  title,
  body,
  category = 'job',
  data = {},
  dedupeKey = null,
  bypassQuietHours = false,
  userId = null,
  now = new Date(),
}) {
  const store = useNotificationStore.getState();

  if (!store.enabledCategories.includes(category)) {
    return { sent: false, reason: 'category_disabled' };
  }

  const targetEntity = data.jobId || data.peerId || null;
  if (targetEntity && store.activeScreen?.entityId === targetEntity) {
    return { sent: false, reason: 'suppressed_active_screen' };
  }

  if (dedupeKey && store.hasDispatchedKeyToday(dedupeKey)) {
    return { sent: false, reason: 'duplicate_suppressed' };
  }

  if (!bypassQuietHours && store.getDispatchedCountToday() >= store.maxDailyFrequency) {
    return { sent: false, reason: 'frequency_cap_reached' };
  }

  if (!bypassQuietHours && isWithinQuietHours(now, store.quietHoursStart, store.quietHoursEnd)) {
    return { sent: false, reason: 'quiet_hours' };
  }

  const item = {
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title,
    body,
    category,
    data: { ...data, category },
    is_read: false,
    created_at: now.toISOString(),
  };

  store.recordNotification(item, dedupeKey);

  if (Platform.OS !== 'web') {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data: item.data,
          sound: true,
        },
        trigger: null,
      });
    } catch {
      // Inbox entry remains persisted even if OS notification scheduling fails
    }
  }

  if (isSupabaseConfigured && supabase && userId) {
    supabase
      .from('notifications')
      .insert({
        user_id: userId,
        category,
        title,
        body,
        metadata: item.data,
      })
      .then(() => {})
      .catch(() => {});
  }

  return { sent: true, item };
}

/**
 * Evaluates nearby opportunities within the user's preferred radius and schedules
 * a non-duplicate local alert for the highest-priority nearby match or deadline reminder.
 */
export async function triggerNearbyOpportunityAlerts({
  opportunities = [],
  savedIds = [],
  userId = null,
  bypassQuietHours = false,
}) {
  const store = useNotificationStore.getState();
  const withinRadius = opportunities.filter(
    (item) => typeof item.distanceKm === 'number' && item.distanceKm <= store.radiusKm
  );

  // Check saved job deadline reminders first
  const savedDueSoon = opportunities.find((item) => savedIds.includes(item.id) && item.deadline_at);
  if (savedDueSoon && store.enabledCategories.includes('reminder')) {
    const res = await dispatchLocalNotification({
      title: `Deadline Reminder: ${savedDueSoon.title}`,
      body: `${savedDueSoon.company} • Saved opportunity closing soon.`,
      category: 'reminder',
      data: { targetRoute: `/(candidate)/job/${savedDueSoon.id}`, jobId: savedDueSoon.id },
      dedupeKey: `reminder:${savedDueSoon.id}`,
      bypassQuietHours,
      userId,
    });
    if (res.sent) return res;
  }

  // Next, pick best matching nearby opportunity whose category is enabled
  const candidate = withinRadius.find((item) =>
    store.enabledCategories.includes(item.category || 'job')
  );
  if (!candidate) {
    return { sent: false, reason: 'no_new_nearby_matches' };
  }

  return dispatchLocalNotification({
    title: `Nearby ${candidate.category === 'skill' ? 'Skill Program' : candidate.category === 'counselling' ? 'Counselling' : candidate.category === 'gig' ? 'Gig' : 'Job'}: ${candidate.title}`,
    body: `${candidate.company} • ${candidate.distanceKm.toFixed(1)} km away (${candidate.matchPercentage ?? 80}% match)`,
    category: candidate.category || 'job',
    data: { targetRoute: `/(candidate)/job/${candidate.id}`, jobId: candidate.id },
    dedupeKey: `${candidate.category}:${candidate.id}`,
    bypassQuietHours,
    userId,
  });
}

/**
 * Deep-link router for notification taps (both warm foreground/background & cold launch).
 */
export function navigateFromNotificationData(data, router) {
  if (!data || !router) return false;

  if (data.jobId) {
    router.push(`/(candidate)/job/${data.jobId}`);
    return true;
  }
  if (data.peerId) {
    router.push({
      pathname: `/chat/${data.peerId}`,
      params: { name: data.peerName || 'Message', jobId: data.relatedJobId || '' },
    });
    return true;
  }
  if (data.targetRoute) {
    router.push(data.targetRoute);
    return true;
  }
  return false;
}

export async function syncNotificationPreferencesToSupabase(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) return;
  const store = useNotificationStore.getState();

  await Promise.all([
    supabase.from('notification_preferences').upsert({
      user_id: userId,
      enabled_categories: store.enabledCategories,
      max_daily_frequency: store.maxDailyFrequency,
      radius_km: store.radiusKm,
      quiet_hours_start: `${store.quietHoursStart}:00`,
      quiet_hours_end: `${store.quietHoursEnd}:00`,
      expo_push_token: store.pushToken,
    }),
    supabase.from('user_preferences').upsert({
      user_id: userId,
      preferred_categories: store.preferredJobCategories,
      preferred_radius_km: store.radiusKm,
    }),
  ]);
}
