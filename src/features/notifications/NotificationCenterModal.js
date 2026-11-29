import React, { useMemo, useState } from 'react';
import { FlatList, Linking, Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { useAuthStore } from '../../store/authStore';
import {
  DEFAULT_RECOMMENDATION_WEIGHTS,
  useNotificationStore,
} from '../../store/notificationStore';
import {
  navigateFromNotificationData,
  requestNotificationPermissions,
  syncNotificationPreferencesToSupabase,
  triggerNearbyOpportunityAlerts,
} from '../../services/notificationService';
import { formatShortDate } from '../../utils/formatters';
import {
  AppButton,
  AppCard,
  EmptyState,
  NotificationCard,
  SkillChip,
  StatusBadge,
} from '../../components';

const CATEGORY_LABELS = [
  { id: 'job', label: 'Nearby Jobs' },
  { id: 'gig', label: 'Gig Work' },
  { id: 'skill', label: 'Skill Programs' },
  { id: 'counselling', label: 'Foreign Counselling' },
  { id: 'application', label: 'Applications' },
  { id: 'employer', label: 'Employer Messages' },
  { id: 'reminder', label: 'Deadline Reminders' },
];

const JOB_CATEGORY_PREFS = [
  { id: 'job', label: 'Jobs' },
  { id: 'gig', label: 'Gigs' },
  { id: 'skill', label: 'Skill Programs' },
  { id: 'counselling', label: 'Counselling' },
];

const RADIUS_CHOICES = [5, 10, 15, 25, 50];
const FREQUENCY_CHOICES = [2, 5, 10, 20];
const QUIET_PRESETS = [
  { label: '22:00 - 07:00', start: '22:00', end: '07:00' },
  { label: '21:00 - 08:00', start: '21:00', end: '08:00' },
  { label: '23:00 - 06:00', start: '23:00', end: '06:00' },
  { label: 'Off', start: '00:00', end: '00:00' },
];

const WEIGHT_PRESETS = [
  { label: 'Balanced (Default)', weights: DEFAULT_RECOMMENDATION_WEIGHTS },
  {
    label: 'Skills First (55%)',
    weights: {
      skill: 0.55,
      location: 0.15,
      experience: 0.12,
      education: 0.08,
      salary: 0.05,
      category: 0.05,
    },
  },
  {
    label: 'Nearby First (40%)',
    weights: {
      skill: 0.25,
      location: 0.4,
      experience: 0.12,
      education: 0.08,
      salary: 0.1,
      category: 0.05,
    },
  },
];

export function NotificationCenterModal({
  visible,
  onClose,
  remoteNotifications = [],
  opportunities = [],
  savedIds = [],
}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, typography } = useTheme();
  const user = useAuthStore((state) => state.user);

  const [tab, setTab] = useState('inbox'); // 'inbox' | 'preferences'
  const [statusMessage, setStatusMessage] = useState('');
  const [canOpenSettings, setCanOpenSettings] = useState(false);

  const inbox = useNotificationStore((state) => state.inbox);
  const permissionStatus = useNotificationStore((state) => state.permissionStatus);
  const enabledCategories = useNotificationStore((state) => state.enabledCategories);
  const preferredJobCategories = useNotificationStore((state) => state.preferredJobCategories);
  const maxDailyFrequency = useNotificationStore((state) => state.maxDailyFrequency);
  const radiusKm = useNotificationStore((state) => state.radiusKm);
  const quietHoursStart = useNotificationStore((state) => state.quietHoursStart);
  const quietHoursEnd = useNotificationStore((state) => state.quietHoursEnd);
  const recommendationWeights = useNotificationStore((state) => state.recommendationWeights);

  const toggleCategory = useNotificationStore((state) => state.toggleCategory);
  const togglePreferredJobCategory = useNotificationStore(
    (state) => state.togglePreferredJobCategory
  );
  const updatePreferences = useNotificationStore((state) => state.updatePreferences);
  const setRecommendationWeights = useNotificationStore((state) => state.setRecommendationWeights);
  const markAsRead = useNotificationStore((state) => state.markAsRead);
  const markAllRead = useNotificationStore((state) => state.markAllRead);

  const combinedInbox = useMemo(() => {
    const map = new Map();
    [...inbox, ...remoteNotifications].forEach((n) => {
      if (!map.has(n.id)) map.set(n.id, n);
    });
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
    );
  }, [inbox, remoteNotifications]);

  const handleEnableNotifications = async () => {
    const res = await requestNotificationPermissions();
    setStatusMessage(res.note);
    setCanOpenSettings(!res.granted && res.canAskAgain === false);
  };

  const handleCheckNearbyAlerts = async () => {
    if (permissionStatus === 'undetermined') {
      await handleEnableNotifications();
    }
    const res = await triggerNearbyOpportunityAlerts({
      opportunities,
      savedIds,
      userId: user?.id,
      bypassQuietHours: true,
    });
    if (res.sent) {
      setStatusMessage(`Dispatched: ${res.item.title}`);
    } else {
      setStatusMessage(`Alert skipped (${res.reason.replace(/_/g, ' ')})`);
    }
  };

  const handleTapNotification = (item) => {
    markAsRead(item.id);
    onClose();
    navigateFromNotificationData(item.data || item.metadata || {}, router);
  };

  const handleSavePrefs = async () => {
    try {
      await syncNotificationPreferencesToSupabase(user?.id);
      setStatusMessage('Preferences saved.');
    } catch {
      setStatusMessage('Saved locally on device.');
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View
        style={[
          styles.root,
          { backgroundColor: colors.background, paddingTop: Math.max(insets.top, 16) },
        ]}
      >
        <View style={styles.header}>
          <Text style={[typography.h2, { color: colors.textPrimary }]}>Notifications</Text>
          <AppButton title="Close" size="sm" variant="outline" onPress={onClose} />
        </View>

        <View style={styles.tabRow}>
          <SkillChip
            label={`Inbox (${combinedInbox.length})`}
            selected={tab === 'inbox'}
            onPress={() => setTab('inbox')}
          />
          <SkillChip
            label="Preferences & Weights"
            selected={tab === 'preferences'}
            onPress={() => setTab('preferences')}
          />
        </View>

        {tab === 'inbox' ? (
          <FlatList
            data={combinedInbox}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            ListHeaderComponent={
              <AppCard>
                <View style={styles.permTop}>
                  <StatusBadge
                    label={
                      permissionStatus === 'granted'
                        ? 'Notifications Active'
                        : permissionStatus === 'denied'
                          ? 'Permission Denied'
                          : 'Setup Notifications'
                    }
                    tone={
                      permissionStatus === 'granted'
                        ? 'success'
                        : permissionStatus === 'denied'
                          ? 'warning'
                          : 'primary'
                    }
                  />
                  {combinedInbox.some((n) => !n.is_read) ? (
                    <AppButton
                      title="Mark All Read"
                      size="sm"
                      variant="ghost"
                      onPress={markAllRead}
                    />
                  ) : null}
                </View>

                <Text
                  style={[typography.caption, styles.expoNote, { color: colors.textSecondary }]}
                >
                  Local alerts work directly in Expo Go. Remote push notifications on Android SDK
                  53+ use an Expo Development Build.
                </Text>

                {statusMessage ? (
                  <Text style={[typography.caption, styles.statusMsg, { color: colors.primary }]}>
                    {statusMessage}
                  </Text>
                ) : null}

                <View style={styles.actionRow}>
                  {permissionStatus !== 'granted' ? (
                    <AppButton
                      title="Enable Alerts"
                      size="sm"
                      variant="secondary"
                      onPress={handleEnableNotifications}
                      style={styles.flexBtn}
                    />
                  ) : null}
                  {canOpenSettings ? (
                    <AppButton
                      title="Open Settings"
                      size="sm"
                      variant="outline"
                      onPress={() => Linking.openSettings()}
                      style={styles.flexBtn}
                    />
                  ) : null}
                  <AppButton
                    title="Check Nearby Alerts"
                    size="sm"
                    onPress={handleCheckNearbyAlerts}
                    style={styles.flexBtn}
                  />
                </View>
              </AppCard>
            }
            ListEmptyComponent={
              <EmptyState
                icon="notifications-off-outline"
                title="No notifications yet"
                description="Tap Check Nearby Alerts above to test local notifications and deep-link navigation."
              />
            }
            renderItem={({ item }) => (
              <NotificationCard
                title={item.title}
                message={item.body}
                category={item.category}
                unread={!item.is_read}
                timestamp={formatShortDate(item.created_at) || 'Now'}
                onPress={() => handleTapNotification(item)}
              />
            )}
          />
        ) : (
          <ScrollView contentContainerStyle={styles.prefScroll}>
            <AppCard>
              <Text style={[typography.h3, styles.prefTitle, { color: colors.textPrimary }]}>
                Notification Categories
              </Text>
              <View style={styles.chipsWrap}>
                {CATEGORY_LABELS.map((cat) => (
                  <SkillChip
                    key={cat.id}
                    label={cat.label}
                    selected={enabledCategories.includes(cat.id)}
                    onPress={() => toggleCategory(cat.id)}
                  />
                ))}
              </View>

              <Text style={[typography.caption, styles.subLabel, { color: colors.textSecondary }]}>
                ALERT GEOGRAPHICAL RADIUS
              </Text>
              <View style={styles.chipsWrap}>
                {RADIUS_CHOICES.map((r) => (
                  <SkillChip
                    key={r}
                    label={`${r} km`}
                    selected={radiusKm === r}
                    onPress={() => updatePreferences({ radiusKm: r })}
                  />
                ))}
              </View>

              <Text style={[typography.caption, styles.subLabel, { color: colors.textSecondary }]}>
                MAX DAILY NOTIFICATIONS
              </Text>
              <View style={styles.chipsWrap}>
                {FREQUENCY_CHOICES.map((f) => (
                  <SkillChip
                    key={f}
                    label={`${f}/day`}
                    selected={maxDailyFrequency === f}
                    onPress={() => updatePreferences({ maxDailyFrequency: f })}
                  />
                ))}
              </View>

              <Text style={[typography.caption, styles.subLabel, { color: colors.textSecondary }]}>
                QUIET HOURS
              </Text>
              <View style={styles.chipsWrap}>
                {QUIET_PRESETS.map((q) => (
                  <SkillChip
                    key={q.label}
                    label={q.label}
                    selected={quietHoursStart === q.start && quietHoursEnd === q.end}
                    onPress={() =>
                      updatePreferences({ quietHoursStart: q.start, quietHoursEnd: q.end })
                    }
                  />
                ))}
              </View>
            </AppCard>

            <AppCard>
              <Text style={[typography.h3, styles.prefTitle, { color: colors.textPrimary }]}>
                Personalization Preferences
              </Text>
              <Text style={[typography.caption, styles.subLabel, { color: colors.textSecondary }]}>
                PREFERRED OPPORTUNITY TYPES
              </Text>
              <View style={styles.chipsWrap}>
                {JOB_CATEGORY_PREFS.map((cat) => (
                  <SkillChip
                    key={cat.id}
                    label={cat.label}
                    selected={preferredJobCategories.includes(cat.id)}
                    onPress={() => togglePreferredJobCategory(cat.id)}
                  />
                ))}
              </View>

              <Text style={[typography.caption, styles.subLabel, { color: colors.textSecondary }]}>
                SCORING WEIGHT PROFILE (RULE-BASED)
              </Text>
              <View style={styles.chipsWrap}>
                {WEIGHT_PRESETS.map((preset) => (
                  <SkillChip
                    key={preset.label}
                    label={preset.label}
                    selected={recommendationWeights.skill === preset.weights.skill}
                    onPress={() => setRecommendationWeights(preset.weights)}
                  />
                ))}
              </View>
            </AppCard>

            {statusMessage ? (
              <Text style={[typography.caption, styles.centerText, { color: colors.success }]}>
                {statusMessage}
              </Text>
            ) : null}

            <AppButton title="Save Notification Preferences" onPress={handleSavePrefs} fullWidth />
          </ScrollView>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 16 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 10,
  },
  tabRow: { flexDirection: 'row', gap: 8, paddingBottom: 12 },
  listContent: { gap: 12, paddingBottom: 32 },
  permTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  expoNote: { marginTop: 8 },
  statusMsg: { marginTop: 6 },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  flexBtn: { flex: 1, minWidth: 130 },
  prefScroll: { gap: 14, paddingBottom: 40 },
  prefTitle: { marginBottom: 4 },
  subLabel: { marginTop: 14, marginBottom: 8 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  centerText: { textAlign: 'center' },
});
