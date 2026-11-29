import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../theme';
import { AppHeader, EmptyState } from '../components';

export default function NotFoundScreen() {
  const router = useRouter();
  const { colors } = useTheme();

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Screen Not Found"
        onBack={() => (router.canGoBack?.() ? router.back() : router.replace('/'))}
        showThemeToggle
      />
      <View style={styles.center}>
        <EmptyState
          icon="compass-outline"
          title="Route not available"
          description="That deep link or screen path could not be matched. Return to your dashboard."
          actionLabel="Go to Home"
          onAction={() => router.replace('/')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', padding: 20 },
});
