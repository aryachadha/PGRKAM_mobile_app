import React, { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../theme';
import { fetchMlEvaluationMetrics } from '../../services/mlService';
import {
  AppButton,
  AppCard,
  AppHeader,
  EmptyState,
  ErrorState,
  LoadingState,
  StatusBadge,
} from '../../components';
import { useEmployerAnalyticsQuery } from './useEmployerData';

function ProgressBarRow({ label, rightLabel, percent, barColor, secondaryText }) {
  const { colors, typography, radii } = useTheme();
  const safePercent = Math.max(4, Math.min(100, percent || 0));

  return (
    <View style={styles.barRow}>
      <View style={styles.barLabelRow}>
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
      {secondaryText ? (
        <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2 }]}>
          {secondaryText}
        </Text>
      ) : null}
    </View>
  );
}

export function EmployerAnalyticsScreen() {
  const { colors, typography, radii } = useTheme();
  const analyticsQuery = useEmployerAnalyticsQuery();
  const [liveEvalOverride, setLiveEvalOverride] = useState(null);
  const [evalLoading, setEvalLoading] = useState(false);

  if (analyticsQuery.isLoading && !analyticsQuery.data) {
    return <LoadingState message="Loading employer & ML analytics..." />;
  }

  if (analyticsQuery.isError && !analyticsQuery.data) {
    return (
      <ErrorState
        title="Unable to load analytics"
        message={analyticsQuery.error?.message || 'Check your connection and retry.'}
        onRetry={() => analyticsQuery.refetch()}
      />
    );
  }

  const data = analyticsQuery.data || {
    kpis: {
      activeJobsCount: 0,
      totalVacancies: 0,
      totalApplications: 0,
      conversionRate: 0,
      vacancyFillRate: 0,
      avgMatchScore: 0,
      nearbyTalentCount: 0,
    },
    funnel: [],
    topSkills: [],
    regionalTrends: [],
    mlEvaluation: {
      isLiveMlService: false,
      modelVersion: 'weighted-baseline-v1',
      statusMessage: 'Local deterministic scoring active.',
    },
  };

  const mlEval = liveEvalOverride || data.mlEvaluation;

  const handleRefreshMlMetrics = async () => {
    setEvalLoading(true);
    try {
      const next = await fetchMlEvaluationMetrics({ k: 5 });
      setLiveEvalOverride(next);
    } finally {
      setEvalLoading(false);
    }
  };

  const stageColorMap = {
    submitted: colors.primary,
    shortlisted: colors.accent,
    interviewing: colors.warning,
    hired: colors.success,
    rejected: colors.error,
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Employer Analytics"
        subtitle="Conversion rates, skill demand, Punjab regional trends & ML quality"
        showThemeToggle
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={analyticsQuery.isRefetching}
            onRefresh={() => analyticsQuery.refetch()}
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
          <View style={styles.heroHeaderRow}>
            <StatusBadge label="Recruitment Intelligence" tone="accent" />
            <StatusBadge
              label={mlEval.isLiveMlService ? 'ML API Live' : 'Local Baseline Active'}
              tone={mlEval.isLiveMlService ? 'success' : 'warning'}
              showDot={false}
            />
          </View>
          <Text style={[typography.h2, styles.heroTitle]}>Vacancy Conversion & Talent Funnel</Text>
          <Text style={[typography.bodySmall, styles.heroSubtitle]}>
            Real-time breakdown across {data.kpis.activeJobsCount} active roles and{' '}
            {data.kpis.nearbyTalentCount} consented regional candidates.
          </Text>
        </LinearGradient>

        <View style={styles.kpiGrid}>
          <AppCard style={styles.kpiCard}>
            <Text style={[typography.stat, { color: colors.primary }]}>
              {data.kpis.conversionRate}%
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              Shortlist Conversion
            </Text>
          </AppCard>
          <AppCard style={styles.kpiCard}>
            <Text style={[typography.stat, { color: colors.success }]}>
              {data.kpis.vacancyFillRate}%
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              Vacancy Coverage
            </Text>
          </AppCard>
          <AppCard style={styles.kpiCard}>
            <Text style={[typography.stat, { color: colors.accent }]}>
              {data.kpis.avgMatchScore}%
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              Avg Candidate Fit
            </Text>
          </AppCard>
          <AppCard style={styles.kpiCard}>
            <Text style={[typography.stat, { color: colors.textPrimary }]}>
              {data.kpis.totalVacancies}
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              Open Vacancies
            </Text>
          </AppCard>
        </View>

        <AppCard>
          <View style={styles.sectionHeader}>
            <Ionicons name="funnel-outline" size={18} color={colors.primary} />
            <Text style={[typography.h3, { color: colors.textPrimary }]}>
              Hiring Pipeline Funnel
            </Text>
          </View>
          {data.funnel.map((stage) => (
            <ProgressBarRow
              key={stage.key}
              label={stage.label}
              rightLabel={`${stage.count} (${stage.percentage}%)`}
              percent={stage.percentage}
              barColor={stageColorMap[stage.key] || colors.primary}
            />
          ))}
        </AppCard>

        <AppCard>
          <View style={styles.sectionHeader}>
            <Ionicons name="code-slash-outline" size={18} color={colors.accent} />
            <Text style={[typography.h3, { color: colors.textPrimary }]}>
              Most Requested Skills vs Supply
            </Text>
          </View>
          {data.topSkills.length === 0 ? (
            <EmptyState
              icon="stats-chart-outline"
              title="No skill demand logged yet"
              description="Post active roles with required skills to analyze talent supply gaps."
            />
          ) : (
            data.topSkills.map((item) => (
              <ProgressBarRow
                key={item.skill}
                label={item.skill}
                rightLabel={`${item.demandCount} role(s)`}
                percent={item.demandPercent}
                barColor={colors.accent}
                secondaryText={`Local consented talent supply: ${item.supplyCount} candidate(s)`}
              />
            ))
          )}
        </AppCard>

        <AppCard>
          <View style={styles.sectionHeader}>
            <Ionicons name="map-outline" size={18} color={colors.success} />
            <Text style={[typography.h3, { color: colors.textPrimary }]}>
              Regional Candidate Availability (Punjab)
            </Text>
          </View>
          {data.regionalTrends.map((row) => (
            <ProgressBarRow
              key={row.city}
              label={row.city}
              rightLabel={`${row.candidates} candidates • ${row.openJobs} jobs`}
              percent={row.candidateBarPercent}
              barColor={colors.success}
              secondaryText={`${row.availableCount} marked available immediately`}
            />
          ))}
        </AppCard>

        <AppCard>
          <View style={styles.sectionHeaderSpread}>
            <View style={styles.sectionHeader}>
              <Ionicons name="hardware-chip-outline" size={18} color={colors.primary} />
              <Text style={[typography.h3, { color: colors.textPrimary }]}>
                AI/ML Recommendation Engine
              </Text>
            </View>
            <StatusBadge
              label={mlEval.modelVersion || 'weighted-baseline-v1'}
              tone={mlEval.isLiveMlService ? 'success' : 'neutral'}
              showDot={false}
            />
          </View>

          <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
            {mlEval.statusMessage}
          </Text>

          {mlEval.isLiveMlService ? (
            <View style={styles.metricsRow}>
              <View style={[styles.metricBox, { borderColor: colors.border }]}>
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  PRECISION@{mlEval.k}
                </Text>
                <Text style={[typography.h3, { color: colors.primary }]}>
                  {((mlEval.precisionAtK || 0) * 100).toFixed(1)}%
                </Text>
              </View>
              <View style={[styles.metricBox, { borderColor: colors.border }]}>
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  NDCG@{mlEval.k}
                </Text>
                <Text style={[typography.h3, { color: colors.success }]}>
                  {((mlEval.ndcgAtK || 0) * 100).toFixed(1)}%
                </Text>
              </View>
              <View style={[styles.metricBox, { borderColor: colors.border }]}>
                <Text style={[typography.caption, { color: colors.textMuted }]}>F1 / AUC</Text>
                <Text style={[typography.h3, { color: colors.accent }]}>
                  {((mlEval.f1Score || 0) * 100).toFixed(0)}% /{' '}
                  {((mlEval.rocAuc || 0) * 100).toFixed(0)}%
                </Text>
              </View>
            </View>
          ) : null}

          <AppButton
            title="Refresh ML Evaluation Metrics"
            variant="outline"
            size="sm"
            loading={evalLoading}
            onPress={handleRefreshMlMetrics}
            style={styles.refreshBtn}
          />
        </AppCard>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: {
    padding: 16,
    gap: 14,
    paddingBottom: 32,
  },
  heroCard: {
    padding: 18,
    gap: 8,
  },
  heroHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  heroTitle: { color: '#FFFFFF' },
  heroSubtitle: { color: 'rgba(255,255,255,0.88)' },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  kpiCard: {
    width: '48%',
    paddingVertical: 12,
    paddingHorizontal: 12,
    gap: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  sectionHeaderSpread: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  barRow: {
    marginBottom: 12,
  },
  barLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
    gap: 8,
  },
  barTrack: {
    height: 10,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  metricBox: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    gap: 2,
  },
  refreshBtn: {
    marginTop: 12,
  },
});
