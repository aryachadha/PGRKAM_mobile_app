import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { MapMarker } from './MapMarker';

/**
 * Interactive coordinate-grid map view used when native Google Maps SDK
 * is unavailable (Web or standalone Android builds without a Google Maps API key).
 */
export function InteractiveMapFallback({
  title,
  subtitle,
  pins = [],
  selectedId = null,
  onSelectPin,
  compact = false,
  accessibilityLabel = 'Interactive Punjab map',
}) {
  const { colors, typography, radii } = useTheme();

  if (compact) {
    const primaryPin = pins[0];
    return (
      <View
        accessibilityLabel={accessibilityLabel}
        style={[
          styles.compactBox,
          {
            backgroundColor: colors.surfaceMuted,
            borderColor: colors.border,
            borderRadius: radii.md,
          },
        ]}
      >
        <View style={[styles.gridLineHorizontal, { borderColor: colors.border }]} />
        <View style={[styles.gridLineVertical, { borderColor: colors.border }]} />
        {primaryPin ? (
          <MapMarker type={primaryPin.type || 'job'} label={primaryPin.label} selected />
        ) : (
          <Ionicons name="location" size={26} color={colors.primary} />
        )}
      </View>
    );
  }

  return (
    <View
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.container,
        {
          backgroundColor: colors.surfaceMuted,
          borderColor: colors.border,
          borderRadius: radii.lg,
        },
      ]}
    >
      <View style={styles.headerBlock}>
        <View style={[styles.iconWrap, { backgroundColor: colors.primary + '1A' }]}>
          <Ionicons name="map-outline" size={24} color={colors.primary} />
        </View>
        <Text style={[typography.h3, { color: colors.textPrimary }]}>{title}</Text>
        {subtitle ? (
          <Text style={[typography.caption, styles.subtitleText, { color: colors.textSecondary }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      <ScrollView
        contentContainerStyle={styles.pinGrid}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {pins.map((pin) => {
          const isSelected = pin.id === selectedId;
          return (
            <Pressable
              key={pin.id}
              onPress={() => onSelectPin?.(pin)}
              accessibilityRole="button"
              accessibilityLabel={`Select ${pin.title || pin.label}`}
              style={[
                styles.pinCard,
                {
                  backgroundColor: isSelected ? colors.primary + '12' : colors.surface,
                  borderColor: isSelected ? colors.primary : colors.border,
                  borderRadius: radii.md,
                },
              ]}
            >
              <MapMarker type={pin.type || 'job'} label={pin.label} selected={isSelected} />
              {pin.title ? (
                <Text
                  numberOfLines={1}
                  style={[typography.captionMedium, { color: colors.textPrimary }]}
                >
                  {pin.title}
                </Text>
              ) : null}
              {pin.distanceLabel ? (
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  {pin.distanceLabel}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  compactBox: {
    width: '100%',
    height: 120,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  gridLineHorizontal: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '50%',
    borderTopWidth: 1,
    borderStyle: 'dashed',
  },
  gridLineVertical: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '50%',
    borderLeftWidth: 1,
    borderStyle: 'dashed',
  },
  container: {
    flex: 1,
    margin: 12,
    borderWidth: 1,
    paddingTop: 64,
    paddingHorizontal: 14,
    paddingBottom: 150,
  },
  headerBlock: {
    alignItems: 'center',
    gap: 4,
    marginBottom: 12,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtitleText: {
    textAlign: 'center',
    maxWidth: 320,
  },
  pinGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    paddingBottom: 16,
  },
  pinCard: {
    width: '47%',
    borderWidth: 1,
    padding: 10,
    alignItems: 'center',
    gap: 4,
  },
});
