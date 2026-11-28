import {
  formatRelativeDirectionHint,
  magnetometerToHeading,
  normalizeAngle360,
  normalizeSignedAngle,
  projectOpportunitiesToARView,
  smoothHeading,
} from '../../src/features/ar/arMath';
import { DEMO_OPPORTUNITIES } from '../../src/constants/demoCatalog';

describe('Phase 5 Geospatial AR Math & Projection', () => {
  it('normalizes signed angles cleanly across North 0/360 boundary', () => {
    expect(normalizeAngle360(-30)).toBe(330);
    expect(normalizeSignedAngle(5 - 355)).toBe(10);
    expect(normalizeSignedAngle(355 - 5)).toBe(-10);

    // Smoothing across 355 -> 5 moves clockwise toward 0/360 rather than backwards
    const smoothed = smoothHeading(355, 5, 0.5);
    expect(smoothed).toBe(0);
  });

  it('converts magnetometer vectors and formats directional hints', () => {
    expect(magnetometerToHeading({ x: 0, y: 1 })).toBe(0); // North
    expect(magnetometerToHeading({ x: 1, y: 0 })).toBe(90); // East
    expect(formatRelativeDirectionHint(5, 3)).toBe('Directly Ahead • N');
    expect(formatRelativeDirectionHint(25, 45)).toBe('Slightly Right • NE');
    expect(formatRelativeDirectionHint(-75, 270)).toBe('Turn Left 75° • W');
  });

  it('projects in-FOV opportunities to screen coords and tracks offscreen hints', () => {
    // From Chandigarh (30.7333, 76.7794): Mohali demo-job-1 is ~SW (bearing ~250 deg)
    const southWestView = projectOpportunitiesToARView(DEMO_OPPORTUNITIES, {
      userLat: 30.7333,
      userLng: 76.7794,
      headingDeg: 245,
      viewportWidth: 400,
      viewportHeight: 800,
      maxRadiusKm: 25,
    });

    expect(southWestView.totalInRadius).toBeGreaterThan(0);
    expect(southWestView.visibleMarkers.some((m) => m.id === 'demo-job-1')).toBe(true);

    // Facing East (90 deg) pushes SW Mohali off-screen to the right/left hints
    const eastView = projectOpportunitiesToARView(DEMO_OPPORTUNITIES, {
      userLat: 30.7333,
      userLng: 76.7794,
      headingDeg: 90,
      viewportWidth: 400,
      viewportHeight: 800,
      maxRadiusKm: 25,
    });
    expect(eastView.offscreenHints.length).toBeGreaterThan(0);
  });
});
