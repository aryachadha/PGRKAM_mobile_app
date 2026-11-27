import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useTheme } from '../../theme';
import { useOnboardingStore } from '../../store/onboardingStore';
import { APP_INFO, PUNJAB_HUBS, ROLE_LABELS, USER_ROLES } from '../../constants';
import { isSupabaseConfigured } from '../../services/supabaseClient';
import { getHomeRouteForRole } from '../../navigation/routes';
import {
  ARJobMarker,
  AppButton,
  AppCard,
  AppHeader,
  AppInput,
  CandidateCard,
  CustomModal,
  EmptyState,
  FilterBottomSheet,
  JobCard,
  LocationBadge,
  MapMarker,
  NotificationCard,
  SkillChip,
  StatusBadge,
} from '../../components';

const SAMPLE_OPPORTUNITIES = [
  {
    id: 'sample-1',
    title: 'React Native Mobile Developer',
    company: 'Mohali IT Park Studio',
    salary: '₹35K - ₹55K/mo',
    location: 'Phase 8B, Mohali',
    distance: '1.8 km',
    experience: '1-3 yrs',
    jobType: 'Full-Time',
    categoryLabel: 'Job',
    skills: ['JavaScript', 'React Native', 'Expo'],
    postedAt: 'Sample Preview',
    deadline: 'Phase 3 Live Data',
    matchPercentage: 92,
  },
  {
    id: 'sample-2',
    title: 'EV Fleet Field Technician (Gig)',
    company: 'Punjab Clean Mobility Hub',
    salary: '₹800 - ₹1.2K/day',
    location: 'Sector 34, Chandigarh',
    distance: '3.4 km',
    experience: '0-1 yrs',
    jobType: 'Gig Work',
    categoryLabel: 'Gig',
    skills: ['Diagnostics', 'Two-Wheeler', 'Punjabi'],
    postedAt: 'Sample Preview',
    deadline: 'Phase 3 Live Data',
    matchPercentage: 84,
  },
];

/**
 * Interactive Phase 1 Foundation Workspace Screen.
 * Demonstrates the design system, reusable components, theme switching, and role-aware navigation.
 */
