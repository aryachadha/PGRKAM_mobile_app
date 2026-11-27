import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';

/**
 * Reusable elevated surface container supporting optional press interaction.
 */
export function AppCard({
  children,
  onPress,
  style,
  padding = 16,
  elevated = true,
  highlighted = false,
}) {
  const { colors, radii, shadows } = useTheme();

  const cardStyles = [
    styles.card,
    {
      backgroundColor: elevated ? colors.surfaceElevated : colors.surface,
      borderColor: highlighted ? colors.primary : colors.border,
      borderWidth: highlighted ? 1.5 : 1,
      borderRadius: radii.lg,
      padding,
    },
    elevated && shadows.sm,
    style,
  ];

  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [cardStyles, pressed && styles.pressed]}>
        {children}
      </Pressable>
    );
  }

  return <View style={cardStyles}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
  },
  pressed: {
    opacity: 0.94,
    transform: [{ scale: 0.992 }],
  },
});
