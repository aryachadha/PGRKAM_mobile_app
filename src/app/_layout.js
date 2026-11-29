import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import {
  hideAsync as hideSplashScreenAsync,
  preventAutoHideAsync as preventSplashScreenAutoHideAsync,
} from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import { ThemeProvider, useTheme } from '../theme';
import { queryClient } from '../services/queryClient';
import { useAuthSession } from '../hooks/useAuthSession';
import { useAppLifecycle } from '../hooks/useAppLifecycle';
import { useNotificationSetup } from '../hooks/useNotificationSetup';
import { ErrorBoundary, LoadingState } from '../components';

preventSplashScreenAutoHideAsync?.().catch?.(() => {});

function RootNavigator() {
  const { isDark } = useTheme();
  useAuthSession();
  useAppLifecycle();
  useNotificationSetup();

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(candidate)" />
        <Stack.Screen name="(employer)" />
        <Stack.Screen name="(admin)" />
        <Stack.Screen name="chat/[peerId]" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      hideSplashScreenAsync?.().catch?.(() => {});
    }
  }, [fontsLoaded, fontError]);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <ErrorBoundary>
              {!fontsLoaded && !fontError ? (
                <LoadingState message="Initializing GeoCareer AR..." />
              ) : (
                <RootNavigator />
              )}
            </ErrorBoundary>
          </ThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
