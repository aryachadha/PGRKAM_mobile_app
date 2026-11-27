import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme';
import { triggerSelectionHaptic } from '../utils/haptics';

/**
 * Compact skill tag supporting static display, interactive selection, and match state.
 */
export function SkillChip({ label, selected = false, matched = false, onPress, onRemove, style }) {
  const { colors, fonts, radii } = useTheme();

  const handlePress = () => {
    if (!onPress) return;
    triggerSelectionHaptic();
    onPress();
  };

  const inner = (
    <View style={styles.row}>
      {matched ? (
        <Ionicons
          name="checkmark-circle"
          size={14}
          color={selected ? colors.textInverse : colors.success}
        />
      ) : null}
      <Text
        style={[
          styles.label,
          {
            fontFamily: fonts.medium,
            color: selected ? colors.textInverse : matched ? colors.success : colors.textPrimary,
          },
        ]}
      >
        {label}
      </Text>
      {onRemove ? (
        <Pressable onPress={onRemove} hitSlop={8}>
          <Ionicons
            name="close"
            size={14}
            color={selected ? colors.textInverse : colors.textSecondary}
          />
        </Pressable>
      ) : null}
    </View>
  );

  if (selected) {
    return (
      <Pressable onPress={handlePress} disabled={!onPress} style={[styles.wrap, style]}>
        <LinearGradient
          colors={colors.gradients.primary}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.chip, { borderRadius: radii.pill }]}
        >
          {inner}
        </LinearGradient>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={handlePress}
      disabled={!onPress}
      style={[
        styles.wrap,
        styles.chip,
        {
          borderRadius: radii.pill,
          backgroundColor: matched ? colors.successSoft : colors.surfaceMuted,
          borderWidth: 1,
          borderColor: matched ? colors.success : colors.border,
        },
        style,
      ]}
    >
      {inner}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignSelf: 'flex-start',
  },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  label: {
    fontSize: 12,
    lineHeight: 16,
  },
});
