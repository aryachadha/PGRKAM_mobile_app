import React, { useRef, useState } from 'react';
import { Dimensions, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '../../theme';
import { useThemeStore } from '../../store/themeStore';
import { useOnboardingStore } from '../../store/onboardingStore';
import { APP_INFO, PUNJAB_HUBS, USER_ROLES } from '../../constants';
import { AppButton, AppCard, SkillChip, StatusBadge } from '../../components';
import { getHomeRouteForRole } from '../../navigation/routes';
import { triggerLightHaptic, triggerSelectionHaptic } from '../../utils/haptics';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const SLIDES = [
  {
    id: 'discover',
    badge: 'PGRKAM Geospatial Platform',
    title: 'Discover Nearby Careers Across Punjab',
    description:
      'Explore full-time jobs, gig work, skill development centers, and foreign counselling initiatives tailored to your location.',
    icon: 'compass',
    highlights: ['GPS-Accurate Distance', 'Tricity & Punjab Hubs', 'Offline Cache Ready'],
  },
  {
    id: 'ar',
    badge: 'Geospatial AR Camera',
    title: 'Point Your Camera. See Live Opportunities.',
    description:
      'Use live camera overlays powered by GPS coordinates and compass heading to spot nearby hiring hubs around you.',
    icon: 'scan',
    highlights: ['Compass Bearing Markers', 'Real-Time Distance', 'Haptic Tap Cards'],
  },
  {
    id: 'match',
    badge: 'Privacy-First & Explainable ML',
    title: 'Smart Matching for Candidates & Employers',
    description:
      'Transparent skill-weighted recommendations for candidates and consent-scoped nearby talent discovery for verified employers.',
    icon: 'sparkles',
    highlights: ['Row-Level Security', 'Consent Controls', 'FastAPI ML Ready'],
  },
];

const ROLE_OPTIONS = [
  {
    id: USER_ROLES.CANDIDATE,
    title: 'Candidate',
    subtitle: 'Find nearby jobs, gigs, skill programs & AR opportunities',
    icon: 'person-circle-outline',
  },
  {
    id: USER_ROLES.EMPLOYER,
    title: 'Employer',
    subtitle: 'Publish jobs & discover nearby eligible candidates',
    icon: 'business-outline',
  },
  {
    id: USER_ROLES.ADMIN,
    title: 'Administrator',
    subtitle: 'Verify employers, moderate listings & monitor mission analytics',
    icon: 'shield-checkmark-outline',
  },
];

export function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const listRef = useRef(null);
  const { colors, typography, radii, isDark } = useTheme();
  const toggleTheme = useThemeStore((state) => state.toggleTheme);

  const selectedRole = useOnboardingStore((state) => state.selectedRole);
  const selectedHub = useOnboardingStore((state) => state.selectedHub);
  const setSelectedRole = useOnboardingStore((state) => state.setSelectedRole);
  const setSelectedHub = useOnboardingStore((state) => state.setSelectedHub);
  const completeOnboarding = useOnboardingStore((state) => state.completeOnboarding);

  const [activeSlide, setActiveSlide] = useState(0);
  const [stepMode, setStepMode] = useState('slides'); // 'slides' | 'role'

  const handleNextSlide = () => {
    triggerLightHaptic();
    if (activeSlide < SLIDES.length - 1) {
      const next = activeSlide + 1;
      listRef.current?.scrollToIndex({ index: next, animated: true });
      setActiveSlide(next);
    } else {
      setStepMode('role');
    }
  };

  const handleLaunchWorkspace = () => {
    triggerLightHaptic();
    completeOnboarding(selectedRole);
    router.replace(getHomeRouteForRole(selectedRole));
  };

  if (stepMode === 'role') {
    return (
      <View
        style={[
          styles.container,
          {
            backgroundColor: colors.background,
            paddingTop: Math.max(insets.top, 16),
            paddingBottom: Math.max(insets.bottom, 16),
          },
        ]}
      >
        <View style={styles.topBar}>
          <Pressable
            onPress={() => setStepMode('slides')}
            style={[
              styles.iconButton,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            accessibilityLabel="Back to intro slides"
          >
            <Ionicons name="chevron-back" size={20} color={colors.textPrimary} />
          </Pressable>
          <StatusBadge label="Step 2 of 2 • Role Setup" tone="primary" />
          <Pressable
            onPress={() => {
              triggerSelectionHaptic();
              toggleTheme();
            }}
            style={[
              styles.iconButton,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            accessibilityLabel="Toggle theme"
          >
            <Ionicons
              name={isDark ? 'sunny-outline' : 'moon-outline'}
              size={20}
              color={colors.textPrimary}
            />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.roleScroll} showsVerticalScrollIndicator={false}>
          <Text style={[typography.h1, { color: colors.textPrimary }]}>Choose Your Workspace</Text>
          <Text style={[typography.body, styles.roleSubtitle, { color: colors.textSecondary }]}>
            Select how you want to explore GeoCareer AR. In Phase 2, this connects directly to
            verified Supabase role authentication.
          </Text>

          <View style={styles.roleList}>
            {ROLE_OPTIONS.map((role) => {
              const isSelected = selectedRole === role.id;
              return (
                <AppCard
                  key={role.id}
                  highlighted={isSelected}
                  onPress={() => {
                    triggerSelectionHaptic();
                    setSelectedRole(role.id);
                  }}
                >
                  <View style={styles.roleRow}>
                    <View
                      style={[
                        styles.roleIconBox,
                        {
                          backgroundColor: isSelected ? colors.primarySoft : colors.surfaceMuted,
                          borderRadius: radii.md,
                        },
                      ]}
                    >
                      <Ionicons
                        name={role.icon}
                        size={24}
                        color={isSelected ? colors.primary : colors.textSecondary}
                      />
                    </View>
                    <View style={styles.roleInfo}>
                      <Text style={[typography.h3, { color: colors.textPrimary }]}>
                        {role.title}
                      </Text>
                      <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
                        {role.subtitle}
                      </Text>
                    </View>
                    <Ionicons
                      name={isSelected ? 'checkmark-circle' : 'ellipse-outline'}
                      size={22}
                      color={isSelected ? colors.primary : colors.textMuted}
                    />
                  </View>
                </AppCard>
              );
            })}
          </View>

          <Text style={[typography.h3, styles.hubHeading, { color: colors.textPrimary }]}>
            Default Punjab District Hub
          </Text>
          <View style={styles.hubWrap}>
            {PUNJAB_HUBS.map((hub) => (
              <SkillChip
                key={hub.name}
                label={hub.name}
                selected={selectedHub?.name === hub.name}
                onPress={() => setSelectedHub(hub)}
              />
            ))}
          </View>
        </ScrollView>

        <View style={styles.bottomFooter}>
          <AppButton
            title={`Continue as ${ROLE_OPTIONS.find((r) => r.id === selectedRole)?.title}`}
            onPress={handleLaunchWorkspace}
            fullWidth
            size="lg"
            rightIcon={<Ionicons name="arrow-forward" size={18} color="#FFFFFF" />}
          />
          <AppButton
            title="Sign In / Create Account"
            variant="ghost"
            size="sm"
            onPress={() => {
              completeOnboarding(selectedRole);
              router.replace('/(auth)/login');
            }}
            style={styles.authLinkBtn}
          />
        </View>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          paddingTop: Math.max(insets.top, 16),
          paddingBottom: Math.max(insets.bottom, 16),
        },
      ]}
    >
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <LinearGradient colors={colors.gradients.primary} style={styles.brandBadge}>
            <Ionicons name="compass" size={18} color="#FFFFFF" />
          </LinearGradient>
          <View>
            <Text style={[typography.h3, { color: colors.textPrimary }]}>{APP_INFO.name}</Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              PGRKAM Initiative
            </Text>
          </View>
        </View>

        <View style={styles.topActions}>
          <Pressable
            onPress={() => {
              triggerSelectionHaptic();
              toggleTheme();
            }}
            style={[
              styles.iconButton,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            accessibilityLabel="Toggle color theme"
          >
            <Ionicons
              name={isDark ? 'sunny-outline' : 'moon-outline'}
              size={19}
              color={colors.textPrimary}
            />
          </Pressable>
          <AppButton title="Skip" variant="ghost" size="sm" onPress={() => setStepMode('role')} />
        </View>
      </View>

      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => {
          const index = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
          setActiveSlide(index);
        }}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width: SCREEN_WIDTH }]}>
            <LinearGradient
              colors={colors.gradients.hero}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.heroCard, { borderRadius: radii.xl }]}
            >
              <View style={styles.heroIconWrap}>
                <Ionicons name={item.icon} size={52} color="#FFFFFF" />
              </View>
              <View style={styles.heroBadge}>
                <Text style={[typography.caption, { color: '#FFFFFF' }]}>{item.badge}</Text>
              </View>
            </LinearGradient>

            <View style={styles.slideTextBlock}>
              <Text style={[typography.display, { color: colors.textPrimary }]}>{item.title}</Text>
              <Text style={[typography.body, styles.slideDesc, { color: colors.textSecondary }]}>
                {item.description}
              </Text>

              <View style={styles.highlightsWrap}>
                {item.highlights.map((tag) => (
                  <SkillChip key={tag} label={tag} matched />
                ))}
              </View>
            </View>
          </View>
        )}
      />

      <View style={styles.dotsRow}>
        {SLIDES.map((s, idx) => (
          <View
            key={s.id}
            style={[
              styles.dot,
              {
                width: activeSlide === idx ? 26 : 8,
                backgroundColor: activeSlide === idx ? colors.primary : colors.border,
              },
            ]}
          />
        ))}
      </View>

      <View style={styles.bottomFooter}>
        <AppButton
          title={activeSlide === SLIDES.length - 1 ? 'Select Role & Continue' : 'Next'}
          onPress={handleNextSlide}
          fullWidth
          size="lg"
          rightIcon={<Ionicons name="arrow-forward" size={18} color="#FFFFFF" />}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slide: {
    paddingHorizontal: 20,
    paddingTop: 10,
    justifyContent: 'flex-start',
  },
  heroCard: {
    height: 220,
    padding: 22,
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  heroIconWrap: {
    width: 82,
    height: 82,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 99,
  },
  slideTextBlock: {
    marginTop: 24,
    gap: 12,
  },
  slideDesc: {
    lineHeight: 23,
  },
  highlightsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  dot: {
    height: 8,
    borderRadius: 99,
  },
  bottomFooter: {
    paddingHorizontal: 20,
    paddingTop: 8,
    gap: 6,
  },
  authLinkBtn: {
    marginTop: 2,
  },
  roleScroll: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  roleSubtitle: {
    marginTop: 6,
    marginBottom: 18,
  },
  roleList: {
    gap: 12,
  },
  roleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  roleIconBox: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleInfo: {
    flex: 1,
    gap: 2,
  },
  hubHeading: {
    marginTop: 24,
    marginBottom: 12,
  },
  hubWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
