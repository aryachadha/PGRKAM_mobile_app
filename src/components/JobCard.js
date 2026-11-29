import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { AppCard } from './AppCard';
import { SkillChip } from './SkillChip';
import { StatusBadge } from './StatusBadge';
import { LocationBadge } from './LocationBadge';
import { triggerLightHaptic } from '../utils/haptics';

/**
 * Rich opportunity card for jobs, gigs, skill programs, and foreign counselling.
 */
export const JobCard = React.memo(function JobCard({
  title,
  company,
  salary,
  location,
  distance,
  experience,
  jobType = 'Full-Time',
  categoryLabel,
  skills = [],
  postedAt,
  deadline,
  isSaved = false,
  isSample = false,
  matchPercentage,
  onPress,
  onToggleSave,
  style,
}) {
  const { colors, typography, fonts, radii } = useTheme();

  const handleSave = () => {
    triggerLightHaptic();
    onToggleSave?.();
  };

  return (
    <AppCard onPress={onPress} style={style}>
      <View style={styles.topRow}>
        <View
          style={[styles.logoBox, { backgroundColor: colors.primarySoft, borderRadius: radii.md }]}
        >
          <Text style={[typography.h3, { color: colors.primary }]}>
            {(company || 'G').slice(0, 2).toUpperCase()}
          </Text>
        </View>

        <View style={styles.headerInfo}>
          <Text numberOfLines={1} style={[typography.h3, { color: colors.textPrimary }]}>
            {title}
          </Text>
          <Text numberOfLines={1} style={[typography.bodySmall, { color: colors.textSecondary }]}>
            {company}
          </Text>
        </View>

        {onToggleSave ? (
          <Pressable
            onPress={handleSave}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={isSaved ? 'Remove from saved jobs' : 'Save job'}
          >
            <Ionicons
              name={isSaved ? 'bookmark' : 'bookmark-outline'}
              size={22}
              color={isSaved ? colors.primary : colors.textSecondary}
            />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.badgesRow}>
        {categoryLabel ? <StatusBadge label={categoryLabel} tone="accent" /> : null}
        <StatusBadge label={jobType} tone="primary" showDot={false} />
        {matchPercentage !== undefined ? (
          <StatusBadge label={`${matchPercentage}% Match`} tone="success" />
        ) : null}
        {isSample ? <StatusBadge label="Sample Data" tone="warning" showDot={false} /> : null}
      </View>

      <View style={styles.metaGrid}>
        {salary ? (
          <View style={styles.metaItem}>
            <Ionicons name="cash-outline" size={15} color={colors.success} />
            <Text
              style={[
                typography.bodyMedium,
                { color: colors.textPrimary, fontFamily: fonts.semiBold },
              ]}
            >
              {salary}
            </Text>
          </View>
        ) : null}
        {experience ? (
          <View style={styles.metaItem}>
            <Ionicons name="briefcase-outline" size={15} color={colors.textSecondary} />
            <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
              {experience}
            </Text>
          </View>
        ) : null}
      </View>

      {location ? (
        <View style={styles.locationRow}>
          <LocationBadge location={location} distance={distance} />
        </View>
      ) : null}

      {skills.length > 0 ? (
        <View style={styles.skillsRow}>
          {skills.slice(0, 4).map((skill) => (
            <SkillChip key={skill} label={skill} />
          ))}
        </View>
      ) : null}

      {(postedAt || deadline) && (
        <View style={[styles.footerRow, { borderTopColor: colors.border }]}>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            {postedAt ? `Posted ${postedAt}` : ''}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {deadline ? `Apply by ${deadline}` : ''}
          </Text>
        </View>
      )}
    </AppCard>
  );
});

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logoBox: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerInfo: {
    flex: 1,
    gap: 2,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 12,
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 14,
    marginTop: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  locationRow: {
    marginTop: 10,
  },
  skillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 12,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
