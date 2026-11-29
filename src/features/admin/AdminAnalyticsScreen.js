import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../theme';
import {
  AppCard,
  AppHeader,
  EmptyState,
  ErrorState,
  LoadingState,
  StatusBadge,
} from '../../components';
import { useAdminOverviewQuery } from './useAdminData';

function MissionBar({ label, rightLabel, percent, barColor }) {
  const { colors, typography, radii } = useTheme();
  const safePercent = Math.max(4, Math.min(100, percent || 0));

  return (
    <View style={styles.barRow}>
      <View style={styles.barHeader}>
        <Text style={[typography.bodySmall, { color: colors.textPrimary, fontWeight: '600' }]}>
          {label}
        </Text>
        <Text style={[typography.caption, { color: colors.textSecondary }]}>{rightLabel}</Text>
      </View>
      <View
        style={[
          styles.barTrack,
          { backgroundColor: colors.surfaceMuted, borderRadius: radii.full },
        ]}
      >
        <View
          style={[
            styles.barFill,
            {
              width: `${percent > 0 ? safePercent : 0}%`,
              backgroundColor: barColor,
              borderRadius: radii.full,
            },
          ]}
        />
      </View>
    </View>
  );
}

export function AdminAnalyticsScreen() {
  const { colors, typography, radii } = useTheme();
  const overviewQuery = useAdminOverviewQuery();

  if (overviewQuery.isLoading && !overviewQuery.data) {
    return <LoadingState message="Computing Punjab mission analytics..." />;
  }

  if (overviewQuery.isError && !overviewQuery.data) {
    return (
      <ErrorState
        title="Unable to load mission analytics"
        message={overviewQuery.error?.message || 'Check connectivity and retry.'}
        onRetry={() => overviewQuery.refetch()}
      />
    );
  }

  const data = overviewQuery.data || {
    summary: {
      totalEmployers: 0,
      verifiedEmployers: 0,
      pendingEmployers: 0,
      rejectedEmployers: 0,
      totalListings: 0,
      activeListings: 0,
      suspendedListings: 0,
      verificationRate: 0,
    },
    candidateCount: 0,
    applicationCount: 0,
    categoryDistribution: [],
    districtDistribution: [],
    topMissionSkills: [],
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Mission Analytics"
        subtitle="District distribution, verification compliance & skills demand"
        showThemeToggle
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={overviewQuery.isRefetching}
            onRefresh={() => overviewQuery.refetch()}
            tintColor={colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={colors.gradients.hero}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.heroCard, { borderRadius: radii.lg }]}
        >
          <View style={styles.heroBadges}>
            <StatusBadge label="Punjab Mission Reach" tone="accent" />
            <StatusBadge
              label={`${data.summary.verificationRate}% Verified Employers`}
              tone="success"
              showDot={false}
            />
          </View>
          <Text style={[typography.h2, styles.heroTitle]}>Statewide Employment Intelligence</Text>
          <Text style={[typography.bodySmall, styles.heroSub]}>
            Tracking {data.summary.activeListings} active listings across{' '}
            {data.districtDistribution.length} Punjab hubs and {data.candidateCount} candidates.
          </Text>
        </LinearGradient>

        <View style={styles.kpiGrid}>
          <AppCard style={styles.kpiCard}>
            <Text style={[typography.stat, { color: colors.success }]}>
              {data.summary.verifiedEmployers}
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              Verified Employers
            </Text>
          </AppCard>
          <AppCard style={styles.kpiCard}>
            <Text style={[typography.stat, { color: colors.warning }]}>
              {data.summary.pendingEmployers}
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>Pending Audit</Text>
          </AppCard>
          <AppCard style={styles.kpiCard}>
            <Text style={[typography.stat, { color: colors.primary }]}>
              {data.summary.activeListings}
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>Live Listings</Text>
          </AppCard>
          <AppCard style={styles.kpiCard}>
            <Text style={[typography.stat, { color: colors.error }]}>
              {data.summary.suspendedListings}
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              Suspended Posts
            </Text>
          </AppCard>
        </View>

        <AppCard>
          <View style={styles.sectionHeader}>
            <Ionicons name="pie-chart-outline" size={18} color={colors.primary} />
            <Text style={[typography.h3, { color: colors.textPrimary }]}>
              Opportunities by Category
            </Text>
          </View>
          {data.categoryDistribution.map((cat) => (
            <MissionBar
              key={cat.key}
              label={cat.label}
              rightLabel={`${cat.count} listing(s)`}
              percent={cat.percent}
              barColor={colors.primary}
            />
          ))}
        </AppCard>

        <AppCard>
          <View style={styles.sectionHeader}>
            <Ionicons name="location-outline" size={18} color={colors.success} />
            <Text style={[typography.h3, { color: colors.textPrimary }]}>
              Punjab District Opportunity Reach
            </Text>
          </View>
          {data.districtDistribution.length === 0 ? (
            <EmptyState
              icon="map-outline"
              title="No district data yet"
              description="Listings published across Punjab hubs will appear here."
            />
          ) : (
            data.districtDistribution.map((dist) => (
              <MissionBar
                key={dist.city}
                label={dist.city}
                rightLabel={`${dist.count} role(s)`}
                percent={dist.percent}
                barColor={colors.success}
              />
            ))
          )}
        </AppCard>

        <AppCard>
          <View style={styles.sectionHeader}>
            <Ionicons name="ribbon-outline" size={18} color={colors.accent} />
            <Text style={[typography.h3, { color: colors.textPrimary }]}>
              Top Demanded Mission Skills
            </Text>
          </View>
          {data.topMissionSkills.map((skill) => (
            <MissionBar
              key={skill.skill}
              label={skill.skill}
              rightLabel={`${skill.count} post(s)`}
              percent={skill.percent}
              barColor={colors.accent}
            />
          ))}
        </AppCard>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { padding: 16, gap: 14, paddingBottom: 32 },
  heroCard: { padding: 18, gap: 8 },
  heroBadges: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
  heroTitle: { color: '#FFFFFF' },
  heroSub: { color: 'rgba(255,255,255,0.88)' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: { width: '48%', paddingVertical: 12, paddingHorizontal: 12, gap: 2 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  barRow: { marginBottom: 12 },
  barHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  barTrack: { height: 10, overflow: 'hidden' },
  barFill: { height: '100%' },
});
