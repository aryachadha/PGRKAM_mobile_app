import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme';
import { triggerLightHaptic } from '../utils/haptics';

const SIZE_STYLES = {
  sm: { height: 40, paddingHorizontal: 14, fontSize: 13 },
  md: { height: 48, paddingHorizontal: 18, fontSize: 15 },
  lg: { height: 54, paddingHorizontal: 22, fontSize: 16 },
};

/**
 * Reusable primary/secondary/accent/outline/ghost button with optional gradient & haptics.
 */
export function AppButton({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  leftIcon = null,
  rightIcon = null,
  loading = false,
  disabled = false,
  fullWidth = false,
  style,
  textStyle,
  accessibilityLabel,
}) {
  const { colors, fonts, radii, shadows } = useTheme();
  const sizeSpec = SIZE_STYLES[size] || SIZE_STYLES.md;
  const isDisabled = disabled || loading;

  const handlePress = () => {
    if (isDisabled) return;
    triggerLightHaptic();
    onPress?.();
  };

  const isGradient = variant === 'primary' || variant === 'accent';
  const gradientColors = variant === 'accent' ? colors.gradients.accent : colors.gradients.primary;

  const textColor = (() => {
    if (isGradient) return colors.textInverse;
    if (variant === 'secondary') return colors.primary;
    if (variant === 'outline' || variant === 'ghost') return colors.textPrimary;
    if (variant === 'danger') return colors.textInverse;
    return colors.textInverse;
  })();

  const content = (
    <View style={styles.innerRow}>
      {loading ? (
        <ActivityIndicator size="small" color={textColor} style={styles.spinner} />
      ) : (
        leftIcon && <View style={styles.iconLeft}>{leftIcon}</View>
      )}
      <Text
        numberOfLines={1}
        style={[
          styles.label,
          {
            color: textColor,
            fontFamily: fonts.semiBold,
            fontSize: sizeSpec.fontSize,
          },
          textStyle,
        ]}
      >
        {title}
      </Text>
      {!loading && rightIcon && <View style={styles.iconRight}>{rightIcon}</View>}
    </View>
  );

  const containerBase = [
    styles.base,
    {
      height: sizeSpec.height,
      borderRadius: radii.md,
      opacity: isDisabled ? 0.55 : 1,
    },
    fullWidth && styles.fullWidth,
    isGradient && !isDisabled && shadows.sm,
    style,
  ];

  if (isGradient) {
    return (
      <Pressable
        onPress={handlePress}
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel || title}
        style={({ pressed }) => [containerBase, pressed && !isDisabled && styles.pressed]}
      >
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.gradientFill,
            {
              paddingHorizontal: sizeSpec.paddingHorizontal,
              borderRadius: radii.md,
            },
          ]}
        >
          {content}
        </LinearGradient>
      </Pressable>
    );
  }

  const solidBg = (() => {
    if (variant === 'secondary') return colors.primarySoft;
    if (variant === 'danger') return colors.error;
    if (variant === 'outline') return colors.surface;
    return 'transparent';
  })();

  return (
    <Pressable
      onPress={handlePress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      style={({ pressed }) => [
        containerBase,
        {
          backgroundColor: solidBg,
          paddingHorizontal: sizeSpec.paddingHorizontal,
          borderWidth: variant === 'outline' ? 1.25 : 0,
          borderColor: variant === 'outline' ? colors.border : 'transparent',
        },
        pressed && !isDisabled && styles.pressed,
      ]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullWidth: {
    width: '100%',
  },
  gradientFill: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  innerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    letterSpacing: -0.1,
  },
  iconLeft: {
    marginRight: 8,
  },
  iconRight: {
    marginLeft: 8,
  },
  spinner: {
    marginRight: 8,
  },
  pressed: {
    transform: [{ scale: 0.985 }],
    opacity: 0.92,
  },
});
