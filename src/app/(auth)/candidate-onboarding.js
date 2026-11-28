import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../../theme';
import { AppHeader } from '../../components';
import { CandidateProfileForm } from '../../features/auth';

export default function CandidateOnboardingRoute() {
  const router = useRouter();
  const { colors } = useTheme();

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Candidate Onboarding"
        subtitle="Complete your PGRKAM talent profile"
        showThemeToggle
      />
      <CandidateProfileForm mode="onboarding" onSaved={() => router.replace('/(candidate)/home')} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
