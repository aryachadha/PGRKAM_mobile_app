import {
  calculateBearingDegrees,
  calculateHaversineKm,
  getCardinalDirection,
} from '../../utils/geo';

export function normalizeAngle360(deg) {
  return ((deg % 360) + 360) % 360;
}

/**
 * Signed angular difference in [-180, +180] degrees.
 * Positive = target is to the right (clockwise); negative = to the left.
 */
export function normalizeSignedAngle(deg) {
  let angle = ((((deg + 180) % 360) + 360) % 360) - 180;
  if (angle === -180) angle = 180;
  return angle;
}

/**
 * Circular low-pass filter so compass heading wraps smoothly across 0/360 North.
 */
export function smoothHeading(prevHeading, nextHeading, alpha = 0.28) {
  if (typeof prevHeading !== 'number' || Number.isNaN(prevHeading)) {
    return normalizeAngle360(nextHeading);
  }
  const delta = normalizeSignedAngle(nextHeading - prevHeading);
  return normalizeAngle360(prevHeading + delta * alpha);
}

/**
 * Converts Magnetometer (x, y) microtesla reading to azimuth heading [0, 360).
 */
export function magnetometerToHeading({ x = 0, y = 0 } = {}) {
  let angle = Math.atan2(y, x) * (180 / Math.PI);
  angle = angle >= 0 ? angle : angle + 360;
  // Convert East=0 math angle to North=0 clockwise compass azimuth
  return Math.round(normalizeAngle360(90 - angle));
}

export function formatRelativeDirectionHint(relativeAngle, bearingDeg) {
  const cardinal = getCardinalDirection(bearingDeg);
  const abs = Math.abs(Math.round(relativeAngle));
  if (abs <= 12) return `Directly Ahead • ${cardinal}`;
  if (abs <= 38) {
    return relativeAngle > 0 ? `Slightly Right • ${cardinal}` : `Slightly Left • ${cardinal}`;
  }
  return relativeAngle > 0 ? `Turn Right ${abs}° • ${cardinal}` : `Turn Left ${abs}° • ${cardinal}`;
}

/**
 * Projects nearby opportunities into camera overlay screen coordinates based on
 * GPS coordinates, bearing, compass heading, and horizontal field of view.
 */
export function projectOpportunitiesToARView(
  items = [],
  {
    userLat,
    userLng,
    headingDeg = 0,
    viewportWidth = 390,
    viewportHeight = 844,
    fovDegrees = 68,
    maxRadiusKm = 25,
  }
) {
  const halfFov = fovDegrees / 2;
  const visibleMarkers = [];
  const offscreenHints = [];

  const withGeo = items
    .map((item) => {
      const distanceKm = calculateHaversineKm(userLat, userLng, item.latitude, item.longitude);
      if (distanceKm === null) return null;
      if (maxRadiusKm !== null && distanceKm > maxRadiusKm) return null;

      const bearingDeg = calculateBearingDegrees(userLat, userLng, item.latitude, item.longitude);
      const relativeAngle = normalizeSignedAngle(bearingDeg - headingDeg);
      const directionHint = formatRelativeDirectionHint(relativeAngle, bearingDeg);

      return {
        ...item,
        distanceKm,
        bearingDeg,
        relativeAngle,
        directionHint,
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.distanceKm - b.distanceKm);

  withGeo.forEach((item, idx) => {
    const absAngle = Math.abs(item.relativeAngle);
    if (absAngle <= halfFov) {
      // Map [-halfFov, +halfFov] to horizontal screen space with safe margins
      const ratio = item.relativeAngle / halfFov;
      const centerX = viewportWidth / 2 + ratio * (viewportWidth * 0.36);

      // Vertical depth stagger: closer items sit slightly lower, plus lane stagger to prevent overlap
      const laneOffset = (idx % 3) * 84;
      const distanceBias = Math.min(1, item.distanceKm / Math.max(maxRadiusKm || 25, 1)) * 46;
      const topY = Math.round(viewportHeight * 0.24 + laneOffset - distanceBias * 0.3);

      visibleMarkers.push({
        ...item,
        centerX,
        topY,
      });
    } else {
      offscreenHints.push({
        id: item.id,
        title: item.title,
        side: item.relativeAngle > 0 ? 'right' : 'left',
        angleDiff: Math.round(absAngle),
        distanceKm: item.distanceKm,
        bearingDeg: item.bearingDeg,
      });
    }
  });

  return {
    visibleMarkers: visibleMarkers.slice(0, 6),
    offscreenHints,
    totalInRadius: withGeo.length,
  };
}
