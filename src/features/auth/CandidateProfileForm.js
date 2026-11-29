import React, { useState } from 'react';
import {
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { candidateOnboardingSchema } from './schemas';
import {
  DEFAULT_SKILLS,
  fetchAllSkills,
  uploadAvatarImage,
  upsertCandidateProfile,
} from '../../services/profileService';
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
import { triggerSelectionHaptic, triggerSuccessHaptic } from '../../utils/haptics';

const CATEGORY_OPTIONS = [
  { id: 'job', label: 'Full-Time Jobs' },
  { id: 'gig', label: 'Gig Work' },
  { id: 'skill', label: 'Skill Programs' },
  { id: 'counselling', label: 'Foreign Counselling' },
];

const EMPLOYMENT_TYPES = [
  { id: 'full_time', label: 'Full-Time' },
  { id: 'part_time', label: 'Part-Time' },
  { id: 'gig', label: 'Gig' },
  { id: 'internship', label: 'Internship' },
  { id: 'contract', label: 'Contract' },
];

const AVAILABILITY_OPTIONS = [
  { id: 'available', label: 'Available Now' },
  { id: 'open_to_offers', label: 'Open to Offers' },
  { id: 'not_looking', label: 'Not Looking' },
];

const LANGUAGE_OPTIONS = ['English', 'Punjabi', 'Hindi'];

export function CandidateProfileForm({ mode = 'edit', onSaved }) {
  const { colors, typography, radii } = useTheme();
  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const setProfile = useAuthStore((state) => state.setProfile);

  const cand = profile?.candidateProfile || {};
  const [avatarUri, setAvatarUri] = useState(profile?.avatar_url || '');
  const [pendingMediaSource, setPendingMediaSource] = useState(null);
  const [statusNote, setStatusNote] = useState({ type: '', text: '' });

  const { data: skillsCatalog = [] } = useQuery({
    queryKey: ['skills-catalog'],
    queryFn: fetchAllSkills,
  });

  const skillChoices = skillsCatalog.length ? skillsCatalog.map((s) => s.name) : DEFAULT_SKILLS;

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(candidateOnboardingSchema),
    defaultValues: {
      fullName: profile?.full_name || '',
      phone: profile?.phone || '',
      headline: cand.headline || '',
      education: cand.education || '',
      experienceYears: String(cand.experience_years ?? 0),
      skills: cand.skills?.length ? cand.skills : ['JavaScript'],
      preferredCategories: cand.preferred_job_categories?.length
        ? cand.preferred_job_categories
        : ['job'],
      preferredLocations: cand.preferred_locations?.length
        ? cand.preferred_locations
        : ['Chandigarh'],
      expectedSalaryMin: cand.expected_salary_min ? String(cand.expected_salary_min) : '',
      expectedSalaryMax: cand.expected_salary_max ? String(cand.expected_salary_max) : '',
      employmentType: cand.employment_type || 'full_time',
      resumeUrl: cand.resume_url || '',
      languages: cand.languages?.length ? cand.languages : ['English', 'Punjabi'],
      availabilityStatus: cand.availability_status || 'available',
      locationConsent: Boolean(cand.location_consent),
      city: cand.city || 'Chandigarh',
    },
  });

  const watchedSkills = useWatch({ control, name: 'skills' });
  const watchedCategories = useWatch({ control, name: 'preferredCategories' });
  const watchedLocations = useWatch({ control, name: 'preferredLocations' });
  const watchedLanguages = useWatch({ control, name: 'languages' });
  const watchedEmployment = useWatch({ control, name: 'employmentType' });
  const watchedAvailability = useWatch({ control, name: 'availabilityStatus' });
  const watchedCity = useWatch({ control, name: 'city' });

  const toggleMulti = (fieldName, currentList, value) => {
    triggerSelectionHaptic();
    const exists = currentList.includes(value);
    const next = exists ? currentList.filter((item) => item !== value) : [...currentList, value];
    setValue(fieldName, next, { shouldValidate: true });
  };

  const handlePickAvatar = async (source = 'library') => {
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

  const isLocalUnsavedAvatar = Boolean(avatarUri && !avatarUri.startsWith('http'));

  const saveMutation = useMutation({
    mutationFn: async (values) => {
      if (!user?.id) throw new Error('You must be signed in to save your profile.');
      let finalAvatarUrl = avatarUri;
      if (avatarUri && !avatarUri.startsWith('http')) {
        finalAvatarUrl = await uploadAvatarImage(user.id, avatarUri);
      }
      return upsertCandidateProfile(user.id, { ...values, avatarUrl: finalAvatarUrl });
    },
    onSuccess: async (updatedProfile) => {
      setProfile(updatedProfile);
      await triggerSuccessHaptic();
      setStatusNote({ type: 'success', text: 'Candidate profile saved.' });
      onSaved?.(updatedProfile);
    },
    onError: (err) => {
      setStatusNote({ type: 'error', text: err?.message || 'Unable to save profile.' });
    },
  });

  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      <AppCard>
        <View style={styles.avatarRow}>
          <Pressable
            onPress={() => setPendingMediaSource('library')}
            accessibilityRole="button"
            accessibilityLabel="Choose profile photo"
            style={[
              styles.avatarBox,
              { backgroundColor: colors.primarySoft, borderRadius: radii.pill },
            ]}
          >
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={styles.avatarImg} />
            ) : (
              <Ionicons name="camera-outline" size={26} color={colors.primary} />
            )}
          </Pressable>
          <View style={styles.avatarMeta}>
            <Text style={[typography.h3, { color: colors.textPrimary }]}>
              {profile?.full_name || 'Candidate Profile'}
            </Text>
            <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
              {profile?.email || user?.email || 'Verified Session'}
            </Text>
            <View style={styles.badgeRow}>
              <StatusBadge label={`${cand.profile_completion ?? 20}% Complete`} tone="accent" />
              {avatarUri ? (
                <StatusBadge
                  label={isLocalUnsavedAvatar ? 'Local Preview (Unsaved)' : 'Cloud Persisted'}
                  tone={isLocalUnsavedAvatar ? 'warning' : 'success'}
                />
              ) : null}
            </View>
            <View style={styles.badgeRow}>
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
              {isLocalUnsavedAvatar ? (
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
          Personal & Qualifications
        </Text>
        <View style={styles.gap}>
          <Controller
            control={control}
            name="fullName"
            render={({ field: { onChange, value } }) => (
              <AppInput
                label="Full Name"
                placeholder="Your full name"
                value={value}
                onChangeText={onChange}
                error={errors.fullName?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="phone"
            render={({ field: { onChange, value } }) => (
              <AppInput
                label="Phone Number"
                placeholder="+91 98765 43210"
                keyboardType="phone-pad"
                value={value}
                onChangeText={onChange}
                error={errors.phone?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="headline"
            render={({ field: { onChange, value } }) => (
              <AppInput
                label="Career Headline"
                placeholder="e.g. React Native Developer / Solar Technician"
                value={value}
                onChangeText={onChange}
                error={errors.headline?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="education"
            render={({ field: { onChange, value } }) => (
              <AppInput
                label="Highest Education"
                placeholder="e.g. B.Tech CSE, ITI Electrician, 12th Pass"
                value={value}
                onChangeText={onChange}
                error={errors.education?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="experienceYears"
            render={({ field: { onChange, value } }) => (
              <AppInput
                label="Years of Experience"
                placeholder="0"
                keyboardType="decimal-pad"
                value={value}
                onChangeText={onChange}
                error={errors.experienceYears?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="resumeUrl"
            render={({ field: { onChange, value } }) => (
              <AppInput
                label="Resume URL (Optional)"
                placeholder="https://drive.google.com/..."
                autoCapitalize="none"
                value={value}
                onChangeText={onChange}
                error={errors.resumeUrl?.message}
              />
            )}
          />
        </View>
      </AppCard>

      <AppCard>
        <Text style={[typography.h3, styles.sectionTitle, { color: colors.textPrimary }]}>
          Skills & Languages
        </Text>
        <Text style={[typography.caption, styles.labelGap, { color: colors.textSecondary }]}>
          SELECT YOUR SKILLS
        </Text>
        <View style={styles.chipWrap}>
          {skillChoices.map((skill) => (
            <SkillChip
              key={skill}
              label={skill}
              selected={watchedSkills.includes(skill)}
              onPress={() => toggleMulti('skills', watchedSkills, skill)}
            />
          ))}
        </View>
        {errors.skills ? (
          <Text style={[typography.caption, styles.errText, { color: colors.error }]}>
            {errors.skills.message}
          </Text>
        ) : null}

        <Text style={[typography.caption, styles.subLabel, { color: colors.textSecondary }]}>
          LANGUAGES SPOKEN
        </Text>
        <View style={styles.chipWrap}>
          {LANGUAGE_OPTIONS.map((lang) => (
            <SkillChip
              key={lang}
              label={lang}
              selected={watchedLanguages.includes(lang)}
              onPress={() => toggleMulti('languages', watchedLanguages, lang)}
            />
          ))}
        </View>
        {errors.languages ? (
          <Text style={[typography.caption, styles.errText, { color: colors.error }]}>
            {errors.languages.message}
          </Text>
        ) : null}
      </AppCard>

      <AppCard>
        <Text style={[typography.h3, styles.sectionTitle, { color: colors.textPrimary }]}>
          Preferences, Salary & Privacy
        </Text>
        <Text style={[typography.caption, styles.labelGap, { color: colors.textSecondary }]}>
          OPPORTUNITY CATEGORIES
        </Text>
        <View style={styles.chipWrap}>
          {CATEGORY_OPTIONS.map((cat) => (
            <SkillChip
              key={cat.id}
              label={cat.label}
              selected={watchedCategories.includes(cat.id)}
              onPress={() => toggleMulti('preferredCategories', watchedCategories, cat.id)}
            />
          ))}
        </View>
        {errors.preferredCategories ? (
          <Text style={[typography.caption, styles.errText, { color: colors.error }]}>
            {errors.preferredCategories.message}
          </Text>
        ) : null}

        <Text style={[typography.caption, styles.subLabel, { color: colors.textSecondary }]}>
          CURRENT CITY HUB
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

        <Text style={[typography.caption, styles.subLabel, { color: colors.textSecondary }]}>
          PREFERRED LOCATIONS
        </Text>
        <View style={styles.chipWrap}>
          {PUNJAB_HUBS.map((hub) => (
            <SkillChip
              key={hub.name}
              label={hub.name}
              selected={watchedLocations.includes(hub.name)}
              onPress={() => toggleMulti('preferredLocations', watchedLocations, hub.name)}
            />
          ))}
        </View>

        <Text style={[typography.caption, styles.subLabel, { color: colors.textSecondary }]}>
          EMPLOYMENT TYPE
        </Text>
        <View style={styles.chipWrap}>
          {EMPLOYMENT_TYPES.map((type) => (
            <SkillChip
              key={type.id}
              label={type.label}
              selected={watchedEmployment === type.id}
              onPress={() => setValue('employmentType', type.id, { shouldValidate: true })}
            />
          ))}
        </View>

        <View style={styles.salaryRow}>
          <View style={styles.half}>
            <Controller
              control={control}
              name="expectedSalaryMin"
              render={({ field: { onChange, value } }) => (
                <AppInput
                  label="Min Salary (INR/mo)"
                  placeholder="15000"
                  keyboardType="numeric"
                  value={value}
                  onChangeText={onChange}
                  error={errors.expectedSalaryMin?.message}
                />
              )}
            />
          </View>
          <View style={styles.half}>
            <Controller
              control={control}
              name="expectedSalaryMax"
              render={({ field: { onChange, value } }) => (
                <AppInput
                  label="Max Salary (INR/mo)"
                  placeholder="45000"
                  keyboardType="numeric"
                  value={value}
                  onChangeText={onChange}
                  error={errors.expectedSalaryMax?.message}
                />
              )}
            />
          </View>
        </View>

        <Text style={[typography.caption, styles.subLabel, { color: colors.textSecondary }]}>
          AVAILABILITY STATUS
        </Text>
        <View style={styles.chipWrap}>
          {AVAILABILITY_OPTIONS.map((opt) => (
            <SkillChip
              key={opt.id}
              label={opt.label}
              selected={watchedAvailability === opt.id}
              onPress={() => setValue('availabilityStatus', opt.id, { shouldValidate: true })}
            />
          ))}
        </View>

        <Controller
          control={control}
          name="locationConsent"
          render={({ field: { onChange, value } }) => (
            <View
              style={[styles.consentRow, { borderColor: colors.border, borderRadius: radii.md }]}
            >
              <View style={styles.consentText}>
                <Text style={[typography.bodyMedium, { color: colors.textPrimary }]}>
                  Allow Nearby Employer Discovery
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary }]}>
                  Shares only coarse city/radius match with verified employers. Exact GPS
                  coordinates are never exposed.
                </Text>
              </View>
              <Switch
                value={value}
                onValueChange={onChange}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>
          )}
        />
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
        title={mode === 'onboarding' ? 'Complete Onboarding & Continue' : 'Save Candidate Profile'}
        onPress={handleSubmit((vals) => saveMutation.mutate(vals))}
        loading={saveMutation.isPending}
        fullWidth
        size="lg"
      />

      <CustomModal
        visible={Boolean(pendingMediaSource)}
        title={
          pendingMediaSource === 'camera'
            ? 'Camera Access for Profile Photo'
            : 'Photo Library Access'
        }
        description="GeoCareer AR uses your camera or gallery strictly to preview a profile image locally. Your photo is only persisted when you tap Save."
        icon="camera-outline"
        confirmLabel="Continue"
        cancelLabel="Cancel"
        onConfirm={async () => {
          const src = pendingMediaSource;
          setPendingMediaSource(null);
          await handlePickAvatar(src);
        }}
        onClose={() => setPendingMediaSource(null)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, gap: 16, paddingBottom: 40 },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatarBox: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: 72, height: 72 },
  avatarMeta: { flex: 1, gap: 4 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  sectionTitle: { marginBottom: 12 },
  gap: { gap: 12 },
  labelGap: { marginBottom: 8 },
  subLabel: { marginTop: 16, marginBottom: 8 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  errText: { marginTop: 6 },
  salaryRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
  half: { flex: 1 },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderWidth: 1,
    padding: 12,
    marginTop: 16,
  },
  consentText: { flex: 1, gap: 2 },
  feedback: { textAlign: 'center' },
});
