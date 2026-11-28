import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { resendVerificationEmail } from '../../services/authService';
import { AppButton, AppCard, StatusBadge } from '../../components';

export function VerifyEmailScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams();
  const { colors, typography, radii } = useTheme();
  const [statusMessage, setStatusMessage] = useState('');
  const [sending, setSending] = useState(false);

  const email = typeof params.email === 'string' ? params.email : '';

  const handleResend = async () => {
    if (!email) {
      setStatusMessage('Return to login and enter your email to resend verification.');
      return;
    }
    setSending(true);
    setStatusMessage('');
    try {
      await resendVerificationEmail(email);
      setStatusMessage('Verification email sent. Check your inbox and spam folder.');
    } catch (err) {
      setStatusMessage(err?.message || 'Unable to resend verification email.');
    } finally {
      setSending(false);
    }
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          paddingTop: Math.max(insets.top, 24),
          paddingBottom: Math.max(insets.bottom, 24),
        },
      ]}
    >
      <AppCard style={styles.card}>
        <View
          style={[
            styles.iconCircle,
            { backgroundColor: colors.primarySoft, borderRadius: radii.pill },
          ]}
        >
          <Ionicons name="mail-unread-outline" size={32} color={colors.primary} />
        </View>
        <StatusBadge label="Email Verification Required" tone="primary" />
        <Text style={[typography.h2, styles.title, { color: colors.textPrimary }]}>
          Verify Your Email Address
        </Text>
        <Text style={[typography.bodySmall, styles.desc, { color: colors.textSecondary }]}>
          {email
            ? `We sent a confirmation link to ${email}. Click the link in your inbox, then sign in to complete your onboarding.`
            : 'Open the verification link sent to your email address, then return here to sign in.'}
        </Text>

        {statusMessage ? (
          <Text style={[typography.caption, styles.feedback, { color: colors.primary }]}>
            {statusMessage}
          </Text>
        ) : null}

        <View style={styles.actions}>
          <AppButton
            title="Resend Verification Email"
            variant="secondary"
            onPress={handleResend}
            loading={sending}
            fullWidth
          />
          <AppButton
            title="Proceed to Sign In"
            onPress={() => router.replace('/(auth)/login')}
            fullWidth
          />
        </View>
      </AppCard>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 20, justifyContent: 'center' },
  card: { alignItems: 'center', gap: 12, paddingVertical: 26 },
  iconCircle: { width: 64, height: 64, alignItems: 'center', justifyContent: 'center' },
  title: { textAlign: 'center' },
  desc: { textAlign: 'center', lineHeight: 20 },
  feedback: { textAlign: 'center' },
  actions: { width: '100%', gap: 10, marginTop: 8 },
});
