import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';

/**
 * Displays geographical location and optional distance radius.
 */
export function LocationBadge({ location, distance, isLiveGps = false, onPress, style }) {
  const { colors, fonts, radii } = useTheme();

  const content = (
    <View
      style={[
        styles.container,
        {
          backgroundColor: isLiveGps ? colors.accentSoft : colors.surfaceMuted,
          borderRadius: radii.pill,
          borderColor: isLiveGps ? colors.accent : colors.border,
          borderWidth: 1,
        },
        style,
      ]}
    >
      <Ionicons
        name={isLiveGps ? 'navigate' : 'location-outline'}
        size={14}
        color={isLiveGps ? colors.accent : colors.primary}
      />
      <Text
        numberOfLines={1}
        style={[styles.text, { color: colors.textPrimary, fontFamily: fonts.medium }]}
      >
        {location}
        {distance ? ` • ${distance}` : ''}
      </Text>
    </View>
  );

  if (onPress) {
    return (
      <Pressable onPress={onPress} accessibilityRole="button">
        {content}
      </Pressable>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    gap: 5,
  },
  text: {
    fontSize: 12,
    lineHeight: 16,
  },
});
