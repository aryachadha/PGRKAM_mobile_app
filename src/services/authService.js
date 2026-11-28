import * as Linking from 'expo-linking';
import { supabase, isSupabaseConfigured } from './supabaseClient';
import { queryClient } from './queryClient';
import { useAuthStore } from '../store/authStore';
import { sanitizeText } from '../features/auth/schemas';

function assertSupabaseReady() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      'Supabase is not configured. Copy .env.example to .env and add your EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.'
    );
  }
}

export async function signUpWithEmail({ email, password, fullName, phone, role }) {
  assertSupabaseReady();
  const safeRole = role === 'employer' ? 'employer' : 'candidate';
  const redirectTo = Linking.createURL('/(auth)/verify-email');

  const { data, error } = await supabase.auth.signUp({
    email: sanitizeText(email).toLowerCase(),
    password,
    options: {
      emailRedirectTo: redirectTo,
      data: {
        full_name: sanitizeText(fullName),
        phone: sanitizeText(phone),
        role: safeRole,
      },
    },
  });

  if (error) throw error;
  return data;
}

export async function signInWithEmail({ email, password }) {
  assertSupabaseReady();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: sanitizeText(email).toLowerCase(),
    password,
  });
  if (error) throw error;
  return data;
}

export async function signOutUser() {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }
  useAuthStore.getState().clearSession();
  queryClient.clear();
}

export async function sendPasswordReset(email) {
  assertSupabaseReady();
  const redirectTo = Linking.createURL('/(auth)/login');
  const { error } = await supabase.auth.resetPasswordForEmail(sanitizeText(email).toLowerCase(), {
    redirectTo,
  });
  if (error) throw error;
}

export async function resendVerificationEmail(email) {
  assertSupabaseReady();
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: sanitizeText(email).toLowerCase(),
  });
  if (error) throw error;
}

export async function getCurrentSession() {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session ?? null;
}
