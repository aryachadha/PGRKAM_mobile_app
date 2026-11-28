import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../../theme';
import { AppHeader } from '../../components';
import { EmployerProfileForm } from '../../features/auth';

export default function EmployerOnboardingRoute() {
  const router = useRouter();
  const { colors } = useTheme();

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Employer Onboarding"
        subtitle="Register your organization for verification"
        showThemeToggle
      />
      <EmployerProfileForm
        mode="onboarding"
        onSaved={() => router.replace('/(employer)/dashboard')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
