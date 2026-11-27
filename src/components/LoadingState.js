import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';

/**
 * Consistent loading indicator with optional message.
 */
export function LoadingState({ message = 'Loading GeoCareer AR...', style }) {
  const { colors, typography, radii } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }, style]}>
      <View
        style={[
          styles.pill,
          { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radii.lg },
        ]}
      >
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[typography.bodyMedium, styles.text, { color: colors.textSecondary }]}>
          {message}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  pill: {
    paddingVertical: 24,
    paddingHorizontal: 28,
    borderWidth: 1,
    alignItems: 'center',
    gap: 12,
  },
  text: {
    textAlign: 'center',
  },
});
