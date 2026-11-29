import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../../theme';
import {
  formatCategoryLabel,
  formatDistance,
  formatEmploymentType,
  formatSalaryRange,
  formatShortDate,
} from '../../utils/formatters';
import {
  AppButton,
  AppCard,
  AppHeader,
  CustomModal,
  EmptyState,
  ErrorState,
  JobCard,
  LoadingState,
  SkillChip,
  StatusBadge,
} from '../../components';
import {
  useApplicationsQuery,
  useOpportunitiesQuery,
  useRecentlyViewedQuery,
  useSavedJobsQuery,
  useToggleSaveMutation,
  useWithdrawApplicationMutation,
} from './useCandidateData';

const TABS = [
  { id: 'saved', label: 'Saved Jobs' },
  { id: 'applications', label: 'Applications' },
  { id: 'recent', label: 'Recently Viewed' },
];

const APP_STATUS_TONES = {
  submitted: 'primary',
  shortlisted: 'accent',
  interviewing: 'warning',
  hired: 'success',
  rejected: 'error',
  withdrawn: 'neutral',
};

export function SavedAndApplicationsScreen() {
  const router = useRouter();
  const { colors, typography } = useTheme();
  const [activeTab, setActiveTab] = useState('saved');
  const [withdrawTarget, setWithdrawTarget] = useState(null);

  const oppQuery = useOpportunitiesQuery();
  const savedQuery = useSavedJobsQuery();
  const appsQuery = useApplicationsQuery();
  const recentQuery = useRecentlyViewedQuery();
  const toggleSaveMutation = useToggleSaveMutation();
  const withdrawMutation = useWithdrawApplicationMutation();

  const allItems = useMemo(() => oppQuery.data?.items || [], [oppQuery.data]);
  const savedIds = useMemo(() => savedQuery.data || [], [savedQuery.data]);
  const applications = appsQuery.data || [];
  const recentlyViewed = recentQuery.data || [];

  const savedJobs = useMemo(
    () => allItems.filter((job) => savedIds.includes(job.id)),
    [allItems, savedIds]
  );

  const handleConfirmWithdraw = async () => {
    if (!withdrawTarget) return;
    await withdrawMutation.mutateAsync(withdrawTarget);
    setWithdrawTarget(null);
  };

  const activeData =
    activeTab === 'saved'
      ? savedJobs
      : activeTab === 'applications'
        ? applications
        : recentlyViewed;

  const isLoading =
    (oppQuery.isLoading || savedQuery.isLoading || appsQuery.isLoading) && activeData.length === 0;
  const isError =
    (oppQuery.isError || savedQuery.isError || appsQuery.isError) && activeData.length === 0;

  if (isLoading) {
    return <LoadingState message="Loading saved jobs & applications..." />;
  }

  if (isError) {
    return (
      <ErrorState
        title="Unable to load saved items"
        message="Check your connection and retry loading saved opportunities and applications."
        onRetry={() => {
          oppQuery.refetch();
          savedQuery.refetch();
          appsQuery.refetch();
          recentQuery.refetch();
        }}
      />
    );
  }

  const renderEmpty = () => {
    if (activeTab === 'saved') {
      return (
        <EmptyState
          icon="bookmark-outline"
          title="No saved jobs yet"
          description="Tap the bookmark icon on any opportunity to save it for quick offline access."
          actionLabel="Explore Jobs"
          onAction={() => router.push('/(candidate)/explore')}
        />
      );
    }
    if (activeTab === 'applications') {
      return (
        <EmptyState
          icon="document-text-outline"
          title="No applications submitted"
          description="Apply directly inside GeoCareer AR to track your status updates here."
          actionLabel="Find Opportunities"
          onAction={() => router.push('/(candidate)/explore')}
        />
      );
    }
    return (
      <EmptyState
        icon="time-outline"
        title="No recently viewed items"
        description="Opportunities you open will be cached here automatically."
        actionLabel="Discover Nearby"
        onAction={() => router.push('/(candidate)/explore')}
      />
    );
  };

  const renderItem = ({ item }) => {
    if (activeTab === 'applications') {
      return (
        <AppCard onPress={() => router.push(`/(candidate)/job/${item.job_id}`)}>
          <View style={styles.appTop}>
            <View style={styles.appInfo}>
              <Text style={[typography.h3, { color: colors.textPrimary }]}>{item.title}</Text>
              <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
                {item.company} {item.city ? `• ${item.city}` : ''}
              </Text>
            </View>
            <StatusBadge
              label={item.status.toUpperCase()}
              tone={APP_STATUS_TONES[item.status] || 'primary'}
            />
          </View>

          {item.cover_note ? (
            <Text
              numberOfLines={2}
              style={[typography.bodySmall, styles.coverNote, { color: colors.textSecondary }]}
            >
              Note: {item.cover_note}
            </Text>
          ) : null}

          <View style={styles.appFooter}>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              Applied {formatShortDate(item.created_at) || 'Recently'}
              {item.match_score ? ` • ${item.match_score}% match` : ''}
            </Text>
            <View style={styles.appActions}>
              <AppButton
                title="Message"
                size="sm"
                variant="secondary"
                onPress={() =>
                  router.push({
                    pathname: `/chat/${item.employer_id || item.job_id}`,
                    params: { name: item.company, jobId: item.job_id },
                  })
                }
              />
              {item.status !== 'withdrawn' && item.status !== 'hired' ? (
                <AppButton
                  title="Withdraw"
                  size="sm"
                  variant="outline"
                  onPress={() => setWithdrawTarget(item)}
                />
              ) : null}
            </View>
          </View>
        </AppCard>
      );
    }

    return (
      <JobCard
        title={item.title}
        company={item.company}
        salary={formatSalaryRange(item.salary_min, item.salary_max, item.salary_period)}
        location={item.city}
        distance={formatDistance(item.distanceKm)}
        jobType={formatEmploymentType(item.employment_type)}
        categoryLabel={formatCategoryLabel(item.category)}
        skills={item.skills || []}
        isSaved={savedIds.includes(item.id)}
        isSample={item.is_demo}
        matchPercentage={item.matchPercentage}
        onToggleSave={() =>
          toggleSaveMutation.mutate({ jobId: item.id, isSaved: savedIds.includes(item.id) })
        }
        onPress={() => router.push(`/(candidate)/job/${item.id}`)}
      />
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Saved & Applications"
        subtitle="Offline-cached bookmarks & status tracking"
        showThemeToggle
      />

      <View style={styles.tabBar}>
        {TABS.map((t) => (
          <SkillChip
            key={t.id}
            label={
              t.id === 'saved'
                ? `${t.label} (${savedJobs.length})`
                : t.id === 'applications'
                  ? `${t.label} (${applications.length})`
                  : `${t.label} (${recentlyViewed.length})`
            }
            selected={activeTab === t.id}
            onPress={() => setActiveTab(t.id)}
          />
        ))}
      </View>

      <FlatList
        data={activeData}
        keyExtractor={(item) => (activeTab === 'applications' ? item.job_id : item.id)}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        onRefresh={() => {
          oppQuery.refetch();
          savedQuery.refetch();
          appsQuery.refetch();
          recentQuery.refetch();
        }}
        refreshing={oppQuery.isRefetching || savedQuery.isRefetching || appsQuery.isRefetching}
        ListEmptyComponent={renderEmpty}
        renderItem={renderItem}
      />

      <CustomModal
        visible={Boolean(withdrawTarget)}
        title="Withdraw Application"
        description={`Withdraw your application for ${withdrawTarget?.title || 'this opportunity'}?`}
        icon="alert-circle-outline"
        tone="error"
        confirmLabel="Withdraw"
        onConfirm={handleConfirmWithdraw}
        onClose={() => setWithdrawTarget(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  tabBar: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, paddingTop: 12 },
  scroll: { padding: 16, gap: 12, paddingBottom: 36 },
  appTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  appInfo: { flex: 1, gap: 2 },
  coverNote: { marginTop: 8 },
  appFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  appActions: {
    flexDirection: 'row',
    gap: 8,
  },
});
