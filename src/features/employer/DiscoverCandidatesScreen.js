import React, { useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '../../theme';
import { DEFAULT_SKILLS } from '../../services/profileService';
import { formatDistance } from '../../utils/formatters';
import { loadNativeMapComponents } from '../../utils/mapsSafety';
import {
  AppButton,
  AppCard,
  AppHeader,
  CandidateCard,
  CustomModal,
  EmptyState,
  ErrorState,
  FilterBottomSheet,
  InteractiveMapFallback,
  LoadingState,
  LocationBadge,
  MapMarker,
  SkillChip,
  StatusBadge,
} from '../../components';
import {
  useDiscoverCandidatesQuery,
  useEmployerJobsQuery,
  useRealtimeEmployerUpdates,
} from './useEmployerData';

const RADII = [10, 25, 50, 100];
const EXP_LEVELS = [
  { label: 'Any', value: 0 },
  { label: '1+ yrs', value: 1 },
  { label: '2+ yrs', value: 2 },
  { label: '3+ yrs', value: 3 },
];
const EDU_LEVELS = ['all', '10th', 'ITI', 'Graduate'];

export function DiscoverCandidatesScreen() {
  const router = useRouter();
  const { colors, typography } = useTheme();
  const jobsQuery = useEmployerJobsQuery();
  const { isRealtimeConnected } = useRealtimeEmployerUpdates();

  const jobs = useMemo(() => jobsQuery.data || [], [jobsQuery.data]);
  const [selectedJobId, setSelectedJobId] = useState(null);
  const [radiusKm, setRadiusKm] = useState(25);
  const [requiredSkills, setRequiredSkills] = useState([]);
  const [minExperience, setMinExperience] = useState(0);
  const [educationFilter, setEducationFilter] = useState('all');
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'map'
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState(null);

  const activeJob = useMemo(
    () => jobs.find((j) => j.id === selectedJobId) || jobs[0] || null,
    [jobs, selectedJobId]
  );

  const candidatesQuery = useDiscoverCandidatesQuery({
    job: activeJob,
    radiusKm,
    requiredSkills,
    minExperience,
    educationFilter,
  });

  const candidates = candidatesQuery.data || [];

  const toggleSkillFilter = (skill) => {
    setRequiredSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  };

  if (jobsQuery.isLoading && jobs.length === 0) {
    return <LoadingState message="Loading employer jobs..." />;
  }

  if ((jobsQuery.isError || candidatesQuery.isError) && candidates.length === 0) {
    return (
      <ErrorState
        title="Unable to load candidate matches"
        message={
          jobsQuery.error?.message ||
          candidatesQuery.error?.message ||
          'Check your connection and retry.'
        }
        onRetry={() => {
          jobsQuery.refetch();
          candidatesQuery.refetch();
        }}
      />
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Discover Candidates"
        subtitle={`${candidates.length} consented matches`}
        showThemeToggle
        rightAction={
          <AppButton
            title="Filters"
            size="sm"
            variant="secondary"
            onPress={() => setFiltersOpen(true)}
            leftIcon={<Ionicons name="options-outline" size={16} color={colors.primary} />}
          />
        }
      />

      <View style={styles.controlsWrap}>
        <View style={styles.statusRow}>
          <StatusBadge
            label={isRealtimeConnected ? 'Realtime Sync Active' : 'Privacy-Safe Preview'}
            tone="accent"
          />
          <View style={styles.modeRow}>
            <SkillChip
              label="List"
              selected={viewMode === 'list'}
              onPress={() => setViewMode('list')}
            />
            <SkillChip
              label="Map"
              selected={viewMode === 'map'}
              onPress={() => setViewMode('map')}
            />
          </View>
        </View>

        {jobs.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.jobChips}
          >
            {jobs.map((job) => (
              <SkillChip
                key={job.id}
                label={`${job.title} (${job.city})`}
                selected={activeJob?.id === job.id}
                onPress={() => setSelectedJobId(job.id)}
              />
            ))}
          </ScrollView>
        ) : null}

        {activeJob ? (
          <LocationBadge
            location={activeJob.location_name || activeJob.city}
            distance={`${radiusKm} km radius`}
          />
        ) : null}
      </View>

      {!activeJob ? (
        <View style={styles.emptyPad}>
          <EmptyState
            icon="briefcase-outline"
            title="Create a job listing first"
            description="Select or create a job so GeoCareer AR can match nearby consented candidates to its coordinates and skills."
            actionLabel="Go to Jobs"
            onAction={() => router.push('/(employer)/jobs')}
          />
        </View>
      ) : viewMode === 'map' ? (
        <View style={styles.mapWrap}>
          {(() => {
            const nativeMaps = loadNativeMapComponents();
            const NativeMapView = nativeMaps?.MapView;
            const NativeCircle = nativeMaps?.Circle;
            const NativeMarker = nativeMaps?.Marker;

            if (!NativeMapView) {
              return (
                <InteractiveMapFallback
                  title={`Candidate Map Ready (${candidates.length} coarse pins)`}
                  subtitle={`${activeJob.location_name || activeJob.city} • ${radiusKm} km radius`}
                  selectedId={selectedCandidate?.candidate_id}
                  onSelectPin={(pin) => {
                    const match = candidates.find((c) => c.candidate_id === pin.id);
                    if (match) setSelectedCandidate(match);
                  }}
                  pins={candidates.map((cand) => ({
                    id: cand.candidate_id,
                    type: 'candidate',
                    label: `${cand.matchPercentage}%`,
                    title: cand.display_name,
                    distanceLabel: cand.coarse_city || formatDistance(cand.distanceKm),
                  }))}
                />
              );
            }

            return (
              <NativeMapView
                style={StyleSheet.absoluteFill}
                initialRegion={{
                  latitude: activeJob.latitude || 30.7333,
                  longitude: activeJob.longitude || 76.7794,
                  latitudeDelta: Math.max(0.08, (radiusKm / 111) * 2.4),
                  longitudeDelta: Math.max(0.08, (radiusKm / 111) * 2.4),
                }}
              >
                {NativeCircle ? (
                  <NativeCircle
                    center={{
                      latitude: activeJob.latitude || 30.7333,
                      longitude: activeJob.longitude || 76.7794,
                    }}
                    radius={radiusKm * 1000}
                    strokeColor="rgba(81, 70, 229, 0.55)"
                    fillColor="rgba(81, 70, 229, 0.10)"
                  />
                ) : null}

                {NativeMarker ? (
                  <NativeMarker
                    coordinate={{
                      latitude: activeJob.latitude || 30.7333,
                      longitude: activeJob.longitude || 76.7794,
                    }}
                    title={activeJob.title}
                  >
                    <MapMarker type={activeJob.category || 'job'} label="Job Site" selected />
                  </NativeMarker>
                ) : null}

                {NativeMarker
                  ? candidates.map((cand) => (
                      <NativeMarker
                        key={cand.candidate_id}
                        coordinate={{
                          latitude: cand.coarse_latitude || 30.73,
                          longitude: cand.coarse_longitude || 76.78,
                        }}
                        onPress={() => setSelectedCandidate(cand)}
                      >
                        <MapMarker type="candidate" label={`${cand.matchPercentage}%`} />
                      </NativeMarker>
                    ))
                  : null}
              </NativeMapView>
            );
          })()}
        </View>
      ) : (
        <FlatList
          data={candidates}
          keyExtractor={(item) => item.candidate_id}
          contentContainerStyle={styles.listContent}
          onRefresh={() => candidatesQuery.refetch()}
          refreshing={candidatesQuery.isRefetching}
          ListEmptyComponent={
            <EmptyState
              icon="people-outline"
              title="No matching candidates in this radius"
              description="Try expanding your search radius or adjusting experience and skill filters."
              actionLabel="Expand to 100 km"
              onAction={() => {
                setRadiusKm(100);
                setRequiredSkills([]);
                setMinExperience(0);
                setEducationFilter('all');
              }}
            />
          }
          renderItem={({ item }) => (
            <CandidateCard
              displayName={item.display_name}
              headline={item.headline}
              experience={`${item.experience_years ?? 0} yrs exp`}
              education={item.education}
              areaLabel={item.coarse_city}
              distance={formatDistance(item.distanceKm)}
              matchPercentage={item.matchPercentage}
              skills={item.skills || []}
              availability={
                item.availability_status === 'available' ? 'Available Now' : 'Open to Offers'
              }
              hasConsent={item.hasConsent}
              onPress={() => setSelectedCandidate(item)}
            />
          )}
        />
      )}

      <FilterBottomSheet
        visible={filtersOpen}
        title="Candidate Discovery Filters"
        onClose={() => setFiltersOpen(false)}
        onReset={() => {
          setRadiusKm(25);
          setRequiredSkills([]);
          setMinExperience(0);
          setEducationFilter('all');
        }}
        onApply={() => setFiltersOpen(false)}
      >
        <Text style={[typography.caption, { color: colors.textSecondary }]}>SEARCH RADIUS</Text>
        <View style={styles.chipWrap}>
          {RADII.map((r) => (
            <SkillChip
              key={r}
              label={`${r} km`}
              selected={radiusKm === r}
              onPress={() => setRadiusKm(r)}
            />
          ))}
        </View>

        <Text style={[typography.caption, { color: colors.textSecondary }]}>MIN EXPERIENCE</Text>
        <View style={styles.chipWrap}>
          {EXP_LEVELS.map((exp) => (
            <SkillChip
              key={exp.label}
              label={exp.label}
              selected={minExperience === exp.value}
              onPress={() => setMinExperience(exp.value)}
            />
          ))}
        </View>

        <Text style={[typography.caption, { color: colors.textSecondary }]}>EDUCATION</Text>
        <View style={styles.chipWrap}>
          {EDU_LEVELS.map((ed) => (
            <SkillChip
              key={ed}
              label={ed === 'all' ? 'Any' : ed}
              selected={educationFilter === ed}
              onPress={() => setEducationFilter(ed)}
            />
          ))}
        </View>

        <Text style={[typography.caption, { color: colors.textSecondary }]}>REQUIRED SKILLS</Text>
        <View style={styles.chipWrap}>
          {DEFAULT_SKILLS.map((skill) => (
            <SkillChip
              key={skill}
              label={skill}
              selected={requiredSkills.includes(skill)}
              onPress={() => toggleSkillFilter(skill)}
            />
          ))}
        </View>
      </FilterBottomSheet>

      <CustomModal
        visible={Boolean(selectedCandidate)}
        title={selectedCandidate?.display_name || 'Candidate'}
        description={`${selectedCandidate?.headline || ''} • ${selectedCandidate?.coarse_city || ''} (${formatDistance(selectedCandidate?.distanceKm)})`}
        icon="person-circle-outline"
        confirmLabel="Message Candidate"
        cancelLabel="Close"
        onConfirm={() => {
          const cand = selectedCandidate;
          setSelectedCandidate(null);
          router.push({
            pathname: `/chat/${cand.candidate_id}`,
            params: {
              name: cand.display_name,
              jobId: activeJob?.id || '',
            },
          });
        }}
        onClose={() => setSelectedCandidate(null)}
      >
        {selectedCandidate ? (
          <AppCard padding={12} elevated={false} style={styles.modalCard}>
            <Text style={[typography.caption, { color: colors.success }]}>
              {selectedCandidate.matchPercentage}% Match • {selectedCandidate.experience_years ?? 0}{' '}
              yrs exp • {selectedCandidate.education}
            </Text>
            <View style={[styles.chipWrap, styles.modalSkills]}>
              {(selectedCandidate.skills || []).map((skill) => (
                <SkillChip
                  key={skill}
                  label={skill}
                  matched={(selectedCandidate.matchedSkills || []).includes(skill)}
                />
              ))}
            </View>
          </AppCard>
        ) : null}
      </CustomModal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  controlsWrap: { paddingHorizontal: 16, paddingTop: 12, gap: 10 },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modeRow: { flexDirection: 'row', gap: 6 },
  jobChips: { gap: 8, paddingVertical: 2 },
  listContent: { padding: 16, gap: 12, paddingBottom: 36 },
  emptyPad: { flex: 1, justifyContent: 'center', padding: 20 },
  mapWrap: { flex: 1, marginTop: 10 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  modalCard: { marginBottom: 8 },
  modalSkills: { marginTop: 8 },
});
