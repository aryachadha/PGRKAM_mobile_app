import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '../../theme';
import { useAuthStore } from '../../store/authStore';
import { signOutUser } from '../../services/authService';
import { isSupabaseConfigured } from '../../services/supabaseClient';
import { CandidateProfileForm } from '../../features/auth';
import { AppButton, AppCard, AppHeader, CustomModal, StatusBadge } from '../../components';

export default function CandidateProfileScreen() {
  const router = useRouter();
  const { colors, typography } = useTheme();
  const session = useAuthStore((state) => state.session);
  const profile = useAuthStore((state) => state.profile);
  const [logoutConfirm, setLogoutConfirm] = useState(false);

  const handleLogout = async () => {
    setLogoutConfirm(false);
    await signOutUser();
    router.replace('/(auth)/login');
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Candidate Profile"
        subtitle={profile?.email || 'Manage your PGRKAM talent account'}
        showThemeToggle
        rightAction={
          session?.user ? (
            <AppButton
              title="Sign Out"
              size="sm"
              variant="outline"
              onPress={() => setLogoutConfirm(true)}
              leftIcon={<Ionicons name="log-out-outline" size={16} color={colors.textPrimary} />}
            />
          ) : null
        }
      />

      {session?.user ? (
        <CandidateProfileForm mode="edit" />
      ) : (
        <ScrollView contentContainerStyle={styles.guestWrap}>
          <AppCard>
            <StatusBadge
              label={isSupabaseConfigured ? 'Sign In Required' : 'Supabase Auth Ready'}
              tone={isSupabaseConfigured ? 'primary' : 'warning'}
            />
            <Text style={[typography.h2, styles.guestTitle, { color: colors.textPrimary }]}>
              Sync Your Candidate Profile
            </Text>
            <Text style={[typography.bodySmall, styles.guestDesc, { color: colors.textSecondary }]}>
              Create an account or sign in to save your skills, resume URL, preferred Punjab hubs,
              and privacy-scoped availability.
            </Text>
            <View style={styles.btnGap}>
              <AppButton title="Sign In" onPress={() => router.push('/(auth)/login')} fullWidth />
              <AppButton
                title="Create Candidate Account"
                variant="secondary"
                onPress={() => router.push('/(auth)/register')}
                fullWidth
              />
            </View>
          </AppCard>
        </ScrollView>
      )}

      <CustomModal
        visible={logoutConfirm}
        title="Sign Out"
        description="Your local cache remains safe, and your session token will be cleared from SecureStore."
        icon="log-out-outline"
        tone="error"
        confirmLabel="Sign Out"
        onConfirm={handleLogout}
        onClose={() => setLogoutConfirm(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  guestWrap: { padding: 16, gap: 16 },
  guestTitle: { marginTop: 12, marginBottom: 6 },
  guestDesc: { marginBottom: 16, lineHeight: 20 },
  btnGap: { gap: 10 },
});
