import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { AppCard } from './AppCard';
import { SkillChip } from './SkillChip';
import { StatusBadge } from './StatusBadge';
import { LocationBadge } from './LocationBadge';

/**
 * Privacy-safe candidate discovery card for employers.
 */
export const CandidateCard = React.memo(function CandidateCard({
  displayName,
  headline,
  experience,
  education,
  areaLabel,
  distance,
  matchPercentage,
  skills = [],
  availability = 'Available',
  hasConsent = true,
  onPress,
  style,
}) {
  const { colors, typography, radii } = useTheme();

  return (
    <AppCard onPress={onPress} style={style}>
      <View style={styles.headerRow}>
        <View
          style={[
            styles.avatar,
            { backgroundColor: colors.secondarySoft, borderRadius: radii.pill },
          ]}
        >
          <Ionicons name="person" size={20} color={colors.primary} />
        </View>

        <View style={styles.identity}>
          <Text numberOfLines={1} style={[typography.h3, { color: colors.textPrimary }]}>
            {hasConsent ? displayName : 'Consented Candidate'}
          </Text>
          <Text numberOfLines={1} style={[typography.bodySmall, { color: colors.textSecondary }]}>
            {headline}
          </Text>
        </View>

        {matchPercentage !== undefined ? (
          <StatusBadge label={`${matchPercentage}% Match`} tone="success" />
        ) : null}
      </View>

      <View style={styles.metaRow}>
        <StatusBadge label={availability} tone="accent" />
        {experience ? (
          <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>{experience}</Text>
        ) : null}
        {education ? (
          <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>{education}</Text>
        ) : null}
      </View>

      {areaLabel ? (
        <View style={styles.locWrap}>
          <LocationBadge location={areaLabel} distance={distance} />
        </View>
      ) : null}

      {skills.length > 0 ? (
        <View style={styles.skillsWrap}>
          {skills.slice(0, 4).map((skill) => (
            <SkillChip key={skill} label={skill} matched />
          ))}
        </View>
      ) : null}
    </AppCard>
  );
});

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identity: {
    flex: 1,
    gap: 2,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  locWrap: {
    marginTop: 10,
  },
  skillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 12,
  },
});
