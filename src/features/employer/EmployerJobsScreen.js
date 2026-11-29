import React, { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import {
  formatCategoryLabel,
  formatEmploymentType,
  formatSalaryRange,
} from '../../utils/formatters';
import {
  AppButton,
  AppCard,
  AppHeader,
  CustomModal,
  EmptyState,
  ErrorState,
  LoadingState,
  LocationBadge,
  SkillChip,
  StatusBadge,
} from '../../components';
import { JobEditorSheet } from './JobEditorSheet';
import {
  useDeleteEmployerJobMutation,
  useEmployerJobsQuery,
  useSaveEmployerJobMutation,
  useToggleEmployerJobMutation,
} from './useEmployerData';

export function EmployerJobsScreen() {
  const { colors, typography } = useTheme();
  const jobsQuery = useEmployerJobsQuery();
  const saveJobMutation = useSaveEmployerJobMutation();
  const toggleActiveMutation = useToggleEmployerJobMutation();
  const deleteMutation = useDeleteEmployerJobMutation();

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const jobs = jobsQuery.data || [];

  const handleSave = async (values, existingId) => {
    await saveJobMutation.mutateAsync({ payload: values, existingJobId: existingId });
  };

  if (jobsQuery.isLoading && jobs.length === 0) {
    return <LoadingState message="Loading employer job listings..." />;
  }

  if (jobsQuery.isError && jobs.length === 0) {
    return (
      <ErrorState
        title="Unable to load job listings"
        message={jobsQuery.error?.message || 'Check your connection and retry.'}
        onRetry={() => jobsQuery.refetch()}
      />
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Job Listings"
        subtitle={`${jobs.length} published listings`}
        showThemeToggle
        rightAction={
          <AppButton
            title="New Job"
            size="sm"
            onPress={() => {
              setEditingJob(null);
              setEditorOpen(true);
            }}
            leftIcon={<Ionicons name="add" size={18} color="#FFFFFF" />}
          />
        }
      />

      <FlatList
        data={jobs}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        onRefresh={() => jobsQuery.refetch()}
        refreshing={jobsQuery.isRefetching}
        ListEmptyComponent={
          <EmptyState
            icon="briefcase-outline"
            title="No job listings yet"
            description="Create your first Punjab opportunity to start matching with nearby candidates."
            actionLabel="Create Job Listing"
            onAction={() => {
              setEditingJob(null);
              setEditorOpen(true);
            }}
          />
        }
        renderItem={({ item }) => {
          const isActive = item.is_active !== false;
          return (
            <AppCard>
              <View style={styles.topRow}>
                <View style={styles.titleCol}>
                  <Text style={[typography.h3, { color: colors.textPrimary }]}>{item.title}</Text>
                  <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
                    {formatCategoryLabel(item.category)} •{' '}
                    {formatEmploymentType(item.employment_type)} • {item.vacancies || 1} vacancies
                  </Text>
                </View>
                <StatusBadge
                  label={isActive ? 'Active' : 'Paused'}
                  tone={isActive ? 'success' : 'neutral'}
                />
              </View>

              <View style={styles.metaRow}>
                <LocationBadge location={item.city} />
                <Text style={[typography.bodyMedium, { color: colors.success }]}>
                  {formatSalaryRange(item.salary_min, item.salary_max, item.salary_period)}
                </Text>
              </View>

              {item.skills?.length > 0 ? (
                <View style={styles.skillsWrap}>
                  {item.skills.slice(0, 4).map((skill) => (
                    <SkillChip key={skill} label={skill} />
                  ))}
                </View>
              ) : null}

              <View style={styles.actionsRow}>
                <AppButton
                  title="Edit"
                  size="sm"
                  variant="secondary"
                  onPress={() => {
                    setEditingJob(item);
                    setEditorOpen(true);
                  }}
                />
                <AppButton
                  title={isActive ? 'Pause' : 'Activate'}
                  size="sm"
                  variant="outline"
                  onPress={() =>
                    toggleActiveMutation.mutate({ jobId: item.id, nextActive: !isActive })
                  }
                />
                <AppButton
                  title="Delete"
                  size="sm"
                  variant="ghost"
                  onPress={() => setDeleteTarget(item)}
                  textStyle={{ color: colors.error }}
                />
              </View>
            </AppCard>
          );
        }}
      />

      <JobEditorSheet
        visible={editorOpen}
        initialJob={editingJob}
        onClose={() => setEditorOpen(false)}
        onSave={handleSave}
        isSaving={saveJobMutation.isPending}
      />

      <CustomModal
        visible={Boolean(deleteTarget)}
        title="Delete Job Listing"
        description={`Permanently delete "${deleteTarget?.title || ''}"?`}
        icon="trash-outline"
        tone="error"
        confirmLabel="Delete"
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteMutation.mutateAsync(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onClose={() => setDeleteTarget(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  listContent: { padding: 16, gap: 12, paddingBottom: 36 },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  titleCol: { flex: 1, gap: 2 },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    flexWrap: 'wrap',
    gap: 8,
  },
  skillsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  actionsRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
});
