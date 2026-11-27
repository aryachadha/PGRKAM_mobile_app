/**
 * GeoCareer AR Typography System
 * Uses Inter font family with clear hierarchy for dashboards, stats, and body text.
 */

export const FONT_FAMILIES = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semiBold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
};

export const TYPOGRAPHY = {
  display: {
    fontFamily: FONT_FAMILIES.bold,
    fontSize: 30,
    lineHeight: 38,
    letterSpacing: -0.6,
  },
  h1: {
    fontFamily: FONT_FAMILIES.bold,
    fontSize: 24,
    lineHeight: 32,
    letterSpacing: -0.4,
  },
  h2: {
    fontFamily: FONT_FAMILIES.semiBold,
    fontSize: 20,
    lineHeight: 28,
    letterSpacing: -0.3,
  },
  h3: {
    fontFamily: FONT_FAMILIES.semiBold,
    fontSize: 17,
    lineHeight: 24,
    letterSpacing: -0.2,
  },
  subtitle: {
    fontFamily: FONT_FAMILIES.medium,
    fontSize: 15,
    lineHeight: 22,
  },
  body: {
    fontFamily: FONT_FAMILIES.regular,
    fontSize: 15,
    lineHeight: 22,
  },
  bodyMedium: {
    fontFamily: FONT_FAMILIES.medium,
    fontSize: 14,
    lineHeight: 20,
  },
  bodySmall: {
    fontFamily: FONT_FAMILIES.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  caption: {
    fontFamily: FONT_FAMILIES.medium,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.1,
  },
  overline: {
    fontFamily: FONT_FAMILIES.semiBold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  stat: {
    fontFamily: FONT_FAMILIES.bold,
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.5,
  },
};
