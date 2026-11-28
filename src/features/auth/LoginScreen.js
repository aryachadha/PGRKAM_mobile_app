import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { loginSchema } from './schemas';
import { signInWithEmail } from '../../services/authService';
import { isSupabaseConfigured } from '../../services/supabaseClient';
import { fetchFullProfile } from '../../services/profileService';
import { useAuthStore } from '../../store/authStore';
import { useOnboardingStore } from '../../store/onboardingStore';
import { getHomeRouteForRole } from '../../navigation/routes';
import { AppButton, AppCard, AppInput, StatusBadge } from '../../components';
import { triggerSuccessHaptic } from '../../utils/haptics';

export function LoginScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors, typography, radii } = useTheme();
  const setSession = useAuthStore((state) => state.setSession);
  const setProfile = useAuthStore((state) => state.setProfile);
  const selectedRole = useOnboardingStore((state) => state.selectedRole);

  const [authError, setAuthError] = useState('');

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values) => {
    setAuthError('');
    try {
      const data = await signInWithEmail(values);
      setSession(data.session);
      const fullProfile = await fetchFullProfile(data.user.id);
      setProfile(fullProfile);
      await triggerSuccessHaptic();

      if (!fullProfile?.onboarding_completed) {
        router.replace(
          fullProfile?.role === 'employer'
            ? '/(auth)/employer-onboarding'
            : '/(auth)/candidate-onboarding'
        );
        return;
      }
      router.replace(getHomeRouteForRole(fullProfile.role));
    } catch (err) {
      if (err?.message?.toLowerCase().includes('email not confirmed')) {
        router.push({
          pathname: '/(auth)/verify-email',
          params: { email: values.email },
        });
        return;
      }
      setAuthError(err?.message || 'Unable to sign in. Please check your credentials.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: Math.max(insets.top, 20), paddingBottom: Math.max(insets.bottom, 24) },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.topRow}>
          <Pressable
            onPress={() => router.replace('/onboarding')}
            style={[
              styles.backBtn,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons name="chevron-back" size={20} color={colors.textPrimary} />
          </Pressable>
          <StatusBadge
            label={isSupabaseConfigured ? 'Supabase Auth Live' : 'Configure .env for Auth'}
            tone={isSupabaseConfigured ? 'success' : 'warning'}
          />
        </View>

        <LinearGradient
          colors={colors.gradients.hero}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.hero, { borderRadius: radii.xl }]}
        >
          <Ionicons name="shield-checkmark" size={32} color="#FFFFFF" />
          <Text style={[typography.h1, styles.heroTitle]}>Welcome Back</Text>
          <Text style={[typography.bodySmall, styles.heroSub]}>
            Sign in to your GeoCareer AR account to sync saved jobs, applications, and nearby
            alerts.
          </Text>
        </LinearGradient>

        {!isSupabaseConfigured ? (
          <AppCard>
            <Text style={[typography.bodyMedium, { color: colors.warning }]}>
              Supabase environment keys missing
            </Text>
            <Text style={[typography.bodySmall, styles.envHint, { color: colors.textSecondary }]}>
              Copy .env.example to .env and add EXPO_PUBLIC_SUPABASE_URL and
              EXPO_PUBLIC_SUPABASE_ANON_KEY to test live registration and login. You can still
              preview the workspace below.
            </Text>
            <AppButton
              title="Open Workspace Preview"
              variant="secondary"
              size="sm"
              onPress={() => router.replace(getHomeRouteForRole(selectedRole))}
            />
          </AppCard>
        ) : null}

        <AppCard>
          <View style={styles.formGap}>
            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, value } }) => (
                <AppInput
                  label="Email Address"
                  placeholder="name@example.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={value}
                  onChangeText={onChange}
                  error={errors.email?.message}
                  leftIcon={<Ionicons name="mail-outline" size={18} color={colors.textSecondary} />}
                />
              )}
            />

            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, value } }) => (
                <AppInput
                  label="Password"
                  placeholder="Enter your password"
                  secureTextEntry
                  value={value}
                  onChangeText={onChange}
                  error={errors.password?.message}
                  leftIcon={
                    <Ionicons name="lock-closed-outline" size={18} color={colors.textSecondary} />
                  }
                />
              )}
            />

            <Pressable
              onPress={() => router.push('/(auth)/forgot-password')}
              style={styles.forgotWrap}
            >
              <Text style={[typography.caption, { color: colors.primary }]}>Forgot Password?</Text>
            </Pressable>

            {authError ? (
              <View
                style={[
                  styles.errorBanner,
                  { backgroundColor: colors.errorSoft, borderRadius: radii.md },
                ]}
              >
                <Ionicons name="alert-circle" size={18} color={colors.error} />
                <Text style={[typography.bodySmall, styles.errorText, { color: colors.error }]}>
                  {authError}
                </Text>
              </View>
            ) : null}

            <AppButton
              title="Sign In"
              onPress={handleSubmit(onSubmit)}
              loading={isSubmitting}
              fullWidth
              size="lg"
            />
          </View>
        </AppCard>

        <View style={styles.footerRow}>
          <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
            New to GeoCareer AR?
          </Text>
          <Pressable onPress={() => router.push('/(auth)/register')}>
            <Text style={[typography.bodyMedium, { color: colors.primary }]}>Create Account</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { paddingHorizontal: 20, gap: 16 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: { padding: 20, gap: 6 },
  heroTitle: { color: '#FFFFFF', marginTop: 4 },
  heroSub: { color: 'rgba(255,255,255,0.88)' },
  envHint: { marginTop: 4, marginBottom: 12 },
  formGap: { gap: 14 },
  forgotWrap: { alignSelf: 'flex-end' },
  errorBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12 },
  errorText: { flex: 1 },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
});
