import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { AppButton } from './AppButton';

/**
 * Reusable empty state presentation with optional action CTA.
 */
export function EmptyState({
  icon = 'compass-outline',
  title = 'Nothing here yet',
  description = 'Check back later or adjust your filters to discover new opportunities.',
  actionLabel,
  onAction,
  style,
}) {
  const { colors, typography, radii } = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: radii.lg,
        },
        style,
      ]}
    >
      <View
        style={[
          styles.iconCircle,
          { backgroundColor: colors.primarySoft, borderRadius: radii.pill },
        ]}
      >
        <Ionicons name={icon} size={28} color={colors.primary} />
      </View>
      <Text style={[typography.h3, styles.title, { color: colors.textPrimary }]}>{title}</Text>
      <Text style={[typography.bodySmall, styles.desc, { color: colors.textSecondary }]}>
        {description}
      </Text>
      {actionLabel && onAction ? (
        <AppButton
          title={actionLabel}
          onPress={onAction}
          size="sm"
          variant="secondary"
          style={styles.button}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    textAlign: 'center',
    marginBottom: 6,
  },
  desc: {
    textAlign: 'center',
    maxWidth: 280,
  },
  button: {
    marginTop: 16,
  },
});
