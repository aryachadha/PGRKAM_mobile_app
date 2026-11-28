import React, { useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Circle, Marker } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { formatCategoryLabel, formatDistance, formatSalaryRange } from '../../utils/formatters';
import { AppButton, AppCard, LocationBadge, MapMarker, StatusBadge } from '../../components';
import { triggerLightHaptic } from '../../utils/haptics';

/**
 * Interactive Geographical Opportunity Map using react-native-maps.
 * Displays current user/hub position, configurable radius circle, and category pins.
 */
export function OpportunityMapView({
  items = [],
  centerLat,
  centerLng,
  cityLabel,
  isLiveGps = false,
  radiusKm = 25,
  savedIds = [],
  onSelectJob,
  onToggleSave,
  onOpenLocationSheet,
}) {
  const mapRef = useRef(null);
  const { colors, typography, radii, shadows } = useTheme();
  const [selectedId, setSelectedId] = useState(items[0]?.id || null);

  const selectedJob = useMemo(
    () => items.find((item) => item.id === selectedId) || items[0] || null,
    [items, selectedId]
  );

  const region = useMemo(() => {
    const delta = radiusKm ? Math.max(0.05, (radiusKm / 111) * 2.4) : 1.4;
    return {
      latitude: centerLat,
      longitude: centerLng,
      latitudeDelta: delta,
      longitudeDelta: delta,
    };
  }, [centerLat, centerLng, radiusKm]);

  const handleRecenter = () => {
    triggerLightHaptic();
    mapRef.current?.animateToRegion(region, 450);
  };

  if (Platform.OS === 'web') {
    return (
      <View
        style={[
          styles.webFallback,
          { backgroundColor: colors.surfaceMuted, borderRadius: radii.lg },
        ]}
      >
        <Ionicons name="map-outline" size={36} color={colors.primary} />
        <Text style={[typography.h3, { color: colors.textPrimary }]}>
          Native Map Ready ({items.length} pins)
        </Text>
        <Text style={[typography.bodySmall, styles.centerText, { color: colors.textSecondary }]}>
          Interactive `react-native-maps` pins and radius circle render on Android and iOS devices
          in Expo Go.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={region}
        region={region}
        showsUserLocation={isLiveGps}
        showsMyLocationButton={false}
      >
        {radiusKm ? (
          <Circle
            center={{ latitude: centerLat, longitude: centerLng }}
            radius={radiusKm * 1000}
            strokeColor="rgba(81, 70, 229, 0.55)"
            fillColor="rgba(81, 70, 229, 0.10)"
            strokeWidth={1.5}
          />
        ) : null}

        <Marker
          coordinate={{ latitude: centerLat, longitude: centerLng }}
          title={cityLabel}
          description={isLiveGps ? 'Your GPS location' : 'Selected Punjab hub'}
        >
          <View style={[styles.userDotOuter, { backgroundColor: colors.accentSoft }]}>
            <View style={[styles.userDotInner, { backgroundColor: colors.accent }]} />
          </View>
        </Marker>

        {items.map((item) => (
          <Marker
            key={item.id}
            coordinate={{ latitude: item.latitude, longitude: item.longitude }}
            onPress={() => {
              triggerLightHaptic();
              setSelectedId(item.id);
            }}
          >
            <MapMarker
              type={item.category}
              label={formatDistance(item.distanceKm)}
              selected={selectedJob?.id === item.id}
            />
          </Marker>
        ))}
      </MapView>

      <View style={styles.overlayTop}>
        <LocationBadge
          location={cityLabel}
          distance={radiusKm ? `${radiusKm} km radius` : 'All Punjab'}
          isLiveGps={isLiveGps}
          onPress={onOpenLocationSheet}
        />

        <Pressable
          onPress={handleRecenter}
          accessibilityLabel="Recenter map"
          style={[
            styles.recenterBtn,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radii.pill,
            },
            shadows.md,
          ]}
        >
          <Ionicons name="locate" size={20} color={colors.primary} />
        </Pressable>
      </View>

      {selectedJob ? (
        <View style={styles.overlayBottom}>
          <AppCard padding={14}>
            <View style={styles.previewTop}>
              <View style={styles.previewMeta}>
                <View style={styles.badges}>
                  <StatusBadge label={formatCategoryLabel(selectedJob.category)} tone="accent" />
                  <StatusBadge
                    label={`${selectedJob.matchPercentage ?? 0}% Match`}
                    tone="success"
                  />
                </View>
                <Text numberOfLines={1} style={[typography.h3, { color: colors.textPrimary }]}>
                  {selectedJob.title}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[typography.bodySmall, { color: colors.textSecondary }]}
                >
                  {selectedJob.company} • {formatDistance(selectedJob.distanceKm)}
                </Text>
                <Text style={[typography.caption, { color: colors.success }]}>
                  {formatSalaryRange(
                    selectedJob.salary_min,
                    selectedJob.salary_max,
                    selectedJob.salary_period
                  )}
                </Text>
              </View>

              <Pressable
                onPress={() => onToggleSave?.(selectedJob)}
                hitSlop={10}
                accessibilityLabel="Toggle save map job"
              >
                <Ionicons
                  name={savedIds.includes(selectedJob.id) ? 'bookmark' : 'bookmark-outline'}
                  size={22}
                  color={savedIds.includes(selectedJob.id) ? colors.primary : colors.textSecondary}
                />
              </Pressable>
            </View>

            <View style={styles.previewActions}>
              <AppButton
                title="View Details"
                size="sm"
                onPress={() => onSelectJob?.(selectedJob.id)}
                fullWidth
              />
            </View>
          </AppCard>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  webFallback: {
    flex: 1,
    margin: 16,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  centerText: { textAlign: 'center', maxWidth: 300 },
  userDotOuter: {
    width: 26,
    height: 26,
    borderRadius: 99,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userDotInner: {
    width: 12,
    height: 12,
    borderRadius: 99,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  overlayTop: {
    position: 'absolute',
    top: 12,
    left: 14,
    right: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  recenterBtn: {
    width: 40,
    height: 40,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlayBottom: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 14,
  },
  previewTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  previewMeta: { flex: 1, gap: 4 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 2 },
  previewActions: { marginTop: 10 },
});
