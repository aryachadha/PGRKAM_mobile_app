import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme';
import { triggerLightHaptic } from '../utils/haptics';

/**
 * Floating Geospatial AR marker card positioned on camera overlay (Phase 5).
 */
export function ARJobMarker({
  title,
  company,
  distance,
  category = 'Job',
  salary,
  bearingHint = 'Ahead',
  selected = false,
  onPress,
  style,
}) {
  const { colors, fonts, radii, shadows } = useTheme();

  const handlePress = () => {
    triggerLightHaptic();
    onPress?.();
  };

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={`${title} at ${company}, ${distance}`}
      style={({ pressed }) => [styles.outer, pressed && styles.pressed, style]}
    >
      <LinearGradient
        colors={
          selected ? colors.gradients.accent : ['rgba(23, 26, 46, 0.88)', 'rgba(34, 40, 72, 0.88)']
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.card,
          {
            borderRadius: radii.lg,
            borderColor: selected ? colors.accent : 'rgba(255, 255, 255, 0.25)',
          },
          shadows.lg,
        ]}
      >
        <View style={styles.topRow}>
          <View style={styles.catPill}>
            <Ionicons name="compass" size={12} color="#2DD4BF" />
            <Text style={[styles.catText, { fontFamily: fonts.semiBold }]}>{category}</Text>
          </View>
          <Text style={[styles.distText, { fontFamily: fonts.bold }]}>{distance}</Text>
        </View>

        <Text numberOfLines={1} style={[styles.title, { fontFamily: fonts.bold }]}>
          {title}
        </Text>
        <Text numberOfLines={1} style={[styles.company, { fontFamily: fonts.medium }]}>
          {company}
          {salary ? ` • ${salary}` : ''}
        </Text>

        <View style={styles.dirRow}>
          <Ionicons name="navigate-outline" size={12} color="#E2E8F0" />
          <Text style={[styles.dirText, { fontFamily: fonts.medium }]}>{bearingHint}</Text>
        </View>
      </LinearGradient>
      <View style={styles.stem} />
      <View style={styles.anchorDot} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  outer: {
    alignItems: 'center',
    maxWidth: 210,
  },
  pressed: {
    transform: [{ scale: 0.96 }],
  },
  card: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    minWidth: 170,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
    gap: 8,
  },
  catPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 99,
  },
  catText: {
    color: '#FFFFFF',
    fontSize: 10,
  },
  distText: {
    color: '#2DD4BF',
    fontSize: 11,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 13,
    lineHeight: 17,
  },
  company: {
    color: '#CBD5E1',
    fontSize: 11,
    marginTop: 2,
  },
  dirRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 5,
  },
  dirText: {
    color: '#E2E8F0',
    fontSize: 10,
  },
  stem: {
    width: 2,
    height: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
  },
  anchorDot: {
    width: 8,
    height: 8,
    borderRadius: 99,
    backgroundColor: '#14B8A6',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
});
