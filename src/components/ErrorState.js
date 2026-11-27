import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { AppButton } from './AppButton';

/**
 * Actionable error state with retry callback.
 */
export function ErrorState({
  title = 'Something went wrong',
  message = 'Unable to load data right now. Please check your connection and try again.',
  onRetry,
  retryLabel = 'Try Again',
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
        style={[styles.iconWrap, { backgroundColor: colors.errorSoft, borderRadius: radii.pill }]}
      >
        <Ionicons name="alert-circle-outline" size={28} color={colors.error} />
      </View>
      <Text style={[typography.h3, styles.title, { color: colors.textPrimary }]}>{title}</Text>
      <Text style={[typography.bodySmall, styles.message, { color: colors.textSecondary }]}>
        {message}
      </Text>
      {onRetry ? (
        <AppButton title={retryLabel} onPress={onRetry} size="sm" style={styles.button} />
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
  iconWrap: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    textAlign: 'center',
    marginBottom: 6,
  },
  message: {
    textAlign: 'center',
    maxWidth: 290,
  },
  button: {
    marginTop: 16,
  },
});
