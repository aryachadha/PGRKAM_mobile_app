import React, { useEffect, useMemo, useState } from 'react';
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { CameraView } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { OPPORTUNITY_CATEGORIES } from '../../constants';
import { formatCategoryLabel, formatDistance, formatSalaryRange } from '../../utils/formatters';
import { getCardinalDirection } from '../../utils/geo';
import { triggerLightHaptic, triggerSelectionHaptic } from '../../utils/haptics';
import {
  ARJobMarker,
  AppButton,
  AppCard,
  EmptyState,
  FilterBottomSheet,
  LoadingState,
  LocationBadge,
  SkillChip,
  StatusBadge,
} from '../../components';
import {
  useApplicationsQuery,
  useApplyMutation,
  useOpportunitiesQuery,
} from '../candidate/useCandidateData';
import { projectOpportunitiesToARView } from './arMath';
import { useARRadar } from './useARRadar';

const AR_RADII = [
  { label: '5 km', value: 5 },
  { label: '10 km', value: 10 },
  { label: '25 km', value: 25 },
  { label: 'All', value: null },
];

function FloatingARMarker({ marker, selected, viewportWidth, onPress }) {
  const floatY = useSharedValue(0);

  useEffect(() => {
    floatY.value = withRepeat(
      withSequence(
        withTiming(-5, { duration: 1400, easing: Easing.inOut(Easing.ease) }),
        withTiming(5, { duration: 1400, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, [floatY]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatY.value }],
  }));

  const clampedLeft = Math.max(10, Math.min(viewportWidth - 205, marker.centerX - 95));

  return (
    <Animated.View
      style={[
        styles.markerAnchor,
        {
          left: clampedLeft,
          top: marker.topY,
        },
        animStyle,
      ]}
    >
      <ARJobMarker
        title={marker.title}
        company={marker.company}
        distance={formatDistance(marker.distanceKm)}
        category={formatCategoryLabel(marker.category)}
        salary={formatSalaryRange(marker.salary_min, marker.salary_max, marker.salary_period)}
        bearingHint={marker.directionHint}
        selected={selected}
        onPress={onPress}
      />
    </Animated.View>
  );
}

export function ARCameraScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: viewportWidth, height: viewportHeight } = useWindowDimensions();
  const { colors, typography, radii } = useTheme();

  const {
    isActive,
    cameraPermission,
    cameraGranted,
    cameraDenied,
    cameraCanAskAgain,
    latitude,
    longitude,
    cityLabel,
    headingDeg,
    sensorSource,
    isLocating,
    permissionError,
    requestAllPermissions,
    recenterRadar,
    nudgeHeading,
  } = useARRadar();

  const oppQuery = useOpportunitiesQuery();
  const appsQuery = useApplicationsQuery();
  const applyMutation = useApplyMutation();

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [arRadiusKm, setArRadiusKm] = useState(25);
  const [selectedMarker, setSelectedMarker] = useState(null);
  const [applyFeedback, setApplyFeedback] = useState('');

  const allItems = useMemo(() => oppQuery.data?.items || [], [oppQuery.data]);
  const applications = appsQuery.data || [];

  const categoryItems = useMemo(
    () =>
      selectedCategory === 'all'
        ? allItems
        : allItems.filter((item) => item.category === selectedCategory),
    [allItems, selectedCategory]
  );

  const projection = useMemo(
    () =>
      projectOpportunitiesToARView(categoryItems, {
        userLat: latitude,
        userLng: longitude,
        headingDeg,
        viewportWidth,
        viewportHeight,
        maxRadiusKm: arRadiusKm,
      }),
    [arRadiusKm, categoryItems, headingDeg, latitude, longitude, viewportHeight, viewportWidth]
  );

  const leftCount = projection.offscreenHints.filter((h) => h.side === 'left').length;
  const rightCount = projection.offscreenHints.filter((h) => h.side === 'right').length;

  const selectedAlreadyApplied = selectedMarker
    ? applications.some((a) => a.job_id === selectedMarker.id && a.status !== 'withdrawn')
    : false;

  const handleSelectMarker = (marker) => {
    triggerSelectionHaptic();
    setApplyFeedback('');
    setSelectedMarker(marker);
  };

  const handleQuickApply = async () => {
    if (!selectedMarker) return;
    setApplyFeedback('');
    try {
      await applyMutation.mutateAsync({
        job: selectedMarker,
        coverNote: 'Applied via GeoCareer AR Camera Radar',
      });
      setApplyFeedback('Application submitted!');
    } catch (err) {
      setApplyFeedback(err?.message || 'Unable to submit application.');
    }
  };

  if (!cameraPermission) {
    return <LoadingState message="Checking AR camera permissions..." />;
  }

  if (!cameraGranted) {
    return (
      <View
        style={[
          styles.permissionContainer,
          {
            backgroundColor: colors.background,
            paddingTop: Math.max(insets.top, 20),
            paddingBottom: Math.max(insets.bottom, 24),
          },
        ]}
      >
        <AppCard style={styles.permissionCard}>
          <View
            style={[
              styles.permIconCircle,
              {
                backgroundColor: cameraDenied ? colors.errorSoft : colors.primarySoft,
                borderRadius: radii.pill,
              },
            ]}
          >
            <Ionicons
              name={cameraDenied ? 'videocam-off-outline' : 'scan-outline'}
              size={34}
              color={cameraDenied ? colors.error : colors.primary}
            />
          </View>

          <StatusBadge
            label={cameraDenied ? 'Permission Required' : 'Geospatial AR Mode'}
            tone={cameraDenied ? 'error' : 'primary'}
          />

          <Text style={[typography.h2, styles.centerText, { color: colors.textPrimary }]}>
            {cameraDenied ? 'Camera Access Needed for AR' : 'Launch Geospatial AR Radar'}
          </Text>

          <Text style={[typography.bodySmall, styles.centerText, { color: colors.textSecondary }]}>
            {permissionError ||
              'GeoCareer AR overlays nearby Punjab jobs, gigs, and skill centers onto your live camera using GPS coordinates and compass heading. No photos or video are recorded.'}
          </Text>

          <View style={styles.permActions}>
            <AppButton
              title={cameraDenied ? 'Retry Camera & GPS Permission' : 'Allow Camera & GPS'}
              onPress={requestAllPermissions}
              loading={isLocating}
              fullWidth
            />
            {cameraDenied && !cameraCanAskAgain ? (
              <AppButton
                title="Open Device Settings"
                variant="secondary"
                onPress={() => Linking.openSettings()}
                fullWidth
              />
            ) : null}
            <AppButton
              title="Open Map Discovery Instead"
              variant="outline"
              onPress={() => router.replace('/(candidate)/explore')}
              fullWidth
            />
          </View>
        </AppCard>
      </View>
    );
  }

  return (
    <View style={styles.arRoot}>
      {Platform.OS !== 'web' && isActive ? (
        <CameraView style={StyleSheet.absoluteFill} facing="back" />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.radarFallback]}>
          <Ionicons name="scan" size={56} color="rgba(45, 212, 191, 0.35)" />
          <Text style={[typography.bodySmall, styles.fallbackHint]}>
            {isActive ? 'AR Radar Simulation (Web Preview)' : 'Camera paused in background'}
          </Text>
        </View>
      )}

      {/* Top HUD */}
      <View style={[styles.topHud, { paddingTop: Math.max(insets.top, 12) + 4 }]}>
        <View style={styles.hudRow}>
          <Pressable
            onPress={() => {
              triggerLightHaptic();
              router.replace('/(candidate)/home');
            }}
            accessibilityLabel="Close AR camera"
            style={styles.hudIconBtn}
          >
            <Ionicons name="close" size={22} color="#FFFFFF" />
          </Pressable>

          <View style={styles.compassPill}>
            <Ionicons name="compass" size={16} color="#2DD4BF" />
            <Text style={styles.compassText}>
              {Math.round(headingDeg)}° {getCardinalDirection(headingDeg)}
            </Text>
            <Text style={styles.sensorTag}>{sensorSource === 'manual' ? 'Manual' : 'Live'}</Text>
          </View>

          <Pressable
            onPress={() => {
              triggerLightHaptic();
              recenterRadar();
            }}
            accessibilityLabel="Recenter AR radar"
            style={styles.hudIconBtn}
          >
            <Ionicons name={isLocating ? 'sync' : 'locate'} size={20} color="#FFFFFF" />
          </Pressable>
        </View>

        <View style={styles.hudMetaRow}>
          <LocationBadge
            location={cityLabel}
            distance={`${projection.visibleMarkers.length} in view • ${projection.totalInRadius} nearby`}
            isLiveGps
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterStrip}
        >
          {OPPORTUNITY_CATEGORIES.map((cat) => (
            <SkillChip
              key={cat.id}
              label={cat.label}
              selected={selectedCategory === cat.id}
              onPress={() => setSelectedCategory(cat.id)}
            />
          ))}
        </ScrollView>

        <View style={styles.radiusRow}>
          {AR_RADII.map((r) => (
            <SkillChip
              key={r.label}
              label={r.label}
              selected={arRadiusKm === r.value}
              onPress={() => setArRadiusKm(r.value)}
            />
          ))}
        </View>
      </View>

      {/* Floating AR Markers */}
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        {projection.visibleMarkers.map((marker) => (
          <FloatingARMarker
            key={marker.id}
            marker={marker}
            viewportWidth={viewportWidth}
            selected={selectedMarker?.id === marker.id}
            onPress={() => handleSelectMarker(marker)}
          />
        ))}
      </View>

      {/* Empty nearby-opportunity overlay */}
      {projection.totalInRadius === 0 ? (
        <View style={styles.emptyOverlay} pointerEvents="box-none">
          <EmptyState
            icon="compass-outline"
            title="No opportunities within this AR radius"
            description="Expand your AR discovery radius to view opportunities across Punjab."
            actionLabel="Expand to All Punjab"
            onAction={() => setArRadiusKm(null)}
          />
        </View>
      ) : null}

      {/* Off-screen directional hints + compass calibration controls */}
      <View
        style={[styles.bottomHud, { paddingBottom: Math.max(insets.bottom, 14) }]}
        pointerEvents="box-none"
      >
        <View style={styles.hintsRow}>
          <Pressable
            onPress={() => nudgeHeading(-30)}
            style={styles.hintPill}
            accessibilityLabel="Rotate compass left"
          >
            <Ionicons name="chevron-back" size={14} color="#2DD4BF" />
            <Text style={styles.hintText}>
              {leftCount > 0 ? `${leftCount} Left` : 'Rotate -30°'}
            </Text>
          </Pressable>

          <View style={styles.centerStatusPill}>
            <Text style={styles.centerStatusText}>
              {projection.visibleMarkers.length > 0
                ? 'Tap an AR card for details'
                : projection.totalInRadius > 0
                  ? 'Turn phone to scan nearby pins'
                  : 'Adjust radius above'}
            </Text>
          </View>

          <Pressable
            onPress={() => nudgeHeading(30)}
            style={styles.hintPill}
            accessibilityLabel="Rotate compass right"
          >
            <Text style={styles.hintText}>
              {rightCount > 0 ? `${rightCount} Right` : 'Rotate +30°'}
            </Text>
            <Ionicons name="chevron-forward" size={14} color="#2DD4BF" />
          </Pressable>
        </View>
      </View>

      {/* Interactive AR Opportunity Detail Bottom Sheet */}
      <FilterBottomSheet
        visible={Boolean(selectedMarker)}
        title={selectedMarker?.title || 'Opportunity Details'}
        onClose={() => setSelectedMarker(null)}
      >
        {selectedMarker ? (
          <View style={styles.sheetBody}>
            <View style={styles.sheetBadges}>
              <StatusBadge label={formatCategoryLabel(selectedMarker.category)} tone="accent" />
              <StatusBadge label={`${selectedMarker.matchPercentage ?? 0}% Match`} tone="success" />
              {selectedMarker.is_demo ? (
                <StatusBadge label="Demo Data" tone="warning" showDot={false} />
              ) : null}
            </View>

            <Text style={[typography.subtitle, { color: colors.textPrimary }]}>
              {selectedMarker.company}
            </Text>
            <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
              {selectedMarker.location_name} • {formatDistance(selectedMarker.distanceKm)} (
              {selectedMarker.directionHint})
            </Text>

            <Text style={[typography.bodyMedium, { color: colors.success }]}>
              {formatSalaryRange(
                selectedMarker.salary_min,
                selectedMarker.salary_max,
                selectedMarker.salary_period
              )}
            </Text>

            <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
              {selectedMarker.description}
            </Text>

            {selectedMarker.skills?.length > 0 ? (
              <View style={styles.sheetSkills}>
                {selectedMarker.skills.map((skill) => (
                  <SkillChip
                    key={skill}
                    label={skill}
                    matched={(selectedMarker.matchedSkills || []).includes(skill)}
                  />
                ))}
              </View>
            ) : null}

            {applyFeedback ? (
              <Text style={[typography.caption, { color: colors.primary }]}>{applyFeedback}</Text>
            ) : null}

            <View style={styles.sheetActions}>
              <AppButton
                title="View Details"
                variant="outline"
                onPress={() => {
                  const id = selectedMarker.id;
                  setSelectedMarker(null);
                  router.push(`/(candidate)/job/${id}`);
                }}
                style={styles.sheetBtn}
              />
              <AppButton
                title={selectedAlreadyApplied ? 'Applied' : 'Apply Now'}
                disabled={selectedAlreadyApplied}
                loading={applyMutation.isPending}
                onPress={handleQuickApply}
                style={styles.sheetBtn}
              />
            </View>
          </View>
        ) : null}
      </FilterBottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  arRoot: {
    flex: 1,
    backgroundColor: '#0B0E17',
  },
  radarFallback: {
    backgroundColor: '#0E1428',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  fallbackHint: {
    color: 'rgba(255,255,255,0.65)',
  },
  permissionContainer: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: 'center',
  },
  permissionCard: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 24,
  },
  permIconCircle: {
    width: 68,
    height: 68,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerText: {
    textAlign: 'center',
    lineHeight: 21,
  },
  permActions: {
    width: '100%',
    gap: 10,
    marginTop: 8,
  },
  topHud: {
    paddingHorizontal: 14,
    gap: 10,
    zIndex: 10,
  },
  hudRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  hudIconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  compassPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 99,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(45, 212, 191, 0.4)',
  },
  compassText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  sensorTag: {
    color: '#2DD4BF',
    fontSize: 11,
    fontWeight: '600',
  },
  hudMetaRow: {
    alignItems: 'center',
  },
  filterStrip: {
    gap: 6,
    paddingVertical: 2,
  },
  radiusRow: {
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'center',
  },
  markerAnchor: {
    position: 'absolute',
    zIndex: 5,
  },
  emptyOverlay: {
    position: 'absolute',
    left: 20,
    right: 20,
    top: '42%',
    zIndex: 8,
  },
  bottomHud: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 0,
    zIndex: 10,
  },
  hintsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  hintPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 99,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  hintText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  centerStatusPill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 99,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
  },
  centerStatusText: {
    color: '#E2E8F0',
    fontSize: 11,
    fontWeight: '500',
  },
  sheetBody: {
    gap: 10,
  },
  sheetBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  sheetSkills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  sheetActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  sheetBtn: {
    flex: 1,
  },
});
