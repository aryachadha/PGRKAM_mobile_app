import React, { useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '../../theme';
import { OPPORTUNITY_CATEGORIES } from '../../constants';
import { filterAndSortOpportunities } from '../../services/jobsService';
import {
  formatCategoryLabel,
  formatDistance,
  formatEmploymentType,
  formatSalaryRange,
  formatShortDate,
} from '../../utils/formatters';
import {
  AppButton,
  AppHeader,
  AppInput,
  EmptyState,
  ErrorState,
  FilterBottomSheet,
  JobCard,
  LoadingState,
  LocationBadge,
  SkillChip,
} from '../../components';
import { LocationSelectorSheet } from '../maps/LocationSelectorSheet';
import { OpportunityMapView } from '../maps/OpportunityMapView';
import { useLocationStore } from '../../store/locationStore';
import { useFilterStore } from '../../store/filterStore';
import {
  useActiveCoordinates,
  useOpportunitiesQuery,
  useSavedJobsQuery,
  useToggleSaveMutation,
} from '../candidate/useCandidateData';

const SORT_OPTIONS = [
  { id: 'relevance', label: 'Relevance' },
  { id: 'distance', label: 'Distance' },
  { id: 'newest', label: 'Newest' },
];

const DISTANCE_FILTERS = [
  { label: 'Any', value: null },
  { label: '5 km', value: 5 },
  { label: '10 km', value: 10 },
  { label: '25 km', value: 25 },
  { label: '50 km', value: 50 },
];

const SALARY_FILTERS = [
  { label: 'Any', value: null },
  { label: '₹15K+', value: 15000 },
  { label: '₹25K+', value: 25000 },
  { label: '₹35K+', value: 35000 },
];

const EXPERIENCE_FILTERS = [
  { label: 'Any', value: null },
  { label: 'Fresher (0 yrs)', value: 0 },
  { label: 'Up to 2 yrs', value: 2 },
  { label: 'Up to 5 yrs', value: 5 },
];

const EMPLOYMENT_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'full_time', label: 'Full-Time' },
  { id: 'part_time', label: 'Part-Time' },
  { id: 'gig', label: 'Gig Work' },
  { id: 'internship', label: 'Internship' },
  { id: 'training', label: 'Program' },
];

const EDUCATION_FILTERS = ['all', '10th', 'ITI', 'Graduate'];

