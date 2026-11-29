import React, { useState } from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { employerOnboardingSchema } from './schemas';
import { uploadAvatarImage, upsertEmployerProfile } from '../../services/profileService';
import { pickProfileImage } from '../../utils/mediaPicker';
import { useAuthStore } from '../../store/authStore';
import { PUNJAB_HUBS } from '../../constants';
import {
  AppButton,
  AppCard,
  AppInput,
  CustomModal,
  SkillChip,
  StatusBadge,
} from '../../components';
import { triggerSuccessHaptic } from '../../utils/haptics';

const VERIFICATION_TONES = {
  verified: { label: 'Verified Employer', tone: 'success' },
  pending: { label: 'Pending Admin Verification', tone: 'warning' },
  rejected: { label: 'Verification Rejected', tone: 'error' },
};

export function EmployerProfileForm({ mode = 'edit', onSaved }) {
  const { colors, typography, radii } = useTheme();
  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const setProfile = useAuthStore((state) => state.setProfile);

  const emp = profile?.employerProfile || {};
  const [avatarUri, setAvatarUri] = useState(profile?.avatar_url || '');
  const [pendingMediaSource, setPendingMediaSource] = useState(null);
  const [statusNote, setStatusNote] = useState({ type: '', text: '' });

  const verificationMeta =
    VERIFICATION_TONES[emp.verification_status] || VERIFICATION_TONES.pending;

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(employerOnboardingSchema),
    defaultValues: {
      fullName: profile?.full_name || '',
      phone: profile?.phone || '',
      organizationName: emp.organization_name || '',
      industry: emp.industry || '',
      contactEmail: emp.contact_email || profile?.email || user?.email || '',
      contactPhone: emp.contact_phone || profile?.phone || '',
      websiteUrl: emp.website_url || '',
      companyDescription: emp.company_description || '',
      organizationLocation: emp.organization_location || '',
      city: emp.city || 'Chandigarh',
    },
  });

  const watchedCity = useWatch({ control, name: 'city' });

  const handlePickLogo = async (source = 'library') => {
    setStatusNote({ type: '', text: '' });
    const picked = await pickProfileImage(source);
    if (picked.error) {
      setStatusNote({
        type: 'error',
        text: picked.error,
        canOpenSettings: picked.canOpenSettings,
      });
      return;
    }
    if (picked.uri) {
      setAvatarUri(picked.uri);
    }
  };

  const isLocalUnsavedLogo = Boolean(avatarUri && !avatarUri.startsWith('http'));

  const saveMutation = useMutation({
    mutationFn: async (values) => {
      if (!user?.id) throw new Error('You must be signed in to save organization details.');
      let finalAvatarUrl = avatarUri;
      if (avatarUri && !avatarUri.startsWith('http')) {
        finalAvatarUrl = await uploadAvatarImage(user.id, avatarUri);
      }
      return upsertEmployerProfile(user.id, { ...values, avatarUrl: finalAvatarUrl });
    },
    onSuccess: async (updatedProfile) => {
      setProfile(updatedProfile);
      await triggerSuccessHaptic();
      setStatusNote({ type: 'success', text: 'Employer profile saved.' });
      onSaved?.(updatedProfile);
    },
    onError: (err) => {
      setStatusNote({ type: 'error', text: err?.message || 'Unable to save employer profile.' });
    },
  });

  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      <AppCard>
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => setPendingMediaSource('library')}
            accessibilityRole="button"
            accessibilityLabel="Choose organization logo"
            style={[
              styles.logoBox,
              { backgroundColor: colors.primarySoft, borderRadius: radii.lg },
            ]}
          >
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={styles.logoImg} />
            ) : (
              <Ionicons name="business-outline" size={28} color={colors.primary} />
            )}
          </Pressable>
          <View style={styles.headerMeta}>
            <Text style={[typography.h3, { color: colors.textPrimary }]}>
              {emp.organization_name || 'Organization Profile'}
            </Text>
            <StatusBadge label={verificationMeta.label} tone={verificationMeta.tone} />
            {avatarUri ? (
              <StatusBadge
                label={isLocalUnsavedLogo ? 'Local Preview (Unsaved)' : 'Cloud Persisted'}
                tone={isLocalUnsavedLogo ? 'warning' : 'success'}
              />
            ) : null}
            <View style={styles.logoBtnWrap}>
              <AppButton
                title="Gallery"
                size="sm"
                variant="outline"
                onPress={() => setPendingMediaSource('library')}
              />
              <AppButton
                title="Camera"
                size="sm"
                variant="outline"
                onPress={() => setPendingMediaSource('camera')}
              />
              {isLocalUnsavedLogo ? (
                <AppButton
                  title="Discard Preview"
                  size="sm"
                  variant="ghost"
                  onPress={() => setAvatarUri(profile?.avatar_url || '')}
                />
              ) : null}
              {statusNote.canOpenSettings ? (
                <AppButton
                  title="Open Settings"
                  size="sm"
                  variant="secondary"
                  onPress={() => Linking.openSettings()}
                />
              ) : null}
            </View>
          </View>
        </View>
      </AppCard>

      <AppCard>
        <Text style={[typography.h3, styles.sectionTitle, { color: colors.textPrimary }]}>
          Organization & Contact Details
        </Text>
        <View style={styles.gap}>
          <Controller
            control={control}
            name="organizationName"
            render={({ field: { onChange, value } }) => (
              <AppInput
                label="Organization Name"
                placeholder="e.g. Punjab Mobility Solutions Pvt Ltd"
                value={value}
                onChangeText={onChange}
                error={errors.organizationName?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="industry"
            render={({ field: { onChange, value } }) => (
              <AppInput
                label="Industry"
                placeholder="e.g. Information Technology, Manufacturing, Solar"
                value={value}
                onChangeText={onChange}
                error={errors.industry?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="fullName"
            render={({ field: { onChange, value } }) => (
              <AppInput
                label="Recruiter / Contact Person"
                placeholder="Full name"
                value={value}
                onChangeText={onChange}
                error={errors.fullName?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="contactEmail"
            render={({ field: { onChange, value } }) => (
              <AppInput
                label="Contact Email"
                placeholder="careers@company.in"
                keyboardType="email-address"
                autoCapitalize="none"
                value={value}
                onChangeText={onChange}
                error={errors.contactEmail?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="contactPhone"
            render={({ field: { onChange, value } }) => (
              <AppInput
                label="Contact Phone"
                placeholder="+91 98765 43210"
                keyboardType="phone-pad"
                value={value}
                onChangeText={onChange}
                error={errors.contactPhone?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="websiteUrl"
            render={({ field: { onChange, value } }) => (
              <AppInput
                label="Website URL (Optional)"
                placeholder="https://company.in"
                autoCapitalize="none"
                value={value}
                onChangeText={onChange}
                error={errors.websiteUrl?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="companyDescription"
            render={({ field: { onChange, value } }) => (
              <AppInput
                label="Company Description"
                placeholder="Describe your organization, culture, and hiring focus..."
                multiline
                value={value}
                onChangeText={onChange}
                error={errors.companyDescription?.message}
              />
            )}
          />
        </View>
      </AppCard>

      <AppCard>
        <Text style={[typography.h3, styles.sectionTitle, { color: colors.textPrimary }]}>
          Organization Location
        </Text>
        <View style={styles.gap}>
          <Controller
            control={control}
            name="organizationLocation"
            render={({ field: { onChange, value } }) => (
              <AppInput
                label="Office / Facility Address"
                placeholder="e.g. Plot C-12, Phase 8B Industrial Area"
                value={value}
                onChangeText={onChange}
                error={errors.organizationLocation?.message}
              />
            )}
          />
        </View>

        <Text style={[typography.caption, styles.subLabel, { color: colors.textSecondary }]}>
          PUNJAB DISTRICT HUB
        </Text>
        <View style={styles.chipWrap}>
          {PUNJAB_HUBS.map((hub) => (
            <SkillChip
              key={hub.name}
              label={hub.name}
              selected={watchedCity === hub.name}
              onPress={() => setValue('city', hub.name, { shouldValidate: true })}
            />
          ))}
        </View>
      </AppCard>

      {statusNote.text ? (
        <Text
          style={[
            typography.bodySmall,
            styles.feedback,
            { color: statusNote.type === 'error' ? colors.error : colors.success },
          ]}
        >
          {statusNote.text}
        </Text>
      ) : null}

      <AppButton
        title={mode === 'onboarding' ? 'Submit & Enter Employer Hub' : 'Save Organization Profile'}
        onPress={handleSubmit((vals) => saveMutation.mutate(vals))}
        loading={saveMutation.isPending}
        fullWidth
        size="lg"
      />

      <CustomModal
        visible={Boolean(pendingMediaSource)}
        title={
          pendingMediaSource === 'camera'
            ? 'Camera Access for Organization Logo'
            : 'Photo Library Access'
        }
        description="GeoCareer AR uses your camera or gallery strictly to preview an organization logo locally. Your logo is only persisted when you tap Save."
        icon="camera-outline"
        confirmLabel="Continue"
        cancelLabel="Cancel"
        onConfirm={async () => {
          const src = pendingMediaSource;
          setPendingMediaSource(null);
          await handlePickLogo(src);
        }}
        onClose={() => setPendingMediaSource(null)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, gap: 16, paddingBottom: 40 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  logoBox: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logoImg: { width: 72, height: 72 },
  headerMeta: { flex: 1, gap: 6 },
  logoBtnWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sectionTitle: { marginBottom: 12 },
  gap: { gap: 12 },
  subLabel: { marginTop: 14, marginBottom: 8 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  feedback: { textAlign: 'center' },
});
