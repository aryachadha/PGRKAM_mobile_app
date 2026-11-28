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
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { registerSchema } from './schemas';
import { signUpWithEmail } from '../../services/authService';
import { useOnboardingStore } from '../../store/onboardingStore';
import { useAuthStore } from '../../store/authStore';
import { fetchFullProfile } from '../../services/profileService';
import { AppButton, AppCard, AppInput, SkillChip } from '../../components';
import { triggerSuccessHaptic } from '../../utils/haptics';

export function RegisterScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors, typography, radii } = useTheme();
  const defaultRole = useOnboardingStore((state) => state.selectedRole);
  const setSession = useAuthStore((state) => state.setSession);
  const setProfile = useAuthStore((state) => state.setProfile);

  const [submitError, setSubmitError] = useState('');

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      role: defaultRole === 'employer' ? 'employer' : 'candidate',
      password: '',
      confirmPassword: '',
    },
  });

  const activeRole = useWatch({ control, name: 'role' });

  const onSubmit = async (values) => {
    setSubmitError('');
    try {
      const data = await signUpWithEmail(values);
      await triggerSuccessHaptic();

      if (data.session) {
        setSession(data.session);
        const fullProfile = await fetchFullProfile(data.user.id);
        setProfile(fullProfile);
        router.replace(
          values.role === 'employer'
            ? '/(auth)/employer-onboarding'
            : '/(auth)/candidate-onboarding'
        );
      } else {
        router.replace({
          pathname: '/(auth)/verify-email',
          params: { email: values.email, role: values.role },
        });
      }
    } catch (err) {
      setSubmitError(err?.message || 'Registration failed. Please verify your details.');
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
          { paddingTop: Math.max(insets.top, 20), paddingBottom: Math.max(insets.bottom, 28) },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => router.back()}
            style={[
              styles.backBtn,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons name="chevron-back" size={20} color={colors.textPrimary} />
          </Pressable>
          <View style={styles.titleWrap}>
            <Text style={[typography.h1, { color: colors.textPrimary }]}>Create Account</Text>
            <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
              Register as a Candidate or Employer on GeoCareer AR
            </Text>
          </View>
        </View>

        <AppCard>
          <Text style={[typography.caption, styles.roleLabel, { color: colors.textPrimary }]}>
            ACCOUNT ROLE
          </Text>
          <View style={styles.roleChips}>
            <SkillChip
              label="Candidate (Job Seeker)"
              selected={activeRole === 'candidate'}
              onPress={() => setValue('role', 'candidate', { shouldValidate: true })}
            />
            <SkillChip
              label="Employer (Recruiter)"
              selected={activeRole === 'employer'}
              onPress={() => setValue('role', 'employer', { shouldValidate: true })}
            />
          </View>
          {errors.role ? (
            <Text style={[typography.caption, { color: colors.error }]}>{errors.role.message}</Text>
          ) : null}

          <View style={styles.formGap}>
            <Controller
              control={control}
              name="fullName"
              render={({ field: { onChange, value } }) => (
                <AppInput
                  label="Full Name"
                  placeholder="e.g. Gurpreet Singh"
                  value={value}
                  onChangeText={onChange}
                  error={errors.fullName?.message}
                  leftIcon={
                    <Ionicons name="person-outline" size={18} color={colors.textSecondary} />
                  }
                />
              )}
            />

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
              name="phone"
              render={({ field: { onChange, value } }) => (
                <AppInput
                  label="Phone Number (Optional)"
                  placeholder="+91 98765 43210"
                  keyboardType="phone-pad"
                  value={value}
                  onChangeText={onChange}
                  error={errors.phone?.message}
                  leftIcon={<Ionicons name="call-outline" size={18} color={colors.textSecondary} />}
                />
              )}
            />

            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, value } }) => (
                <AppInput
                  label="Password"
                  placeholder="Min 8 chars, upper, lower & number"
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

            <Controller
              control={control}
              name="confirmPassword"
              render={({ field: { onChange, value } }) => (
                <AppInput
                  label="Confirm Password"
                  placeholder="Re-enter your password"
                  secureTextEntry
                  value={value}
                  onChangeText={onChange}
                  error={errors.confirmPassword?.message}
                  leftIcon={
                    <Ionicons
                      name="checkmark-circle-outline"
                      size={18}
                      color={colors.textSecondary}
                    />
                  }
                />
              )}
            />

            {submitError ? (
              <View
                style={[
                  styles.errorBanner,
                  { backgroundColor: colors.errorSoft, borderRadius: radii.md },
                ]}
              >
                <Ionicons name="alert-circle" size={18} color={colors.error} />
                <Text style={[typography.bodySmall, styles.errorText, { color: colors.error }]}>
                  {submitError}
                </Text>
              </View>
            ) : null}

            <AppButton
              title="Create Account"
              onPress={handleSubmit(onSubmit)}
              loading={isSubmitting}
              fullWidth
              size="lg"
            />
          </View>
        </AppCard>

        <View style={styles.footerRow}>
          <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
            Already registered?
          </Text>
          <Pressable onPress={() => router.replace('/(auth)/login')}>
            <Text style={[typography.bodyMedium, { color: colors.primary }]}>Sign In</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { paddingHorizontal: 20, gap: 16 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleWrap: { flex: 1 },
  roleLabel: { marginBottom: 8 },
  roleChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  formGap: { gap: 14 },
  errorBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12 },
  errorText: { flex: 1 },
  footerRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 },
});
