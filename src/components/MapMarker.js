import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';

const MARKER_CONFIG = {
  job: { icon: 'briefcase', tone: 'primary' },
  gig: { icon: 'flash', tone: 'warning' },
  skill: { icon: 'school', tone: 'accent' },
  counselling: { icon: 'globe', tone: 'secondary' },
  candidate: { icon: 'person', tone: 'success' },
};

/**
 * Custom map pin badge designed for react-native-maps Marker children (Phases 4 & 6).
 */
export function MapMarker({ type = 'job', label, selected = false }) {
  const { colors, fonts, shadows } = useTheme();
  const cfg = MARKER_CONFIG[type] || MARKER_CONFIG.job;
  const bg = colors[cfg.tone] || colors.primary;

  return (
    <View style={styles.wrapper}>
      <View
        style={[
          styles.bubble,
          {
            backgroundColor: bg,
            borderColor: colors.white || '#FFFFFF',
            transform: [{ scale: selected ? 1.12 : 1 }],
          },
          shadows.md,
        ]}
      >
        <Ionicons name={cfg.icon} size={15} color="#FFFFFF" />
        {label ? (
          <Text style={[styles.label, { fontFamily: fonts.semiBold }]} numberOfLines={1}>
            {label}
          </Text>
        ) : null}
      </View>
      <View style={[styles.pointer, { borderTopColor: bg }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
  },
  bubble: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 99,
    borderWidth: 2,
    gap: 5,
  },
  label: {
    color: '#FFFFFF',
    fontSize: 11,
    maxWidth: 96,
  },
  pointer: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 7,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    marginTop: -1,
  },
});