export function ExploreJobsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { colors, typography } = useTheme();
  const { latitude, longitude, cityLabel, mode, searchRadiusKm } = useActiveCoordinates();
  const setSearchRadiusKm = useLocationStore((state) => state.setSearchRadiusKm);

  const storedCategory = useFilterStore((state) => state.category);
  const storedSortBy = useFilterStore((state) => state.sortBy);
  const minSalary = useFilterStore((state) => state.minSalary);
  const maxExperience = useFilterStore((state) => state.maxExperience);
  const employmentType = useFilterStore((state) => state.employmentType);
  const education = useFilterStore((state) => state.education);
  const viewMode = useFilterStore((state) => state.viewMode);
  const setFilterField = useFilterStore((state) => state.setFilterField);
  const resetStoredFilters = useFilterStore((state) => state.resetFilters);

  const [query, setQuery] = useState(typeof params.q === 'string' ? params.q : '');
  const category = typeof params.cat === 'string' ? params.cat : storedCategory;
  const sortBy = typeof params.sort === 'string' ? params.sort : storedSortBy;
  const setCategory = (val) => setFilterField('category', val);
  const setSortBy = (val) => setFilterField('sortBy', val);
  const setMinSalary = (val) => setFilterField('minSalary', val);
  const setMaxExperience = (val) => setFilterField('maxExperience', val);
  const setEmploymentType = (val) => setFilterField('employmentType', val);
  const setEducation = (val) => setFilterField('education', val);
  const setViewMode = (val) => setFilterField('viewMode', val);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [locSheetOpen, setLocSheetOpen] = useState(false);

  const oppQuery = useOpportunitiesQuery();
  const savedQuery = useSavedJobsQuery();
  const toggleSaveMutation = useToggleSaveMutation();

  const allItems = useMemo(() => oppQuery.data?.items || [], [oppQuery.data]);
  const savedIds = savedQuery.data || [];

  const filteredItems = useMemo(
    () =>
      filterAndSortOpportunities(allItems, {
        query,
        category,
        maxDistanceKm: searchRadiusKm,
        minSalary,
        maxExperience,
        employmentType,
        education,
        sortBy,
      }),
    [
      allItems,
      category,
      education,
      employmentType,
      maxExperience,
      minSalary,
      query,
      searchRadiusKm,
      sortBy,
    ]
  );

  const resetFilters = () => {
    setQuery('');
    setSearchRadiusKm(null);
    resetStoredFilters();
  };

  if (oppQuery.isLoading && allItems.length === 0) {
    return <LoadingState message="Loading Punjab opportunities..." />;
  }

  if (oppQuery.isError && allItems.length === 0) {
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

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Explore Opportunities"
        subtitle={`${filteredItems.length} results near ${cityLabel}`}
        showThemeToggle
        rightAction={
          <AppButton
            title="Filters"
            size="sm"
            variant="secondary"
            onPress={() => setSheetOpen(true)}
            leftIcon={<Ionicons name="options-outline" size={16} color={colors.primary} />}
          />
        }
      />

      <View style={styles.controlsWrap}>
        <AppInput
          placeholder="Search title, company, skills..."
          value={query}
          onChangeText={setQuery}
          leftIcon={<Ionicons name="search" size={18} color={colors.textSecondary} />}
          rightIcon={
            query ? (
              <Ionicons
                name="close-circle"
                size={18}
                color={colors.textSecondary}
                onPress={() => setQuery('')}
              />
            ) : null
          }
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {OPPORTUNITY_CATEGORIES.map((cat) => (
            <SkillChip
              key={cat.id}
              label={cat.label}
              selected={category === cat.id}
              onPress={() => setCategory(cat.id)}
            />
          ))}
        </ScrollView>

        <View style={styles.sortRow}>
          <LocationBadge
            location={cityLabel}
            distance={searchRadiusKm ? `${searchRadiusKm} km` : 'All'}
            isLiveGps={mode === 'gps'}
            onPress={() => setLocSheetOpen(true)}
          />
          <View style={styles.modeToggle}>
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

        <View style={styles.sortRow}>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>SORT BY:</Text>
          {SORT_OPTIONS.map((opt) => (
            <SkillChip
              key={opt.id}
              label={opt.label}
              selected={sortBy === opt.id}
              onPress={() => setSortBy(opt.id)}
            />
          ))}
        </View>
      </View>

      {viewMode === 'map' ? (
        <OpportunityMapView
          items={filteredItems}
          centerLat={latitude}
          centerLng={longitude}
          cityLabel={cityLabel}
          isLiveGps={mode === 'gps'}
          radiusKm={searchRadiusKm}
          savedIds={savedIds}
          onSelectJob={(jobId) => router.push(`/(candidate)/job/${jobId}`)}
          onToggleSave={(job) =>
            toggleSaveMutation.mutate({ jobId: job.id, isSaved: savedIds.includes(job.id) })
          }
          onOpenLocationSheet={() => setLocSheetOpen(true)}
        />
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          onRefresh={() => oppQuery.refetch()}
          refreshing={oppQuery.isRefetching}
          ListEmptyComponent={
            <EmptyState
              icon="search-outline"
              title="No matching opportunities"
              description="Try widening your distance radius or resetting active filters."
              actionLabel="Reset All Filters"
              onAction={resetFilters}
            />
          }
          renderItem={({ item }) => (
            <JobCard
              title={item.title}
              company={item.company}
              salary={formatSalaryRange(item.salary_min, item.salary_max, item.salary_period)}
              location={item.city}
              distance={formatDistance(item.distanceKm)}
              experience={
                item.min_experience_years > 0
                  ? `${item.min_experience_years}+ yrs exp`
                  : 'Fresher friendly'
              }
              jobType={formatEmploymentType(item.employment_type)}
              categoryLabel={formatCategoryLabel(item.category)}
              skills={item.skills || []}
              postedAt={formatShortDate(item.posted_at)}
              deadline={formatShortDate(item.deadline_at)}
              isSaved={savedIds.includes(item.id)}
              isSample={item.is_demo}
              matchPercentage={item.matchPercentage}
              onToggleSave={() =>
                toggleSaveMutation.mutate({ jobId: item.id, isSaved: savedIds.includes(item.id) })
              }
              onPress={() => router.push(`/(candidate)/job/${item.id}`)}
            />
          )}
        />
      )}

      <LocationSelectorSheet visible={locSheetOpen} onClose={() => setLocSheetOpen(false)} />

      <FilterBottomSheet
        visible={sheetOpen}
        title="Filter Opportunities"
        onClose={() => setSheetOpen(false)}
        onReset={resetFilters}
        onApply={() => setSheetOpen(false)}
      >
        <Text style={[typography.caption, { color: colors.textSecondary }]}>DISTANCE RADIUS</Text>
        <View style={styles.sheetChips}>
          {DISTANCE_FILTERS.map((f) => (
            <SkillChip
              key={f.label}
              label={f.label}
              selected={searchRadiusKm === f.value}
              onPress={() => setSearchRadiusKm(f.value)}
            />
          ))}
        </View>

        <Text style={[typography.caption, { color: colors.textSecondary }]}>MINIMUM SALARY</Text>
        <View style={styles.sheetChips}>
          {SALARY_FILTERS.map((f) => (
            <SkillChip
              key={f.label}
              label={f.label}
              selected={minSalary === f.value}
              onPress={() => setMinSalary(f.value)}
            />
          ))}
        </View>

        <Text style={[typography.caption, { color: colors.textSecondary }]}>EXPERIENCE LEVEL</Text>
        <View style={styles.sheetChips}>
          {EXPERIENCE_FILTERS.map((f) => (
            <SkillChip
              key={f.label}
              label={f.label}
              selected={maxExperience === f.value}
              onPress={() => setMaxExperience(f.value)}
            />
          ))}
        </View>

        <Text style={[typography.caption, { color: colors.textSecondary }]}>EMPLOYMENT TYPE</Text>
        <View style={styles.sheetChips}>
          {EMPLOYMENT_FILTERS.map((f) => (
            <SkillChip
              key={f.id}
              label={f.label}
              selected={employmentType === f.id}
              onPress={() => setEmploymentType(f.id)}
            />
          ))}
        </View>

        <Text style={[typography.caption, { color: colors.textSecondary }]}>EDUCATION</Text>
        <View style={styles.sheetChips}>
          {EDUCATION_FILTERS.map((ed) => (
            <SkillChip
              key={ed}
              label={ed === 'all' ? 'Any' : ed}
              selected={education === ed}
              onPress={() => setEducation(ed)}
            />
          ))}
        </View>
      </FilterBottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  controlsWrap: { paddingHorizontal: 16, paddingTop: 12, gap: 10 },
  chipRow: { gap: 8, paddingVertical: 2 },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },
  modeToggle: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  listContent: { padding: 16, gap: 12, paddingBottom: 36 },
  sheetChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
