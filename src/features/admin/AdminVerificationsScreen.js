import React, { useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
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
import { verificationReviewSchema } from './adminSchemas';
import { useEmployerVerificationsQuery, useReviewVerificationMutation } from './useAdminData';

const STATUS_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'verified', label: 'Verified' },
  { key: 'rejected', label: 'Rejected' },
];

const STATUS_TONE = {
  verified: 'success',
  pending: 'warning',
  rejected: 'error',
};

export function AdminVerificationsScreen() {
  const { colors, typography, radii } = useTheme();
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedEmployer, setSelectedEmployer] = useState(null);
  const [targetDecision, setTargetDecision] = useState('verified');
  const [reviewNotes, setReviewNotes] = useState('');
  const [formError, setFormError] = useState('');

  const verifQuery = useEmployerVerificationsQuery(statusFilter);
  const reviewMutation = useReviewVerificationMutation();

  const openDecisionModal = (employer, decision) => {
    setSelectedEmployer(employer);
    setTargetDecision(decision);
    setReviewNotes(employer.review_notes || '');
    setFormError('');
  };

  const handleSubmitDecision = async () => {
    if (!selectedEmployer) return;
    const parsed = verificationReviewSchema.safeParse({
      status: targetDecision,
      reviewNotes,
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message || 'Enter valid review notes');
      return;
    }

    setFormError('');
    try {
      await reviewMutation.mutateAsync({
        employerId: selectedEmployer.id,
        status: parsed.data.status,
        reviewNotes: parsed.data.reviewNotes,
        organizationName: selectedEmployer.organization_name,
      });
      setSelectedEmployer(null);
    } catch (err) {
      setFormError(err?.message || 'Failed to save verification decision');
    }
  };

  if (verifQuery.isLoading && !verifQuery.data) {
    return <LoadingState message="Loading employer verification queue..." />;
  }

  if (verifQuery.isError && !verifQuery.data) {
    return (
      <ErrorState
        title="Unable to load verifications"
        message={verifQuery.error?.message || 'Retry loading employer credentials.'}
        onRetry={() => verifQuery.refetch()}
      />
    );
  }

  const employers = verifQuery.data?.items || [];

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Employer Verification"
        subtitle="Audit credentials before employers post public roles"
        showThemeToggle
      />

      <View style={styles.filterRow}>
        {STATUS_FILTERS.map((f) => {
          const active = statusFilter === f.key;
          return (
            <Pressable
              key={f.key}
              onPress={() => setStatusFilter(f.key)}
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
        data={employers}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={verifQuery.isRefetching}
            onRefresh={() => verifQuery.refetch()}
            tintColor={colors.primary}
          />
        }
        renderItem={({ item }) => (
          <AppCard style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.cardTitleWrap}>
                <Text style={[typography.h3, { color: colors.textPrimary }]}>
                  {item.organization_name}
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary }]}>
                  {item.industry} • {item.city}
                </Text>
              </View>
              <StatusBadge
                label={item.verification_status.toUpperCase()}
                tone={STATUS_TONE[item.verification_status] || 'neutral'}
              />
            </View>

            <View
              style={[
                styles.metaBox,
                { backgroundColor: colors.surfaceMuted, borderRadius: radii.md },
              ]}
            >
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                Reg. / ID: {item.registration_number}
              </Text>
              {item.contact_email ? (
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  Contact: {item.contact_email}
                </Text>
              ) : null}
              {item.review_notes ? (
                <Text style={[typography.caption, { color: colors.textPrimary, marginTop: 4 }]}>
                  Notes: {item.review_notes}
                </Text>
              ) : null}
            </View>

            <View style={styles.actionRow}>
              <AppButton
                title="Approve"
                size="sm"
                variant={item.verification_status === 'verified' ? 'outline' : 'primary'}
                onPress={() => openDecisionModal(item, 'verified')}
                leftIcon={
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={16}
                    color={item.verification_status === 'verified' ? colors.primary : '#FFFFFF'}
                  />
                }
                style={styles.actionBtn}
              />
              <AppButton
                title="Reject"
                size="sm"
                variant="outline"
                onPress={() => openDecisionModal(item, 'rejected')}
                leftIcon={<Ionicons name="close-circle-outline" size={16} color={colors.error} />}
                textStyle={{ color: colors.error }}
                style={[styles.actionBtn, { borderColor: colors.error }]}
              />
            </View>
          </AppCard>
        )}
        ListEmptyComponent={
          <EmptyState
            icon="checkmark-done-outline"
            title="No employers match this filter"
            description="Switch filters to inspect pending, verified, or rejected organizations."
          />
        }
      />

      <CustomModal
        visible={Boolean(selectedEmployer)}
        onClose={() => setSelectedEmployer(null)}
        title={
          targetDecision === 'verified' ? 'Approve Employer Verification' : 'Reject Verification'
        }
        description={selectedEmployer?.organization_name}
        confirmLabel={targetDecision === 'verified' ? 'Confirm Approval' : 'Confirm Rejection'}
        cancelLabel="Cancel"
        tone={targetDecision === 'rejected' ? 'error' : 'primary'}
        onConfirm={reviewMutation.isPending ? undefined : handleSubmitDecision}
      >
        <View style={styles.modalBody}>
          <AppInput
            label="Audit Review Notes"
            placeholder="e.g., GST & Udyam registration verified"
            value={reviewNotes}
            onChangeText={setReviewNotes}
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
  card: { padding: 14, gap: 10 },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  cardTitleWrap: { flex: 1, gap: 2 },
  metaBox: { padding: 10, gap: 2 },
  actionRow: { flexDirection: 'row', gap: 10 },
  actionBtn: { flex: 1 },
  modalBody: { width: '100%', gap: 8, marginBottom: 8 },
});
