import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { AppCard } from './AppCard';

const CATEGORY_ICONS = {
  job: 'briefcase-outline',
  gig: 'flash-outline',
  skill: 'school-outline',
  counselling: 'globe-outline',
  application: 'document-text-outline',
};

/**
 * Notification inbox item card.
 */
export function NotificationCard({
  title,
  message,
  timestamp,
  category = 'job',
  unread = false,
  onPress,
  style,
}) {
  const { colors, typography, radii } = useTheme();
  const iconName = CATEGORY_ICONS[category] || 'notifications-outline';

  return (
    <AppCard onPress={onPress} highlighted={unread} style={style}>
      <View style={styles.row}>
        <View
          style={[
            styles.iconCircle,
            {
              backgroundColor: unread ? colors.primarySoft : colors.surfaceMuted,
              borderRadius: radii.md,
            },
          ]}
        >
          <Ionicons
            name={iconName}
            size={20}
            color={unread ? colors.primary : colors.textSecondary}
          />
        </View>

        <View style={styles.content}>
          <View style={styles.titleRow}>
            <Text
              numberOfLines={1}
              style={[typography.bodyMedium, styles.title, { color: colors.textPrimary }]}
            >
              {title}
            </Text>
            {unread ? <View style={[styles.dot, { backgroundColor: colors.primary }]} /> : null}
          </View>
          <Text numberOfLines={2} style={[typography.bodySmall, { color: colors.textSecondary }]}>
            {message}
          </Text>
          {timestamp ? (
            <Text style={[typography.caption, styles.time, { color: colors.textMuted }]}>
              {timestamp}
            </Text>
          ) : null}
        </View>
      </View>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  iconCircle: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    gap: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    flex: 1,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 99,
  },
  time: {
    marginTop: 2,
  },
});
