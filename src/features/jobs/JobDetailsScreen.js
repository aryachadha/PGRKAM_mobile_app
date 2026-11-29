import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { useAuthStore } from '../../store/authStore';
import { useNotificationStore } from '../../store/notificationStore';
import { loadNativeMapComponents } from '../../utils/mapsSafety';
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
  InteractiveMapFallback,
  AppHeader,
  AppInput,
  CustomModal,
  EmptyState,
  ErrorState,
  LoadingState,
  LocationBadge,
  MapMarker,
  SkillChip,
  StatusBadge,
} from '../../components';
import {
  useApplicationsQuery,
  useApplyMutation,
  useOpportunityDetailQuery,
  useRecordJobViewMutation,
  useSavedJobsQuery,
  useToggleSaveMutation,
} from '../candidate/useCandidateData';

export function JobDetailsScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, typography, radii } = useTheme();
  const profile = useAuthStore((state) => state.profile);
  const setActiveScreen = useNotificationStore((state) => state.setActiveScreen);

  const detailQuery = useOpportunityDetailQuery(typeof id === 'string' ? id : '');
  const savedQuery = useSavedJobsQuery();
  const appsQuery = useApplicationsQuery();
  const toggleSaveMutation = useToggleSaveMutation();
  const applyMutation = useApplyMutation();
  const recordViewMutation = useRecordJobViewMutation();

  const recordedIdRef = useRef(null);
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [coverNote, setCoverNote] = useState('');
  const [resumeUrl, setResumeUrl] = useState(profile?.candidateProfile?.resume_url || '');
  const [applyError, setApplyError] = useState('');
  const [submitLifecycle, setSubmitLifecycle] = useState('idle'); // 'idle' | 'submitting' | 'submitted' | 'failed'
  const [draftRestored, setDraftRestored] = useState(false);

  const job = detailQuery.data;
  const draftKey = job?.id ? `geocareer-apply-draft:${job.id}` : null;
  const savedIds = savedQuery.data || [];
  const applications = appsQuery.data || [];

  const isSaved = job ? savedIds.includes(job.id) : false;
  const existingApp = job
    ? applications.find((a) => a.job_id === job.id && a.status !== 'withdrawn')
    : null;

  useEffect(() => {
    if (job?.id) {
      setActiveScreen('job', job.id);
    }
    return () => setActiveScreen(null, null);
  }, [job?.id, setActiveScreen]);

  useEffect(() => {
    if (job?.id && recordedIdRef.current !== job.id) {
      recordedIdRef.current = job.id;
      recordViewMutation.mutate(job);
      AsyncStorage.setItem(
        'geocareer-last-opened-job',
        JSON.stringify({
          id: job.id,
          title: job.title,
          company: job.company,
          city: job.city,
        })
      ).catch(() => {});
    }
  }, [job, recordViewMutation]);

  // Restore saved application draft from AsyncStorage (JSON.parse)
  useEffect(() => {
    if (!draftKey) return;
    AsyncStorage.getItem(draftKey)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed?.coverNote) setCoverNote(parsed.coverNote);
        if (parsed?.resumeUrl) setResumeUrl(parsed.resumeUrl);
        if (parsed?.coverNote || parsed?.resumeUrl) setDraftRestored(true);
      })
      .catch(() => {});
  }, [draftKey]);

  const persistDraft = (nextCover, nextResume) => {
    if (!draftKey) return;
    AsyncStorage.setItem(
      draftKey,
      JSON.stringify({ coverNote: nextCover, resumeUrl: nextResume })
    ).catch(() => {});
  };

  const handleOpenExternalLink = async () => {
    const url = job?.external_apply_url;
    if (!url || !/^https?:\/\//i.test(url)) {
      Alert.alert('Unavailable', 'No valid external application URL was provided.');
      return;
    }
    try {
      const supported = await Linking.canOpenURL(url);
      if (!supported) {
        Alert.alert('Cannot open link', url);
        return;
      }
      await Linking.openURL(url);
    } catch {
      Alert.alert('Link error', 'Unable to open the external website on this device.');
    }
  };

  const handleSubmitApplication = async () => {
    setApplyError('');
    setSubmitLifecycle('submitting');
    try {
      await applyMutation.mutateAsync({ job, coverNote, resumeUrl });
      setSubmitLifecycle('submitted');
      if (draftKey) await AsyncStorage.removeItem(draftKey);
      setApplyModalOpen(false);
      setCoverNote('');
      setDraftRestored(false);
    } catch (err) {
      setSubmitLifecycle('failed');
      setApplyError(err?.message || 'Unable to submit application.');
    }
  };

  const handleShareOpportunity = async () => {
    if (!job) return;
    try {
      await Share.share({
        title: job.title,
        message: `${job.title} at ${job.company} (${job.city}) — ${formatSalaryRange(
          job.salary_min,
          job.salary_max,
          job.salary_period
        )}. Discovered via GeoCareer AR (PGRKAM).`,
      });
    } catch {
      // User dismissed share sheet cleanly
    }
  };

  const handleOpenDirections = async () => {
    if (typeof job?.latitude !== 'number' || typeof job?.longitude !== 'number') return;
    const label = encodeURIComponent(job.location_name || job.title || 'Opportunity');
    const url = Platform.select({
      ios: `http://maps.apple.com/?ll=${job.latitude},${job.longitude}&q=${label}`,
      android: `geo:${job.latitude},${job.longitude}?q=${job.latitude},${job.longitude}(${label})`,
      default: `https://maps.google.com/?q=${job.latitude},${job.longitude}`,
    });
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        await Linking.openURL(`https://maps.google.com/?q=${job.latitude},${job.longitude}`);
      }
    } catch {
      Alert.alert('Maps unavailable', 'Could not launch external maps application.');
    }
  };

  if (detailQuery.isLoading) {
    return <LoadingState message="Loading opportunity details..." />;
  }

  if (detailQuery.isError) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <AppHeader
          title="Opportunity"
          onBack={() =>
            router.canGoBack?.() ? router.back() : router.replace('/(candidate)/home')
          }
        />
        <View style={styles.centerPad}>
          <ErrorState onRetry={() => detailQuery.refetch()} />
        </View>
      </View>
    );
  }

  if (!job) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <AppHeader
          title="Opportunity"
          onBack={() =>
            router.canGoBack?.() ? router.back() : router.replace('/(candidate)/home')
          }
        />
        <View style={styles.centerPad}>
          <EmptyState
            title="Opportunity not found"
            description="This listing may have expired or been removed."
            actionLabel="Browse Explore"
            onAction={() => router.replace('/(candidate)/explore')}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Opportunity Details"
        subtitle={job.company}
        onBack={() => (router.canGoBack?.() ? router.back() : router.replace('/(candidate)/home'))}
        showThemeToggle
        rightAction={
          <View style={styles.headerActionGroup}>
            <Pressable
              onPress={handleShareOpportunity}
              style={[
                styles.saveIconBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radii.md,
                },
              ]}
              accessibilityLabel="Share opportunity"
            >
              <Ionicons name="share-social-outline" size={20} color={colors.textPrimary} />
            </Pressable>
            <Pressable
              onPress={() => toggleSaveMutation.mutate({ jobId: job.id, isSaved })}
              style={[
                styles.saveIconBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radii.md,
                },
              ]}
              accessibilityLabel={isSaved ? 'Remove bookmark' : 'Bookmark opportunity'}
            >
              <Ionicons
                name={isSaved ? 'bookmark' : 'bookmark-outline'}
                size={20}
                color={isSaved ? colors.primary : colors.textPrimary}
              />
            </Pressable>
          </View>
        }
      />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <AppCard>
          <View style={styles.badgeRow}>
            <StatusBadge label={formatCategoryLabel(job.category)} tone="accent" />
            <StatusBadge
              label={formatEmploymentType(job.employment_type)}
              tone="primary"
              showDot={false}
            />
            {job.verified_employer ? <StatusBadge label="Verified" tone="success" /> : null}
            {job.is_demo ? <StatusBadge label="Demo Data" tone="warning" showDot={false} /> : null}
          </View>

          <Text style={[typography.h1, styles.title, { color: colors.textPrimary }]}>
            {job.title}
          </Text>
          <Text style={[typography.subtitle, { color: colors.textSecondary }]}>{job.company}</Text>

          <View style={styles.locWrap}>
            <LocationBadge
              location={job.location_name || job.city}
              distance={formatDistance(job.distanceKm)}
            />
          </View>

          <View style={[styles.factsGrid, { borderTopColor: colors.border }]}>
            <View style={styles.factCell}>
              <Text style={[typography.caption, { color: colors.textMuted }]}>COMPENSATION</Text>
              <Text style={[typography.bodyMedium, { color: colors.success }]}>
                {formatSalaryRange(job.salary_min, job.salary_max, job.salary_period)}
              </Text>
            </View>
            <View style={styles.factCell}>
              <Text style={[typography.caption, { color: colors.textMuted }]}>EXPERIENCE</Text>
              <Text style={[typography.bodyMedium, { color: colors.textPrimary }]}>
                {job.min_experience_years > 0 ? `${job.min_experience_years}+ yrs` : 'Fresher'}
              </Text>
            </View>
            <View style={styles.factCell}>
              <Text style={[typography.caption, { color: colors.textMuted }]}>VACANCIES</Text>
              <Text style={[typography.bodyMedium, { color: colors.textPrimary }]}>
                {job.vacancies}
              </Text>
            </View>
            <View style={styles.factCell}>
              <Text style={[typography.caption, { color: colors.textMuted }]}>DEADLINE</Text>
              <Text style={[typography.bodyMedium, { color: colors.textPrimary }]}>
                {formatShortDate(job.deadline_at) || 'Open'}
              </Text>
            </View>
          </View>
        </AppCard>

        <AppCard>
          <View style={styles.matchHeader}>
            <Text style={[typography.h3, { color: colors.textPrimary }]}>
              Relevance & Skill Fit
            </Text>
            <StatusBadge label={`${job.matchPercentage ?? 0}% Match`} tone="success" />
          </View>

          {job.locationRelevance ? (
            <Text style={[typography.caption, { color: colors.accent, marginTop: 4 }]}>
              Location Relevance: {job.locationRelevance} •{' '}
              {job.modelSource === 'ml-service' ? 'ML Service' : 'Local Baseline'}:{' '}
              {job.modelVersion || 'weighted-baseline-v1'}
            </Text>
          ) : null}

          {job.factorBreakdown ? (
            <View style={[styles.breakdownGrid, { borderColor: colors.border }]}>
              {[
                { key: 'skill', label: 'Skill' },
                { key: 'location', label: 'Location' },
                { key: 'experience', label: 'Exp' },
                { key: 'education', label: 'Edu' },
                { key: 'salary', label: 'Salary' },
                { key: 'category', label: 'Cat' },
              ].map((factor) => (
                <View key={factor.key} style={styles.breakdownItem}>
                  <Text style={[typography.caption, { color: colors.textMuted }]}>
                    {factor.label}
                  </Text>
                  <Text style={[typography.bodyMedium, { color: colors.primary }]}>
                    +{job.factorBreakdown[factor.key] ?? 0}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}

          {job.matchReasons?.length > 0 ? (
            <View style={styles.reasonsList}>
              {job.matchReasons.map((reason) => (
                <View key={reason} style={styles.reasonRow}>
                  <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                  <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
                    {reason}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}

          <Text style={[typography.caption, styles.subHeading, { color: colors.textSecondary }]}>
            REQUIRED SKILLS
          </Text>
          <View style={styles.chipsWrap}>
            {(job.skills || []).map((skill) => (
              <SkillChip
                key={skill}
                label={skill}
                matched={(job.matchedSkills || []).includes(skill)}
              />
            ))}
          </View>

          {job.missingSkills?.length > 0 ? (
            <Text style={[typography.caption, styles.missingNote, { color: colors.textMuted }]}>
              Skills to build: {job.missingSkills.join(', ')}
            </Text>
          ) : null}
        </AppCard>

        <AppCard>
          <Text style={[typography.h3, styles.cardHeading, { color: colors.textPrimary }]}>
            Role Description
          </Text>
          <Text style={[typography.body, styles.bodyText, { color: colors.textSecondary }]}>
            {job.description}
          </Text>

          {job.responsibilities ? (
            <>
              <Text style={[typography.h3, styles.subSectionTitle, { color: colors.textPrimary }]}>
                Key Responsibilities
              </Text>
              <Text
                style={[typography.bodySmall, styles.bodyText, { color: colors.textSecondary }]}
              >
                {job.responsibilities}
              </Text>
            </>
          ) : null}

          {job.qualifications ? (
            <>
              <Text style={[typography.h3, styles.subSectionTitle, { color: colors.textPrimary }]}>
                Required Qualifications
              </Text>
              <Text
                style={[typography.bodySmall, styles.bodyText, { color: colors.textSecondary }]}
              >
                {job.qualifications}
              </Text>
            </>
          ) : null}
        </AppCard>

        <AppCard>
          <Text style={[typography.h3, styles.cardHeading, { color: colors.textPrimary }]}>
            Organization & Location
          </Text>
          <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
            {job.company_description || `${job.company} • ${job.industry}`}
          </Text>
          <View
            style={[
              styles.mapPreviewBox,
              { backgroundColor: colors.surfaceMuted, borderRadius: radii.md },
            ]}
          >
            {(() => {
              const nativeMaps = loadNativeMapComponents();
              const NativeMapView = nativeMaps?.MapView;
              const NativeMarker = nativeMaps?.Marker;

              if (NativeMapView && NativeMarker && job.latitude && job.longitude) {
                return (
                  <NativeMapView
                    style={styles.miniMap}
                    scrollEnabled={false}
                    zoomEnabled={false}
                    initialRegion={{
                      latitude: job.latitude,
                      longitude: job.longitude,
                      latitudeDelta: 0.025,
                      longitudeDelta: 0.025,
                    }}
                  >
                    <NativeMarker coordinate={{ latitude: job.latitude, longitude: job.longitude }}>
                      <MapMarker type={job.category} label={job.city} selected />
                    </NativeMarker>
                  </NativeMapView>
                );
              }

              return (
                <InteractiveMapFallback
                  compact
                  pins={[{ id: job.id, type: job.category, label: job.city, selected: true }]}
                />
              );
            })()}
            <Text style={[typography.caption, styles.locCoords, { color: colors.textSecondary }]}>
              {job.location_name} ({job.latitude?.toFixed(4)}, {job.longitude?.toFixed(4)})
            </Text>
          </View>
          {typeof job.latitude === 'number' && typeof job.longitude === 'number' ? (
            <AppButton
              title="Open Directions in Maps"
              size="sm"
              variant="outline"
              onPress={handleOpenDirections}
              leftIcon={<Ionicons name="navigate-outline" size={16} color={colors.primary} />}
              style={styles.directionsBtn}
            />
          ) : null}
        </AppCard>
      </ScrollView>

      <View
        style={[
          styles.stickyFooter,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            paddingBottom: Math.max(insets.bottom, 12),
          },
        ]}
      >
        {job.external_apply_url ? (
          <AppButton
            title="External Link"
            variant="outline"
            onPress={handleOpenExternalLink}
            leftIcon={<Ionicons name="open-outline" size={16} color={colors.textPrimary} />}
            style={styles.footerBtn}
          />
        ) : null}

        <AppButton
          title={existingApp ? `Applied (${existingApp.status})` : 'Apply Now'}
          variant={existingApp ? 'secondary' : 'primary'}
          disabled={Boolean(existingApp)}
          onPress={() => setApplyModalOpen(true)}
          style={styles.footerBtn}
        />
      </View>

      <CustomModal
        visible={applyModalOpen}
        title={`Apply to ${job.title}`}
        description={`Submit your application to ${job.company}.`}
        icon="paper-plane-outline"
        confirmLabel={
          submitLifecycle === 'submitting'
            ? 'Sending...'
            : submitLifecycle === 'failed'
              ? 'Retry Submit'
              : 'Submit Application'
        }
        onConfirm={handleSubmitApplication}
        onClose={() => setApplyModalOpen(false)}
      >
        <View style={styles.modalInputs}>
          {draftRestored ? <StatusBadge label="Draft restored from device" tone="accent" /> : null}
          {submitLifecycle === 'submitting' ? (
            <StatusBadge label="Sending application..." tone="warning" />
          ) : submitLifecycle === 'failed' ? (
            <StatusBadge label="Submission failed • Retry below" tone="error" />
          ) : null}
          <AppInput
            label="Cover Note (Optional)"
            placeholder="Briefly mention your relevant experience..."
            multiline
            value={coverNote}
            onChangeText={(val) => {
              setCoverNote(val);
              persistDraft(val, resumeUrl);
            }}
          />
          <AppInput
            label="Resume URL (Optional)"
            placeholder="https://..."
            autoCapitalize="none"
            value={resumeUrl}
            onChangeText={(val) => {
              setResumeUrl(val);
              persistDraft(coverNote, val);
            }}
          />
          {applyError ? (
            <Text style={[typography.caption, { color: colors.error }]}>{applyError}</Text>
          ) : null}
        </View>
      </CustomModal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  centerPad: { flex: 1, justifyContent: 'center', padding: 20 },
  headerActionGroup: { flexDirection: 'row', gap: 8 },
  saveIconBtn: {
    width: 40,
    height: 40,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { padding: 16, gap: 14, paddingBottom: 110 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  title: { marginBottom: 4 },
  locWrap: { marginTop: 10 },
  factsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  factCell: { width: '46%', gap: 2 },
  matchHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  breakdownGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  breakdownItem: {
    width: '30%',
    gap: 1,
  },
  reasonsList: { marginTop: 10, gap: 6 },
  reasonRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  subHeading: { marginTop: 14, marginBottom: 8 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  missingNote: { marginTop: 10 },
  cardHeading: { marginBottom: 8 },
  subSectionTitle: { marginTop: 16, marginBottom: 6 },
  bodyText: { lineHeight: 22 },
  mapPreviewBox: {
    marginTop: 12,
    overflow: 'hidden',
    alignItems: 'center',
    gap: 8,
  },
  miniMap: {
    width: '100%',
    height: 150,
  },
  locCoords: {
    paddingHorizontal: 12,
    paddingBottom: 10,
  },
  directionsBtn: {
    marginTop: 10,
  },
  stickyFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  footerBtn: { flex: 1 },
  modalInputs: { width: '100%', gap: 12, marginBottom: 8 },
});
