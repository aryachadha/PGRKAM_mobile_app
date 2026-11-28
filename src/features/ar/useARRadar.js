import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { useCameraPermissions } from 'expo-camera';
import * as Location from 'expo-location';
import { Magnetometer } from 'expo-sensors';
import { useIsFocused } from 'expo-router';
import { useAppLifecycle } from '../../hooks/useAppLifecycle';
import { useLocationStore } from '../../store/locationStore';
import { requestAndFetchCurrentLocation } from '../../services/locationService';
import { magnetometerToHeading, normalizeAngle360, smoothHeading } from './arMath';

/**
 * Manages camera + location + compass permissions, live GPS updates,
 * compass heading smoothing, and clean AppState / tab-focus lifecycle pausing.
 */
export function useARRadar() {
  const isFocused = useIsFocused();
  const { isForeground } = useAppLifecycle();
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();

  const latitude = useLocationStore((state) => state.latitude);
  const longitude = useLocationStore((state) => state.longitude);
  const cityLabel = useLocationStore((state) => state.cityLabel);
  const permissionStatus = useLocationStore((state) => state.permissionStatus);
  const setGpsLocation = useLocationStore((state) => state.setGpsLocation);
  const setPermissionStatus = useLocationStore((state) => state.setPermissionStatus);

  const [headingDeg, setHeadingDeg] = useState(0);
  const [headingOffset, setHeadingOffset] = useState(0);
  const [sensorSource, setSensorSource] = useState('compass'); // 'compass' | 'magnetometer' | 'manual'
  const [isLocating, setIsLocating] = useState(false);
  const [permissionError, setPermissionError] = useState('');

  const headingRef = useRef(0);

  const cameraGranted = Boolean(cameraPermission?.granted);
  const cameraDenied = cameraPermission?.status === 'denied' || cameraPermission?.granted === false;
  const cameraCanAskAgain = cameraPermission?.canAskAgain ?? true;
  const locationGranted = permissionStatus === 'granted';
  const isActive = isFocused && isForeground && cameraGranted;

  const requestAllPermissions = useCallback(async () => {
    setPermissionError('');
    const camRes = await requestCameraPermission();
    if (!camRes?.granted) {
      setPermissionError('Camera permission is required to display live geospatial AR overlays.');
      return false;
    }

    setIsLocating(true);
    try {
      const locRes = await requestAndFetchCurrentLocation();
      setPermissionStatus(locRes.status);
      if (locRes.granted) {
        setGpsLocation(locRes);
      } else {
        setPermissionError(
          'Location permission was denied. Using your selected Punjab hub coordinates instead.'
        );
      }
    } catch {
      setPermissionError('Unable to lock GPS coordinates. Using your selected city hub.');
    } finally {
      setIsLocating(false);
    }

    return true;
  }, [requestCameraPermission, setGpsLocation, setPermissionStatus]);

  const recenterRadar = useCallback(async () => {
    setHeadingOffset(0);
    setIsLocating(true);
    try {
      const locRes = await requestAndFetchCurrentLocation();
      setPermissionStatus(locRes.status);
      if (locRes.granted) {
        setGpsLocation(locRes);
      }
    } catch {
      // Keep current coordinates if GPS is temporarily unavailable
    } finally {
      setIsLocating(false);
    }
  }, [setGpsLocation, setPermissionStatus]);

  const nudgeHeading = useCallback((deltaDeg) => {
    setSensorSource('manual');
    setHeadingOffset((prev) => normalizeAngle360(prev + deltaDeg));
  }, []);

  // Subscribe to GPS position & compass heading ONLY while AR screen is focused & app in foreground
  useEffect(() => {
    if (!isActive || Platform.OS === 'web') return undefined;

    let headingSub = null;
    let magSub = null;
    let positionSub = null;
    let mounted = true;

    const updateSmoothedHeading = (rawHeading, source) => {
      if (!mounted || typeof rawHeading !== 'number' || Number.isNaN(rawHeading)) return;
      const smoothed = smoothHeading(headingRef.current, rawHeading);
      headingRef.current = smoothed;
      setHeadingDeg(Math.round(smoothed));
      setSensorSource(source);
    };

    (async () => {
      try {
        headingSub = await Location.watchHeadingAsync((data) => {
          const best =
            typeof data.trueHeading === 'number' && data.trueHeading >= 0
              ? data.trueHeading
              : data.magHeading;
          updateSmoothedHeading(best, 'compass');
        });
      } catch {
        // Fallback to Magnetometer sensor when Location heading is unavailable
        try {
          const available = await Magnetometer.isAvailableAsync();
          if (available && mounted) {
            Magnetometer.setUpdateInterval(180);
            magSub = Magnetometer.addListener((vec) => {
              updateSmoothedHeading(magnetometerToHeading(vec), 'magnetometer');
            });
          }
        } catch {
          setSensorSource('manual');
        }
      }

      if (locationGranted) {
        try {
          positionSub = await Location.watchPositionAsync(
            {
              accuracy: Location.Accuracy.Balanced,
              distanceInterval: 15,
              timeInterval: 5000,
            },
            (pos) => {
              if (!mounted) return;
              setGpsLocation({
                latitude: pos.coords.latitude,
                longitude: pos.coords.longitude,
                cityLabel,
              });
            }
          );
        } catch {
          // Ignore intermittent watchPosition failures
        }
      }
    })();

    return () => {
      mounted = false;
      headingSub?.remove?.();
      magSub?.remove?.();
      positionSub?.remove?.();
    };
  }, [cityLabel, isActive, locationGranted, setGpsLocation]);

  const effectiveHeading = normalizeAngle360(headingDeg + headingOffset);

  return {
    isActive,
    cameraPermission,
    cameraGranted,
    cameraDenied,
    cameraCanAskAgain,
    locationGranted,
    latitude: latitude ?? 30.7333,
    longitude: longitude ?? 76.7794,
    cityLabel: cityLabel || 'Chandigarh',
    headingDeg: effectiveHeading,
    sensorSource,
    isLocating,
    permissionError,
    requestAllPermissions,
    recenterRadar,
    nudgeHeading,
  };
}
