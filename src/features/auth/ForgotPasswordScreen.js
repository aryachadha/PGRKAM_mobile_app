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
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { forgotPasswordSchema } from './schemas';
import { sendPasswordReset } from '../../services/authService';
import { AppButton, AppCard, AppInput } from '../../components';
import { triggerSuccessHaptic } from '../../utils/haptics';

export function ForgotPasswordScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors, typography, radii } = useTheme();
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async ({ email }) => {
    setErrorMsg('');
    try {
      await sendPasswordReset(email);
      await triggerSuccessHaptic();
      setSent(true);
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to send reset email.');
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
      >
        <Pressable
          onPress={() => router.back()}
          style={[styles.backBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Ionicons name="chevron-back" size={20} color={colors.textPrimary} />
        </Pressable>

        <Text style={[typography.h1, { color: colors.textPrimary }]}>Reset Password</Text>
        <Text style={[typography.body, { color: colors.textSecondary }]}>
          Enter your registered email address and we will send you a secure Supabase password reset
          link.
        </Text>

        <AppCard>
          {sent ? (
            <View style={styles.sentBox}>
              <View
                style={[
                  styles.iconCircle,
                  { backgroundColor: colors.successSoft, borderRadius: radii.pill },
                ]}
              >
                <Ionicons name="mail-open-outline" size={28} color={colors.success} />
              </View>
              <Text style={[typography.h3, { color: colors.textPrimary }]}>Check Your Inbox</Text>
              <Text
                style={[typography.bodySmall, styles.centerText, { color: colors.textSecondary }]}
              >
                If an account exists for that email, a password reset link has been dispatched.
              </Text>
              <AppButton
                title="Back to Sign In"
                onPress={() => router.replace('/(auth)/login')}
                fullWidth
              />
            </View>
          ) : (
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
                    leftIcon={
                      <Ionicons name="mail-outline" size={18} color={colors.textSecondary} />
                    }
                  />
                )}
              />

              {errorMsg ? (
                <Text style={[typography.bodySmall, { color: colors.error }]}>{errorMsg}</Text>
              ) : null}

              <AppButton
                title="Send Reset Link"
                onPress={handleSubmit(onSubmit)}
                loading={isSubmitting}
                fullWidth
              />
            </View>
          )}
        </AppCard>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { paddingHorizontal: 20, gap: 16 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formGap: { gap: 14 },
  sentBox: { alignItems: 'center', gap: 12, paddingVertical: 8 },
  iconCircle: { width: 58, height: 58, alignItems: 'center', justifyContent: 'center' },
  centerText: { textAlign: 'center' },
});
