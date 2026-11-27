import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';

/**
 * Semantic status pill with subtle tint and indicator dot.
 */
export function StatusBadge({ label, tone = 'primary', showDot = true, style }) {
  const { colors, fonts, radii } = useTheme();

  const toneMap = {
    primary: { bg: colors.primarySoft, fg: colors.primary },
    secondary: { bg: colors.secondarySoft, fg: colors.secondary },
    accent: { bg: colors.accentSoft, fg: colors.accent },
    success: { bg: colors.successSoft, fg: colors.success },
    warning: { bg: colors.warningSoft, fg: colors.warning },
    error: { bg: colors.errorSoft, fg: colors.error },
    neutral: { bg: colors.surfaceMuted, fg: colors.textSecondary },
  };

  const palette = toneMap[tone] || toneMap.primary;

  return (
    <View style={[styles.badge, { backgroundColor: palette.bg, borderRadius: radii.pill }, style]}>
      {showDot ? <View style={[styles.dot, { backgroundColor: palette.fg }]} /> : null}
      <Text style={[styles.text, { color: palette.fg, fontFamily: fonts.semiBold }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 99,
  },
  text: {
    fontSize: 12,
    lineHeight: 16,
  },
});
