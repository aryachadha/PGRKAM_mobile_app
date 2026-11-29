import React, { useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { formatCategoryLabel } from '../../utils/formatters';
import {
  AppButton,
  AppCard,
  AppHeader,
  AppInput,
  CustomModal,
  EmptyState,
  ErrorState,
  LoadingState,
  StatusBadge,
} from '../../components';
import { missionProgramSchema } from './adminSchemas';
import {
  useCreateMissionProgramMutation,
  useModerationListingsQuery,
  useToggleListingVisibilityMutation,
} from './useAdminData';

const CATEGORY_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'job', label: 'Jobs' },
  { key: 'gig', label: 'Gigs' },
  { key: 'skill', label: 'Skills' },
  { key: 'counselling', label: 'Counselling' },
];

export function AdminModerationScreen() {
  const { colors, typography, radii } = useTheme();
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [programModalOpen, setProgramModalOpen] = useState(false);

  const [programKind, setProgramKind] = useState('skill_program');
  const [title, setTitle] = useState('');
  const [organizer, setOrganizer] = useState('PGRKAM Skill Mission Punjab');
  const [focusLabel, setFocusLabel] = useState('Solar PV & Electrical');
  const [city, setCity] = useState('Mohali (SAS Nagar)');
  const [locationName, setLocationName] = useState('PGRKAM District Rozgar Bureau');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');

  const listingsQuery = useModerationListingsQuery(categoryFilter);
  const toggleMutation = useToggleListingVisibilityMutation();
  const createProgramMutation = useCreateMissionProgramMutation();

  const handleToggleVisibility = (item) => {
    const nextActive = !item.is_active;
    toggleMutation.mutate({
      id: item.id,
      kind: item.kind,
      nextActive,
      reason: nextActive ? 'Approved after compliance review' : 'Suspended pending verification',
      title: item.title,
    });
  };

  const handlePublishProgram = async () => {
    const parsed = missionProgramSchema.safeParse({
      kind: programKind,
      title,
      organizer,
      focusLabel,
      city,
      locationName,
      description,
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message || 'Check program fields');
      return;
    }

    setFormError('');
    try {
      await createProgramMutation.mutateAsync(parsed.data);
      setProgramModalOpen(false);
      setTitle('');
      setDescription('');
    } catch (err) {
      setFormError(err?.message || 'Unable to publish PGRKAM program');
    }
  };

  if (listingsQuery.isLoading && !listingsQuery.data) {
    return <LoadingState message="Loading moderation queue..." />;
  }

  if (listingsQuery.isError && !listingsQuery.data) {
    return (
      <ErrorState
        title="Unable to load listings"
        message={listingsQuery.error?.message || 'Retry loading moderation queue.'}
        onRetry={() => listingsQuery.refetch()}
      />
    );
  }

  const listings = listingsQuery.data?.items || [];

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Listing Moderation"
        subtitle="Moderate opportunities & publish PGRKAM programs"
        showThemeToggle
        rightAction={
          <AppButton
            title="New Program"
            size="sm"
            onPress={() => setProgramModalOpen(true)}
            leftIcon={<Ionicons name="add-circle-outline" size={16} color="#FFFFFF" />}
          />
        }
      />

      <View style={styles.filterRow}>
        {CATEGORY_FILTERS.map((f) => {
          const active = categoryFilter === f.key;
          return (
            <Pressable
              key={f.key}
              onPress={() => setCategoryFilter(f.key)}
              style={[
                styles.filterChip,
                {
                  borderRadius: radii.full,
                  backgroundColor: active ? colors.primary : colors.surface,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  typography.caption,
                  { color: active ? '#FFFFFF' : colors.textSecondary, fontWeight: '600' },
                ]}
              >
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <FlatList
        data={listings}
        keyExtractor={(item) => `${item.kind}-${item.id}`}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={listingsQuery.isRefetching}
            onRefresh={() => listingsQuery.refetch()}
            tintColor={colors.primary}
          />
        }
        renderItem={({ item }) => (
          <AppCard style={styles.card}>
            <View style={styles.cardTop}>
              <StatusBadge label={formatCategoryLabel(item.category)} tone="accent" />
              <StatusBadge
                label={item.is_active ? 'Active' : 'Suspended'}
                tone={item.is_active ? 'success' : 'error'}
              />
            </View>

            <Text style={[typography.h3, { color: colors.textPrimary, marginTop: 6 }]}>
              {item.title}
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {item.organizer} • {item.city} • {item.vacancies} seat(s)
            </Text>

            {item.moderation_reason ? (
              <Text style={[typography.caption, { color: colors.warning, marginTop: 4 }]}>
                Note: {item.moderation_reason}
              </Text>
            ) : null}

            <View style={styles.cardActions}>
              <AppButton
                title={item.is_active ? 'Suspend Listing' : 'Reactivate Listing'}
                size="sm"
                variant="outline"
                loading={toggleMutation.isPending}
                onPress={() => handleToggleVisibility(item)}
                textStyle={{ color: item.is_active ? colors.error : colors.success }}
                style={{ borderColor: item.is_active ? colors.error : colors.success }}
              />
            </View>
          </AppCard>
        )}
        ListEmptyComponent={
          <EmptyState
            icon="layers-outline"
            title="No listings in this category"
            description="Adjust the category filter or publish a new PGRKAM program."
          />
        }
      />

      <CustomModal
        visible={programModalOpen}
        onClose={() => setProgramModalOpen(false)}
        title="Publish PGRKAM Program"
        description="Add verified Skill Development or Foreign Counselling announcements."
        confirmLabel={createProgramMutation.isPending ? 'Publishing...' : 'Publish Program'}
        cancelLabel="Cancel"
        onConfirm={createProgramMutation.isPending ? undefined : handlePublishProgram}
      >
        <View style={styles.modalBody}>
          <View style={styles.kindRow}>
            {[
              { key: 'skill_program', label: 'Skill Training' },
              { key: 'counselling_program', label: 'Foreign Counselling' },
            ].map((opt) => {
              const selected = programKind === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => setProgramKind(opt.key)}
                  style={[
                    styles.kindChip,
                    {
                      borderRadius: radii.md,
                      backgroundColor: selected ? colors.primary : colors.surfaceMuted,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.caption,
                      { color: selected ? '#FFFFFF' : colors.textPrimary, fontWeight: '600' },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <AppInput
            label="Program Title"
            placeholder="e.g., Punjab EV Diagnostics Certification"
            value={title}
            onChangeText={setTitle}
          />
          <AppInput label="Organizer" value={organizer} onChangeText={setOrganizer} />
          <AppInput
            label={programKind === 'skill_program' ? 'Skill Sector' : 'Target Countries'}
            value={focusLabel}
            onChangeText={setFocusLabel}
          />
          <AppInput label="Punjab Hub City" value={city} onChangeText={setCity} />
          <AppInput label="Venue" value={locationName} onChangeText={setLocationName} />
          <AppInput
            label="Program Details"
            placeholder="Describe eligibility, duration, and benefits"
            value={description}
            onChangeText={setDescription}
            multiline
          />
          {formError ? (
            <Text style={[typography.caption, { color: colors.error }]}>{formError}</Text>
          ) : null}
        </View>
      </CustomModal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 6,
  },
  filterChip: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  listContent: { padding: 16, gap: 12, paddingBottom: 32 },
  card: { padding: 14, gap: 4 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardActions: { marginTop: 10 },
  modalBody: { width: '100%', gap: 10, marginBottom: 8 },
  kindRow: { flexDirection: 'row', gap: 8 },
  kindChip: { flex: 1, alignItems: 'center', paddingVertical: 8 },
});
