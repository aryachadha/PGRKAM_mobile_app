import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useTheme } from '../../theme';
import { useAuthStore } from '../../store/authStore';
import { useNotificationStore } from '../../store/notificationStore';
import { APP_INFO } from '../../constants';
import {
  formatCategoryLabel,
  formatEmploymentType,
  formatSalaryRange,
  formatShortDate,
  formatDistance,
} from '../../utils/formatters';
import {
  AppButton,
  AppCard,
  AppHeader,
  AppInput,
  ErrorState,
  JobCard,
  LoadingState,
  LocationBadge,
  StatusBadge,
} from '../../components';
import { LocationSelectorSheet } from '../maps/LocationSelectorSheet';
import { NotificationCenterModal } from '../notifications/NotificationCenterModal';
import {
  useActiveCoordinates,
  useApplicationsQuery,
  useCandidateNotificationsQuery,
  useOpportunitiesQuery,
  useRecentlyViewedQuery,
  useSavedJobsQuery,
  useToggleSaveMutation,
} from './useCandidateData';

function SectionHeader({ title, actionLabel = 'See All', onAction }) {
  const { colors, typography } = useTheme();
  return (
    <View style={styles.sectionHeader}>
      <Text style={[typography.h3, { color: colors.textPrimary }]}>{title}</Text>
      {onAction ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={[typography.bodyMedium, { color: colors.primary }]}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function CandidateHomeScreen() {
  const router = useRouter();
  const { colors, typography, radii } = useTheme();

  const profile = useAuthStore((state) => state.profile);
  const localInbox = useNotificationStore((state) => state.inbox);
  const { cityLabel, mode, searchRadiusKm } = useActiveCoordinates();

  const [searchText, setSearchText] = useState('');
  const [locSheetOpen, setLocSheetOpen] = useState(false);
  const [notifModalOpen, setNotifModalOpen] = useState(false);
  const [lastOpenedJob, setLastOpenedJob] = useState(null);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem('geocareer-last-opened-job')
      .then((raw) => {
        if (!active || !raw) return;
        const parsed = JSON.parse(raw);
        if (parsed?.id && parsed?.title) setLastOpenedJob(parsed);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const oppQuery = useOpportunitiesQuery();
  const savedQuery = useSavedJobsQuery();
  const appsQuery = useApplicationsQuery();
  const recentQuery = useRecentlyViewedQuery();
  const notifQuery = useCandidateNotificationsQuery();
  const toggleSaveMutation = useToggleSaveMutation();

  const items = useMemo(() => oppQuery.data?.items || [], [oppQuery.data]);
  const source = oppQuery.data?.source || 'demo';
  const savedIds = savedQuery.data || [];
  const applications = appsQuery.data || [];
  const recentlyViewed = recentQuery.data || [];
  const notifications = notifQuery.data || [];

  const recommended = useMemo(
    () =>
      [...items].sort((a, b) => (b.matchPercentage ?? 0) - (a.matchPercentage ?? 0)).slice(0, 5),
    [items]
  );

  const nearby = useMemo(
    () => [...items].sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999)).slice(0, 5),
    [items]
  );

  const skillMatched = useMemo(
    () => items.filter((item) => (item.matchedSkills || []).length > 0),
    [items]
  );

  const gigs = useMemo(() => items.filter((item) => item.category === 'gig'), [items]);
  const skillPrograms = useMemo(() => items.filter((item) => item.category === 'skill'), [items]);
  const counsellingPrograms = useMemo(
    () => items.filter((item) => item.category === 'counselling'),
    [items]
  );

  const firstName = (profile?.full_name || 'Explorer').split(' ')[0];

  const openJobDetails = (jobId) => {
    router.push(`/(candidate)/job/${jobId}`);
  };

  const handleSearchSubmit = () => {
    router.push({
      pathname: '/(candidate)/explore',
      params: { q: searchText.trim() },
    });
  };

  if (oppQuery.isLoading && items.length === 0) {
    return <LoadingState message="Finding opportunities near you..." />;
  }

  if (oppQuery.isError && items.length === 0) {
    return (
      <View
        style={[
          styles.root,
          { backgroundColor: colors.background, justifyContent: 'center', padding: 20 },
        ]}
      >
        <ErrorState onRetry={() => oppQuery.refetch()} />
      </View>
    );
  }

  const renderCard = (job, horizontal = false) => (
    <JobCard
      key={job.id}
      title={job.title}
      company={job.company}
      salary={formatSalaryRange(job.salary_min, job.salary_max, job.salary_period)}
      location={job.city}
      distance={formatDistance(job.distanceKm)}
      experience={
        job.min_experience_years > 0 ? `${job.min_experience_years}+ yrs exp` : 'Fresher friendly'
      }
      jobType={formatEmploymentType(job.employment_type)}
      categoryLabel={formatCategoryLabel(job.category)}
      skills={job.skills || []}
      postedAt={formatShortDate(job.posted_at)}
      deadline={formatShortDate(job.deadline_at)}
      isSaved={savedIds.includes(job.id)}
      isSample={job.is_demo}
      matchPercentage={job.matchPercentage}
      onToggleSave={() =>
        toggleSaveMutation.mutate({ jobId: job.id, isSaved: savedIds.includes(job.id) })
      }
      onPress={() => openJobDetails(job.id)}
      style={horizontal ? styles.horizontalCard : undefined}
    />
  );

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <AppHeader
        title={`Hello, ${firstName}`}
        subtitle="Punjab Employment & Career Radar"
        showThemeToggle
        rightAction={
          <Pressable
            onPress={() => setNotifModalOpen(true)}
            style={[
              styles.notifBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radii.md,
              },
            ]}
            accessibilityLabel="Open notification center"
          >
            <Ionicons name="notifications-outline" size={20} color={colors.textPrimary} />
            {notifications.some((n) => !n.is_read) || localInbox.some((n) => !n.is_read) ? (
              <View style={[styles.unreadDot, { backgroundColor: colors.error }]} />
            ) : null}
          </Pressable>
        }
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={oppQuery.isRefetching} onRefresh={() => oppQuery.refetch()} />
        }
      >
        <View style={styles.locSearchRow}>
          <LocationBadge
            location={cityLabel}
            distance={searchRadiusKm ? `${searchRadiusKm} km` : 'All Punjab'}
            isLiveGps={mode === 'gps'}
            onPress={() => setLocSheetOpen(true)}
          />
          {source !== 'supabase' ? <StatusBadge label="Demo Catalog" tone="warning" /> : null}
        </View>

        <AppInput
          placeholder="Search jobs, companies, or skills..."
          value={searchText}
          onChangeText={setSearchText}
          returnKeyType="search"
          onSubmitEditing={handleSearchSubmit}
          leftIcon={<Ionicons name="search" size={18} color={colors.textSecondary} />}
          rightIcon={
            <Pressable onPress={handleSearchSubmit} hitSlop={8}>
              <Ionicons name="arrow-forward-circle" size={22} color={colors.primary} />
            </Pressable>
          }
        />

        <LinearGradient
          colors={colors.gradients.hero}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.summaryCard, { borderRadius: radii.lg }]}
        >
          <View style={styles.summaryTop}>
            <Text style={[typography.overline, styles.summaryOverline]}>YOUR ACTIVITY</Text>
            <AppButton
              title="Open AR"
              size="sm"
              variant="accent"
              onPress={() => router.push('/(candidate)/ar-camera')}
              leftIcon={<Ionicons name="scan" size={15} color="#FFFFFF" />}
            />
          </View>
          <View style={styles.statsGrid}>
            <Pressable style={styles.statItem} onPress={() => router.push('/(candidate)/saved')}>
              <Text style={[typography.stat, styles.statNum]}>{savedIds.length}</Text>
              <Text style={[typography.caption, styles.statLabel]}>Saved</Text>
            </Pressable>
            <Pressable style={styles.statItem} onPress={() => router.push('/(candidate)/saved')}>
              <Text style={[typography.stat, styles.statNum]}>{applications.length}</Text>
              <Text style={[typography.caption, styles.statLabel]}>Applied</Text>
            </Pressable>
            <Pressable style={styles.statItem} onPress={() => router.push('/(candidate)/saved')}>
              <Text style={[typography.stat, styles.statNum]}>{recentlyViewed.length}</Text>
              <Text style={[typography.caption, styles.statLabel]}>Viewed</Text>
            </Pressable>
          </View>
        </LinearGradient>

        {lastOpenedJob ? (
          <AppCard padding={12} onPress={() => openJobDetails(lastOpenedJob.id)}>
            <View style={styles.resumeRow}>
              <Ionicons name="time-outline" size={18} color={colors.primary} />
              <View style={styles.resumeCopy}>
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  RESUME LAST VIEWED
                </Text>
                <Text
                  numberOfLines={1}
                  style={[typography.bodyMedium, { color: colors.textPrimary }]}
                >
                  {lastOpenedJob.title} • {lastOpenedJob.company}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
            </View>
          </AppCard>
        ) : null}

        {source !== 'supabase' ? (
          <AppCard padding={12}>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {APP_INFO.demoNotice}
            </Text>
          </AppCard>
        ) : null}

        <SectionHeader
          title="Recommended For You"
          onAction={() =>
            router.push({ pathname: '/(candidate)/explore', params: { sort: 'relevance' } })
          }
        />
        <FlatList
          data={recommended}
          keyExtractor={(item) => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalList}
          renderItem={({ item }) => renderCard(item, true)}
        />

        <SectionHeader
          title={`Nearby ${cityLabel}`}
          onAction={() =>
            router.push({ pathname: '/(candidate)/explore', params: { sort: 'distance' } })
          }
        />
        <FlatList
          data={nearby}
          keyExtractor={(item) => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalList}
          renderItem={({ item }) => renderCard(item, true)}
        />

        {skillMatched.length > 0 ? (
          <>
            <SectionHeader
              title="Matching Your Skills"
              onAction={() => router.push('/(candidate)/profile')}
              actionLabel="Edit Skills"
            />
            <View style={styles.verticalGap}>
              {skillMatched.slice(0, 2).map((job) => renderCard(job, false))}
            </View>
          </>
        ) : null}

        {gigs.length > 0 ? (
          <>
            <SectionHeader
              title="Nearby Gig Opportunities"
              onAction={() =>
                router.push({ pathname: '/(candidate)/explore', params: { cat: 'gig' } })
              }
            />
            <View style={styles.verticalGap}>
              {gigs.slice(0, 2).map((job) => renderCard(job, false))}
            </View>
          </>
        ) : null}

        {skillPrograms.length > 0 ? (
          <>
            <SectionHeader
              title="Skill Development Programs"
              onAction={() =>
                router.push({ pathname: '/(candidate)/explore', params: { cat: 'skill' } })
              }
            />
            <View style={styles.verticalGap}>
              {skillPrograms.slice(0, 2).map((job) => renderCard(job, false))}
            </View>
          </>
        ) : null}

        {counsellingPrograms.length > 0 ? (
          <>
            <SectionHeader
              title="Foreign Counselling Initiatives"
              onAction={() =>
                router.push({ pathname: '/(candidate)/explore', params: { cat: 'counselling' } })
              }
            />
            <View style={styles.verticalGap}>
              {counsellingPrograms.slice(0, 2).map((job) => renderCard(job, false))}
            </View>
          </>
        ) : null}

        {recentlyViewed.length > 0 ? (
          <>
            <SectionHeader
              title="Recently Viewed"
              onAction={() => router.push('/(candidate)/saved')}
            />
            <View style={styles.verticalGap}>
              {recentlyViewed.slice(0, 2).map((job) => renderCard(job, false))}
            </View>
          </>
        ) : null}
      </ScrollView>

      <LocationSelectorSheet visible={locSheetOpen} onClose={() => setLocSheetOpen(false)} />

      <NotificationCenterModal
        visible={notifModalOpen}
        onClose={() => setNotifModalOpen(false)}
        remoteNotifications={notifications}
        opportunities={items}
        savedIds={savedIds}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { padding: 16, gap: 14, paddingBottom: 36 },
  locSearchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  notifBtn: {
    width: 40,
    height: 40,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 99,
  },
  summaryCard: { padding: 18, gap: 14 },
  summaryTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryOverline: { color: 'rgba(255,255,255,0.8)' },
  statsGrid: { flexDirection: 'row', justifyContent: 'space-between' },
  statItem: { flex: 1 },
  statNum: { color: '#FFFFFF' },
  statLabel: { color: 'rgba(255,255,255,0.85)' },
  resumeRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  resumeCopy: { flex: 1, gap: 2 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  horizontalList: { gap: 12, paddingRight: 8 },
  horizontalCard: { width: 300 },
  verticalGap: { gap: 12 },
  hubChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  modalRoot: { flex: 1, paddingHorizontal: 16 },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
  },
  modalScroll: { gap: 12, paddingBottom: 32 },
});
