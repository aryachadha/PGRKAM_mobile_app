import React from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useTheme } from '../../theme';
import { useOnboardingStore } from '../../store/onboardingStore';
import { useAuthStore } from '../../store/authStore';
import { USER_ROLES } from '../../constants';
import { getHomeRouteForRole } from '../../navigation/routes';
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
import { useAdminOverviewQuery } from './useAdminData';

const AUDIT_TONE = {
  verification_verified: 'success',
  verification_rejected: 'error',
  listing_approved: 'success',
  listing_suspended: 'warning',
  program_published: 'accent',
};

export function AdminDashboardScreen() {
  const router = useRouter();
  const { colors, typography, radii } = useTheme();
  const setSelectedRole = useOnboardingStore((state) => state.setSelectedRole);
  const profile = useAuthStore((state) => state.profile);

  const overviewQuery = useAdminOverviewQuery();

  if (overviewQuery.isLoading && !overviewQuery.data) {
    return <LoadingState message="Loading PGRKAM mission oversight..." />;
  }

  if (overviewQuery.isError && !overviewQuery.data) {
    return (
      <ErrorState
        title="Unable to load admin overview"
        message={overviewQuery.error?.message || 'Please check network and retry.'}
        onRetry={() => overviewQuery.refetch()}
      />
    );
  }

  const data = overviewQuery.data || {
    summary: {
      totalEmployers: 0,
      verifiedEmployers: 0,
      pendingEmployers: 0,
      activeListings: 0,
      suspendedListings: 0,
    },
    candidateCount: 0,
    applicationCount: 0,
    auditLogs: [],
    source: 'demo',
  };

  const handleSwitchToCandidate = () => {
    setSelectedRole(USER_ROLES.CANDIDATE);
    router.replace(getHomeRouteForRole(USER_ROLES.CANDIDATE));
  };

  const renderHeader = () => (
    <View style={styles.headerBlock}>
      <LinearGradient
        colors={colors.gradients.hero}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.heroCard, { borderRadius: radii.lg }]}
      >
        <View style={styles.badgeRow}>
          <StatusBadge label="PGRKAM Admin Governance" tone="accent" />
          <StatusBadge
            label={data.source === 'supabase' ? 'Supabase Live' : 'Local Demo Oversight'}
            tone={data.source === 'supabase' ? 'success' : 'warning'}
            showDot={false}
          />
        </View>
        <Text style={[typography.h2, styles.heroTitle]}>
          {profile?.full_name || 'Punjab Employment Mission Control'}
        </Text>
        <Text style={[typography.bodySmall, styles.heroSub]}>
          Verify employer registrations, moderate active listings, and track district placement
          reach across Punjab.
        </Text>

        <View style={styles.heroActions}>
          <AppButton
            title="Verification Queue"
            size="sm"
            variant="accent"
            onPress={() => router.push('/(admin)/verifications')}
            leftIcon={<Ionicons name="shield-checkmark-outline" size={16} color="#FFFFFF" />}
            style={styles.heroBtn}
          />
          <AppButton
            title="Moderate Listings"
            size="sm"
            variant="outline"
            onPress={() => router.push('/(admin)/moderation')}
            textStyle={{ color: '#FFFFFF' }}
            style={[styles.heroBtn, styles.heroOutlineBtn]}
          />
        </View>
      </LinearGradient>

      <View style={styles.kpiGrid}>
        <AppCard style={styles.kpiCard}>
          <Text style={[typography.stat, { color: colors.primary }]}>{data.candidateCount}</Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            Registered Candidates
          </Text>
        </AppCard>
        <AppCard style={styles.kpiCard}>
          <Text style={[typography.stat, { color: colors.warning }]}>
            {data.summary.pendingEmployers}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            Pending Verifications
          </Text>
        </AppCard>
        <AppCard style={styles.kpiCard}>
          <Text style={[typography.stat, { color: colors.success }]}>
            {data.summary.activeListings}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>Active Listings</Text>
        </AppCard>
        <AppCard style={styles.kpiCard}>
          <Text style={[typography.stat, { color: colors.accent }]}>{data.applicationCount}</Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            Total Applications
          </Text>
        </AppCard>
      </View>

      <AppCard style={styles.switchCard}>
        <View style={styles.switchRow}>
          <View style={styles.switchCopy}>
            <Text style={[typography.bodyMedium, { color: colors.textPrimary }]}>
              Quick Workspace Switch
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              Preview candidate or employer flows anytime (RBAC enforced server-side).
            </Text>
          </View>
          <AppButton
            title="Candidate View"
            size="sm"
            variant="outline"
            onPress={handleSwitchToCandidate}
          />
        </View>
      </AppCard>

      <Text style={[typography.h3, { color: colors.textPrimary, marginTop: 4 }]}>
        Recent Governance Audit Trail
      </Text>
    </View>
  );

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Admin Overview"
        subtitle="PGRKAM Mission Oversight & Audit Logs"
        showThemeToggle
      />
      <FlatList
        data={data.auditLogs}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={overviewQuery.isRefetching}
            onRefresh={() => overviewQuery.refetch()}
            tintColor={colors.primary}
          />
        }
        renderItem={({ item }) => (
          <AppCard style={styles.auditCard}>
            <View style={styles.auditTop}>
              <StatusBadge
                label={item.action.replace(/_/g, ' ').toUpperCase()}
                tone={AUDIT_TONE[item.action] || 'neutral'}
                showDot={false}
              />
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {formatShortDate(item.created_at) || 'Recent'}
              </Text>
            </View>
            <Text style={[typography.bodyMedium, { color: colors.textPrimary, marginTop: 6 }]}>
              {item.target_label}
            </Text>
            {item.details?.notes || item.details?.reason ? (
              <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                {item.details.notes || item.details.reason}
              </Text>
            ) : null}
          </AppCard>
        )}
        ListEmptyComponent={
          <EmptyState
            icon="document-text-outline"
            title="No audit events logged yet"
            description="Employer verifications and listing moderation actions appear here."
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  listContent: { padding: 16, gap: 12, paddingBottom: 32 },
  headerBlock: { gap: 12 },
  heroCard: { padding: 18, gap: 8 },
  badgeRow: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
  heroTitle: { color: '#FFFFFF' },
  heroSub: { color: 'rgba(255,255,255,0.88)' },
  heroActions: { flexDirection: 'row', gap: 10, marginTop: 6 },
  heroBtn: { flex: 1 },
  heroOutlineBtn: { borderColor: 'rgba(255,255,255,0.45)' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: { width: '48%', paddingVertical: 12, paddingHorizontal: 12, gap: 2 },
  switchCard: { padding: 14 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  switchCopy: { flex: 1, gap: 2 },
  auditCard: { padding: 14 },
  auditTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
