import React, { useMemo, useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { useAuthStore } from '../../store/authStore';
import { useLocationStore } from '../../store/locationStore';
import {
  requestAndFetchCurrentLocation,
  searchPunjabCities,
  syncConsentScopedLocation,
} from '../../services/locationService';
import { AppButton, AppInput, FilterBottomSheet, SkillChip, StatusBadge } from '../../components';
import { triggerLightHaptic, triggerSuccessHaptic } from '../../utils/haptics';

const RADIUS_OPTIONS = [
  { label: '3 km', value: 3 },
  { label: '5 km', value: 5 },
  { label: '10 km', value: 10 },
  { label: '25 km', value: 25 },
  { label: '50 km', value: 50 },
  { label: 'All Punjab', value: null },
];

export function LocationSelectorSheet({ visible, onClose }) {
  const { colors, typography, radii } = useTheme();
  const user = useAuthStore((state) => state.user);

  const mode = useLocationStore((state) => state.mode);
  const cityLabel = useLocationStore((state) => state.cityLabel);
  const searchRadiusKm = useLocationStore((state) => state.searchRadiusKm);
  const locationConsent = useLocationStore((state) => state.locationConsent);
  const setGpsLocation = useLocationStore((state) => state.setGpsLocation);
  const setManualHub = useLocationStore((state) => state.setManualHub);
  const setSearchRadiusKm = useLocationStore((state) => state.setSearchRadiusKm);
  const setPermissionStatus = useLocationStore((state) => state.setPermissionStatus);
  const setLocationConsent = useLocationStore((state) => state.setLocationConsent);

  const [cityQuery, setCityQuery] = useState('');
  const [locating, setLocating] = useState(false);
  const [gpsNotice, setGpsNotice] = useState('');

  const matchingCities = useMemo(() => searchPunjabCities(cityQuery), [cityQuery]);

  const handleUseGps = async () => {
    setLocating(true);
    setGpsNotice('');
    try {
      const result = await requestAndFetchCurrentLocation();
      setPermissionStatus(result.status);
      if (!result.granted) {
        setGpsNotice(result.error);
        return;
      }

      setGpsLocation(result);
      await triggerSuccessHaptic();
      setGpsNotice(`GPS locked: ${result.cityLabel}`);

      await syncConsentScopedLocation({
        userId: user?.id,
        locationConsent,
        latitude: result.latitude,
        longitude: result.longitude,
        cityLabel: result.cityLabel,
        source: 'gps',
      });
    } catch {
      setGpsNotice('Unable to acquire GPS fix. Check device location services.');
    } finally {
      setLocating(false);
    }
  };

  const handleSelectCity = async (hub) => {
    triggerLightHaptic();
    setManualHub(hub);
    setGpsNotice(`Switched hub to ${hub.name}`);
    await syncConsentScopedLocation({
      userId: user?.id,
      locationConsent,
      latitude: hub.latitude,
      longitude: hub.longitude,
      cityLabel: hub.name,
      source: 'manual',
    });
  };

  const handleConsentToggle = async (nextVal) => {
    setLocationConsent(nextVal);
    const state = useLocationStore.getState();
    await syncConsentScopedLocation({
      userId: user?.id,
      locationConsent: nextVal,
      latitude: state.latitude,
      longitude: state.longitude,
      cityLabel: state.cityLabel,
      source: state.mode,
    });
  };

  return (
    <FilterBottomSheet
      visible={visible}
      title="Location & Discovery Radius"
      onClose={onClose}
      onApply={onClose}
      applyLabel="Done"
    >
      <View style={styles.topStatusRow}>
        <StatusBadge
          label={mode === 'gps' ? `Live GPS • ${cityLabel}` : `Manual • ${cityLabel}`}
          tone={mode === 'gps' ? 'accent' : 'primary'}
        />
      </View>

      <AppButton
        title="Use Current GPS Location"
        variant="accent"
        loading={locating}
        onPress={handleUseGps}
        leftIcon={<Ionicons name="navigate" size={18} color="#FFFFFF" />}
        fullWidth
      />

      {gpsNotice ? (
        <Text style={[typography.caption, { color: colors.textSecondary }]}>{gpsNotice}</Text>
      ) : null}

      <Text style={[typography.caption, styles.sectionLabel, { color: colors.textSecondary }]}>
        SEARCH OTHER PUNJAB CITIES
      </Text>
      <AppInput
        placeholder="Type city name (e.g. Amritsar, Bathinda)..."
        value={cityQuery}
        onChangeText={setCityQuery}
        leftIcon={<Ionicons name="search" size={17} color={colors.textSecondary} />}
      />

      <View style={styles.chipsWrap}>
        {matchingCities.map((hub) => (
          <SkillChip
            key={hub.name}
            label={hub.name}
            selected={mode === 'manual' && cityLabel === hub.name}
            onPress={() => handleSelectCity(hub)}
          />
        ))}
      </View>

      <Text style={[typography.caption, styles.sectionLabel, { color: colors.textSecondary }]}>
        DISCOVERY RADIUS
      </Text>
      <View style={styles.chipsWrap}>
        {RADIUS_OPTIONS.map((opt) => (
          <SkillChip
            key={opt.label}
            label={opt.label}
            selected={searchRadiusKm === opt.value}
            onPress={() => setSearchRadiusKm(opt.value)}
          />
        ))}
      </View>

      <View style={[styles.consentCard, { borderColor: colors.border, borderRadius: radii.md }]}>
        <View style={styles.consentText}>
          <Text style={[typography.bodyMedium, { color: colors.textPrimary }]}>
            Share Coarse Location With Employers
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            Only shares approximate area (~1-2 km precision) when you are available. Exact GPS
            coordinates stay private.
          </Text>
        </View>
        <Switch
          value={locationConsent}
          onValueChange={handleConsentToggle}
          trackColor={{ false: colors.border, true: colors.primary }}
        />
      </View>
    </FilterBottomSheet>
  );
}

const styles = StyleSheet.create({
  topStatusRow: { flexDirection: 'row', alignItems: 'center' },
  sectionLabel: { marginTop: 8 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  consentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderWidth: 1,
    padding: 12,
    marginTop: 8,
  },
  consentText: { flex: 1, gap: 2 },
});