export function RoleFoundationWorkspace({
  role,
  screenTitle,
  screenSubtitle,
  phaseTarget,
  summaryText,
  variant = 'overview',
}) {
  const router = useRouter();
  const { colors, typography, radii } = useTheme();
  const selectedHub = useOnboardingStore((state) => state.selectedHub);
  const setSelectedHub = useOnboardingStore((state) => state.setSelectedHub);
  const setSelectedRole = useOnboardingStore((state) => state.setSelectedRole);
  const resetOnboarding = useOnboardingStore((state) => state.resetOnboarding);

  const [searchQuery, setSearchQuery] = useState('');
  const [savedIds, setSavedIds] = useState(['sample-1']);
  const [filterVisible, setFilterVisible] = useState(false);
  const [roleModalVisible, setRoleModalVisible] = useState(false);
  const [selectedRadius, setSelectedRadius] = useState('10 km');

  const toggleSave = (id) => {
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const switchRole = (nextRole) => {
    setSelectedRole(nextRole);
    setRoleModalVisible(false);
    router.replace(getHomeRouteForRole(nextRole));
  };

  const filteredSamples = SAMPLE_OPPORTUNITIES.filter(
    (item) =>
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.company.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <AppHeader
        title={screenTitle}
        subtitle={screenSubtitle || `${ROLE_LABELS[role]} • ${selectedHub?.name || 'Punjab'}`}
        showThemeToggle
        rightAction={
          <AppButton
            title="Role"
            size="sm"
            variant="secondary"
            onPress={() => setRoleModalVisible(true)}
            leftIcon={<Ionicons name="swap-horizontal" size={15} color={colors.primary} />}
          />
        }
      />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <LinearGradient
          colors={colors.gradients.hero}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.banner, { borderRadius: radii.lg }]}
        >
          <View style={styles.bannerHeader}>
            <StatusBadge label={`Phase 1 Ready • ${phaseTarget}`} tone="accent" />
            <LocationBadge location={selectedHub?.name || 'Chandigarh'} distance={selectedRadius} />
          </View>
          <Text style={[typography.h2, styles.bannerTitle]}>{screenTitle}</Text>
          <Text style={[typography.bodySmall, styles.bannerDesc]}>{summaryText}</Text>
        </LinearGradient>

        <AppCard>
          <View style={styles.statusHeader}>
            <Text style={[typography.h3, { color: colors.textPrimary }]}>System Readiness</Text>
            <StatusBadge
              label={isSupabaseConfigured ? 'Supabase Env Set' : 'Phase 1 Local Shell'}
              tone={isSupabaseConfigured ? 'success' : 'warning'}
            />
          </View>
          <Text style={[typography.bodySmall, styles.noticeText, { color: colors.textSecondary }]}>
            {APP_INFO.demoNotice}
          </Text>
          <View style={styles.actionRow}>
            <AppButton
              title="Filter Hub & Radius"
              size="sm"
              variant="outline"
              onPress={() => setFilterVisible(true)}
              leftIcon={<Ionicons name="options-outline" size={16} color={colors.textPrimary} />}
              style={styles.flexBtn}
            />
            <AppButton
              title="Revisit Onboarding"
              size="sm"
              variant="secondary"
              onPress={() => {
                resetOnboarding();
                router.replace('/onboarding');
              }}
              leftIcon={<Ionicons name="sparkles-outline" size={16} color={colors.primary} />}
              style={styles.flexBtn}
            />
          </View>
        </AppCard>

        {variant === 'ar-preview' ? (
          <AppCard>
            <Text style={[typography.h3, { color: colors.textPrimary }]}>
              Geospatial AR Component Preview
            </Text>
            <Text
              style={[typography.bodySmall, styles.subSpacing, { color: colors.textSecondary }]}
            >
              Live camera (`expo-camera`), compass magnetometer (`expo-sensors`), and GPS bearing
              overlays launch in Phase 5. Below are the production AR & Map markers from the Phase 1
              design system.
            </Text>
            <View style={[styles.arStage, { backgroundColor: '#11162A', borderRadius: radii.md }]}>
              <ARJobMarker
                title="Software Support Associate"
                company="PGRKAM Tech Center"
                distance="420 m"
                category="Job"
                salary="₹28K/mo"
                bearingHint="NE • 42° Ahead"
                selected
                onPress={() => setFilterVisible(true)}
              />
              <View style={styles.mapMarkersRow}>
                <MapMarker type="job" label="Jobs" selected />
                <MapMarker type="gig" label="Gigs" />
                <MapMarker type="skill" label="Skills" />
                <MapMarker type="counselling" label="Abroad" />
              </View>
            </View>
          </AppCard>
        ) : null}

        {variant === 'employer-candidates' ? (
          <View style={styles.sectionGap}>
            <Text style={[typography.h3, { color: colors.textPrimary }]}>
              Privacy-Safe Candidate Card Preview
            </Text>
            <CandidateCard
              displayName="Simranpreet K. (Sample)"
              headline="React Native & UI Developer • Mohali"
              experience="2 yrs exp"
              education="B.Tech CSE"
              areaLabel="SAS Nagar Sector 70"
              distance="2.1 km"
              matchPercentage={91}
              skills={['JavaScript', 'React Native', 'SQL']}
              availability="Available Immediately"
              hasConsent
              onPress={() => setRoleModalVisible(true)}
            />
          </View>
        ) : null}

        {variant === 'notifications' || variant === 'overview' ? (
          <View style={styles.sectionGap}>
            <AppInput
              label="Quick Search Preview"
              placeholder="Search sample opportunities or organizations..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              leftIcon={<Ionicons name="search" size={18} color={colors.textSecondary} />}
            />

            {filteredSamples.length === 0 ? (
              <EmptyState
                title="No matching sample cards"
                description="Clear your search text to view the Phase 1 sample cards again."
                actionLabel="Clear Search"
                onAction={() => setSearchQuery('')}
              />
            ) : (
              filteredSamples.map((job) => (
                <JobCard
                  key={job.id}
                  {...job}
                  isSample
                  isSaved={savedIds.includes(job.id)}
                  onToggleSave={() => toggleSave(job.id)}
                  onPress={() => setFilterVisible(true)}
                />
              ))
            )}

            <NotificationCard
              title="PGRKAM Skill Mela — Chandigarh Sector 17"
              message="Sample notification preview. Local & push alert scheduling arrives in Phase 7."
              timestamp="Phase 1 UI Component"
              category="skill"
              unread
              onPress={() => setFilterVisible(true)}
            />
          </View>
        ) : null}
      </ScrollView>

      <FilterBottomSheet
        visible={filterVisible}
        title="Punjab Hub & Radius"
        onClose={() => setFilterVisible(false)}
        onReset={() => {
          setSelectedHub(PUNJAB_HUBS[0]);
          setSelectedRadius('10 km');
        }}
        onApply={() => setFilterVisible(false)}
        applyLabel="Done"
      >
        <Text style={[typography.caption, { color: colors.textSecondary }]}>SELECT PUNJAB HUB</Text>
        <View style={styles.chipsWrap}>
          {PUNJAB_HUBS.map((hub) => (
            <SkillChip
              key={hub.name}
              label={hub.name}
              selected={selectedHub?.name === hub.name}
              onPress={() => setSelectedHub(hub)}
            />
          ))}
        </View>

        <Text style={[typography.caption, { color: colors.textSecondary }]}>SEARCH RADIUS</Text>
        <View style={styles.chipsWrap}>
          {['2 km', '5 km', '10 km', '25 km'].map((rad) => (
            <SkillChip
              key={rad}
              label={rad}
              selected={selectedRadius === rad}
              onPress={() => setSelectedRadius(rad)}
            />
          ))}
        </View>
      </FilterBottomSheet>

      <CustomModal
        visible={roleModalVisible}
        title="Switch Active Workspace"
        description="Preview Candidate, Employer, or Administrator navigation structures built in Phase 1."
        icon="layers-outline"
        cancelLabel="Close"
        onClose={() => setRoleModalVisible(false)}
      >
        <View style={styles.modalRoleBtns}>
          <AppButton
            title="Candidate Navigation"
            variant={role === USER_ROLES.CANDIDATE ? 'primary' : 'outline'}
            onPress={() => switchRole(USER_ROLES.CANDIDATE)}
            fullWidth
          />
          <AppButton
            title="Employer Navigation"
            variant={role === USER_ROLES.EMPLOYER ? 'primary' : 'outline'}
            onPress={() => switchRole(USER_ROLES.EMPLOYER)}
            fullWidth
          />
          <AppButton
            title="Admin Dashboard"
            variant={role === USER_ROLES.ADMIN ? 'primary' : 'outline'}
            onPress={() => switchRole(USER_ROLES.ADMIN)}
            fullWidth
          />
        </View>
      </CustomModal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scroll: {
    padding: 16,
    gap: 16,
    paddingBottom: 32,
  },
  banner: {
    padding: 18,
    gap: 8,
  },
  bannerHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  bannerTitle: {
    color: '#FFFFFF',
    marginTop: 4,
  },
  bannerDesc: {
    color: 'rgba(255, 255, 255, 0.88)',
    lineHeight: 20,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  noticeText: {
    marginTop: 8,
    marginBottom: 12,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  flexBtn: {
    flex: 1,
  },
  subSpacing: {
    marginTop: 6,
    marginBottom: 12,
  },
  arStage: {
    padding: 18,
    alignItems: 'center',
    gap: 16,
  },
  mapMarkersRow: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  sectionGap: {
    gap: 12,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  modalRoleBtns: {
    width: '100%',
    gap: 10,
    marginBottom: 8,
  },
});
