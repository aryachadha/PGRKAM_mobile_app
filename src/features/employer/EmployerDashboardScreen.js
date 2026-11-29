import React from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useTheme } from '../../theme';
import { useAuthStore } from '../../store/authStore';
import { formatShortDate } from '../../utils/formatters';
import {
  AppButton,
  AppCard,
  AppHeader,
  EmptyState,
  ErrorState,
  LoadingState,
  StatusBadge,
} from '../../components';
import {
  useDiscoverCandidatesQuery,
  useEmployerApplicationsQuery,
  useEmployerJobsQuery,
  useRealtimeEmployerUpdates,
  useUpdateApplicationStatusMutation,
} from './useEmployerData';

const STATUS_TONE = {
  submitted: 'primary',
  shortlisted: 'accent',
  interviewing: 'warning',
  hired: 'success',
  rejected: 'error',
  withdrawn: 'neutral',
};

export function EmployerDashboardScreen() {
  const router = useRouter();
  const { colors, typography, radii } = useTheme();
  const profile = useAuthStore((state) => state.profile);
  const emp = profile?.employerProfile || {};

  const jobsQuery = useEmployerJobsQuery();
  const appsQuery = useEmployerApplicationsQuery();
  const updateStatusMutation = useUpdateApplicationStatusMutation();
  const { isRealtimeConnected, liveUpdateCount } = useRealtimeEmployerUpdates();

  const jobs = jobsQuery.data || [];
  const applications = appsQuery.data || [];
  const primaryJob = jobs[0] || null;

  const nearbyCandidatesQuery = useDiscoverCandidatesQuery({
    job: primaryJob,
    radiusKm: 25,
    requiredSkills: [],
    minExperience: 0,
    educationFilter: 'all',
  });

  const activeJobsCount = jobs.filter((j) => j.is_active !== false).length;
  const totalVacancies = jobs.reduce((sum, j) => sum + (j.vacancies || 1), 0);
  const nearbyCount = nearbyCandidatesQuery.data?.length ?? 0;

  if (jobsQuery.isLoading && jobs.length === 0) {
    return <LoadingState message="Loading employer dashboard..." />;
  }

  if ((jobsQuery.isError || appsQuery.isError) && jobs.length === 0 && applications.length === 0) {
    return (
      <ErrorState
        title="Unable to load employer dashboard"
        message={jobsQuery.error?.message || appsQuery.error?.message || 'Please retry.'}
        onRetry={() => {
          jobsQuery.refetch();
          appsQuery.refetch();
        }}
      />
    );
  }

  const renderHeader = () => (
    <View style={styles.headerContent}>
      <LinearGradient
        colors={colors.gradients.hero}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.heroCard, { borderRadius: radii.lg }]}
      >
        <View style={styles.heroBadges}>
          <StatusBadge
            label={
              emp.verification_status === 'verified' ? 'Verified Employer' : 'Verification Pending'
            }
            tone={emp.verification_status === 'verified' ? 'success' : 'warning'}
          />
          <StatusBadge
            label={
              isRealtimeConnected ? `Realtime Active (${liveUpdateCount})` : 'Local Preview Mode'
            }
            tone="accent"
          />
        </View>
        <Text style={[typography.h2, styles.heroTitle]}>
          {emp.organization_name || 'Employer Recruitment Hub'}
        </Text>
        <Text style={[typography.bodySmall, styles.heroSub]}>
          Manage active Punjab listings, review applicants, and discover consented nearby
          candidates.
        </Text>

        <View style={styles.heroActions}>
          <AppButton
            title="Manage Jobs"
            size="sm"
            variant="accent"
            onPress={() => router.push('/(employer)/jobs')}
            leftIcon={<Ionicons name="briefcase-outline" size={16} color="#FFFFFF" />}
            style={styles.heroBtn}
          />
          <AppButton
            title="Find Candidates"
            size="sm"
            variant="outline"
            onPress={() => router.push('/(employer)/discover')}
            textStyle={{ color: '#FFFFFF' }}
            style={[styles.heroBtn, styles.heroOutlineBtn]}
          />
        </View>
      </LinearGradient>

      <View style={styles.kpiGrid}>
        <AppCard style={styles.kpiCard}>
          <Text style={[typography.stat, { color: colors.primary }]}>{activeJobsCount}</Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>Active Jobs</Text>
        </AppCard>
        <AppCard style={styles.kpiCard}>
          <Text style={[typography.stat, { color: colors.accent }]}>{totalVacancies}</Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>Open Vacancies</Text>
        </AppCard>
        <AppCard style={styles.kpiCard}>
          <Text style={[typography.stat, { color: colors.success }]}>{applications.length}</Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>Applications</Text>
        </AppCard>
        <AppCard style={styles.kpiCard}>
          <Text style={[typography.stat, { color: colors.secondary }]}>{nearbyCount}</Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>Eligible Nearby</Text>
        </AppCard>
      </View>

      <Text style={[typography.h3, { color: colors.textPrimary }]}>Recent Applications</Text>
    </View>
  );

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Employer Dashboard"
        subtitle={emp.city || 'Punjab Recruitment'}
        showThemeToggle
      />

      <FlatList
        data={applications}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={renderHeader}
        refreshControl={
          <RefreshControl
            refreshing={appsQuery.isRefetching}
            onRefresh={() => {
              jobsQuery.refetch();
              appsQuery.refetch();
            }}
          />
        }
        ListEmptyComponent={
          <EmptyState
            icon="document-text-outline"
            title="No applications yet"
            description="Once candidates apply to your listings, you can shortlist and message them here."
            actionLabel="Discover Candidates"
            onAction={() => router.push('/(employer)/discover')}
          />
        }
        renderItem={({ item }) => (
          <AppCard>
            <View style={styles.appHeader}>
              <View style={styles.appIdentity}>
                <Text style={[typography.h3, { color: colors.textPrimary }]}>
                  {item.candidate_name}
                </Text>
                <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
                  {item.candidate_headline} • {item.job_title}
                </Text>
              </View>
              <StatusBadge
                label={item.status.toUpperCase()}
                tone={STATUS_TONE[item.status] || 'primary'}
              />
            </View>

            {item.cover_note ? (
              <Text style={[typography.bodySmall, styles.note, { color: colors.textSecondary }]}>
                “{item.cover_note}”
              </Text>
            ) : null}

            <Text style={[typography.caption, styles.meta, { color: colors.textMuted }]}>
              Applied {formatShortDate(item.created_at) || 'Recently'}
              {item.match_score ? ` • ${item.match_score}% match` : ''}
            </Text>

            <View style={styles.actionRow}>
              <AppButton
                title="Shortlist"
                size="sm"
                variant="secondary"
                onPress={() =>
                  updateStatusMutation.mutate({ applicationId: item.id, status: 'shortlisted' })
                }
              />
              <AppButton
                title="Interview"
                size="sm"
                variant="outline"
                onPress={() =>
                  updateStatusMutation.mutate({ applicationId: item.id, status: 'interviewing' })
                }
              />
              <AppButton
                title="Message"
                size="sm"
                onPress={() =>
                  router.push({
                    pathname: `/chat/${item.candidate_id}`,
                    params: { name: item.candidate_name, jobId: item.job_id },
                  })
                }
              />
            </View>
          </AppCard>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  listContent: { padding: 16, gap: 12, paddingBottom: 36 },
  headerContent: { gap: 14, marginBottom: 4 },
  heroCard: { padding: 18, gap: 8 },
  heroBadges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  heroTitle: { color: '#FFFFFF', marginTop: 4 },
  heroSub: { color: 'rgba(255,255,255,0.88)' },
  heroActions: { flexDirection: 'row', gap: 10, marginTop: 6 },
  heroBtn: { flex: 1 },
  heroOutlineBtn: { borderColor: 'rgba(255,255,255,0.45)', backgroundColor: 'transparent' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: { width: '48%', gap: 2 },
  appHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  appIdentity: { flex: 1, gap: 2 },
  note: { marginTop: 8, fontStyle: 'italic' },
  meta: { marginTop: 6 },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
});
