import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { useThemeStore } from '../store/themeStore';
import { triggerSelectionHaptic } from '../utils/haptics';

/**
 * Consistent screen header with optional back navigation, theme switch, and custom right actions.
 */
export function AppHeader({
  title,
  subtitle,
  onBack,
  showThemeToggle = false,
  rightAction = null,
  leftSlot = null,
  style,
}) {
  const insets = useSafeAreaInsets();
  const { colors, typography, isDark, radii } = useTheme();
  const toggleTheme = useThemeStore((state) => state.toggleTheme);

  const handleThemeToggle = () => {
    triggerSelectionHaptic();
    toggleTheme();
  };

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: Math.max(insets.top, 12) + 6,
          backgroundColor: colors.background,
          borderBottomColor: colors.border,
        },
        style,
      ]}
    >
      <View style={styles.row}>
        <View style={styles.leftGroup}>
          {onBack ? (
            <Pressable
              onPress={onBack}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              style={[
                styles.iconBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radii.md,
                },
              ]}
            >
              <Ionicons name="chevron-back" size={20} color={colors.textPrimary} />
            </Pressable>
          ) : leftSlot ? (
            <View style={styles.leftCustom}>{leftSlot}</View>
          ) : null}

          <View style={styles.titleBlock}>
            <Text numberOfLines={1} style={[typography.h2, { color: colors.textPrimary }]}>
              {title}
            </Text>
            {subtitle ? (
              <Text
                numberOfLines={1}
                style={[typography.bodySmall, { color: colors.textSecondary }]}
              >
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.rightGroup}>
          {showThemeToggle ? (
            <Pressable
              onPress={handleThemeToggle}
              accessibilityRole="button"
              accessibilityLabel="Toggle color theme"
              style={[
                styles.iconBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radii.md,
                },
              ]}
            >
              <Ionicons
                name={isDark ? 'sunny-outline' : 'moon-outline'}
                size={19}
                color={colors.textPrimary}
              />
            </Pressable>
          ) : null}
          {rightAction}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  leftGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  leftCustom: {
    marginRight: 2,
  },
  titleBlock: {
    flex: 1,
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
