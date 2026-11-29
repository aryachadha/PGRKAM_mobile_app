import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { PUNJAB_HUBS } from '../../constants';
import { DEFAULT_SKILLS } from '../../services/profileService';
import { jobListingSchema } from './jobSchemas';
import { AppButton, AppInput, SkillChip } from '../../components';
import { triggerSelectionHaptic } from '../../utils/haptics';

const CATEGORIES = [
  { id: 'job', label: 'Full-Time Job' },
  { id: 'gig', label: 'Gig Work' },
  { id: 'skill', label: 'Skill Program' },
  { id: 'counselling', label: 'Counselling' },
];

const EMP_TYPES = [
  { id: 'full_time', label: 'Full-Time' },
  { id: 'part_time', label: 'Part-Time' },
  { id: 'gig', label: 'Gig' },
  { id: 'internship', label: 'Internship' },
  { id: 'contract', label: 'Contract' },
  { id: 'training', label: 'Training' },
];

export function JobEditorSheet({ visible, initialJob, onClose, onSave, isSaving }) {
  const insets = useSafeAreaInsets();
  const { colors, typography } = useTheme();
  const [submitError, setSubmitError] = useState('');

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(jobListingSchema),
    defaultValues: {
      title: '',
      description: '',
      responsibilities: '',
      qualifications: '',
      category: 'job',
      employment_type: 'full_time',
      min_experience_years: '0',
      education_required: 'Graduate',
      salary_min: '',
      salary_max: '',
      salary_period: 'mo',
      vacancies: '1',
      location_name: '',
      city: PUNJAB_HUBS[0].name,
      skills: ['JavaScript'],
      external_apply_url: '',
    },
  });

  useEffect(() => {
    if (!visible) return;
    if (initialJob) {
      reset({
        title: initialJob.title || '',
        description: initialJob.description || '',
        responsibilities: initialJob.responsibilities || '',
        qualifications: initialJob.qualifications || '',
        category: initialJob.category || 'job',
        employment_type: initialJob.employment_type || 'full_time',
        min_experience_years: String(initialJob.min_experience_years ?? 0),
        education_required: initialJob.education_required || 'Graduate',
        salary_min: initialJob.salary_min ? String(initialJob.salary_min) : '',
        salary_max: initialJob.salary_max ? String(initialJob.salary_max) : '',
        salary_period: initialJob.salary_period || 'mo',
        vacancies: String(initialJob.vacancies ?? 1),
        location_name: initialJob.location_name || '',
        city: initialJob.city || PUNJAB_HUBS[0].name,
        skills: initialJob.skills?.length ? initialJob.skills : ['JavaScript'],
        external_apply_url: initialJob.external_apply_url || '',
      });
    } else {
      reset({
        title: '',
        description: '',
        responsibilities: '',
        qualifications: '',
        category: 'job',
        employment_type: 'full_time',
        min_experience_years: '0',
        education_required: 'Graduate',
        salary_min: '',
        salary_max: '',
        salary_period: 'mo',
        vacancies: '1',
        location_name: '',
        city: PUNJAB_HUBS[0].name,
        skills: ['JavaScript'],
        external_apply_url: '',
      });
    }
  }, [initialJob, reset, visible]);

  const watchedCat = useWatch({ control, name: 'category' });
  const watchedEmp = useWatch({ control, name: 'employment_type' });
  const watchedCity = useWatch({ control, name: 'city' });
  const watchedSkills = useWatch({ control, name: 'skills' });

  const toggleSkill = (skill) => {
    triggerSelectionHaptic();
    const exists = watchedSkills.includes(skill);
    const next = exists ? watchedSkills.filter((s) => s !== skill) : [...watchedSkills, skill];
    setValue('skills', next, { shouldValidate: true });
  };

  const handleFormSubmit = async (values) => {
    setSubmitError('');
    try {
      await onSave(values, initialJob?.id || null);
      onClose();
    } catch (err) {
      setSubmitError(err?.message || 'Unable to save job listing.');
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={[styles.root, { backgroundColor: colors.background }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View
          style={[
            styles.header,
            {
              paddingTop: Math.max(insets.top, 16),
              borderBottomColor: colors.border,
            },
          ]}
        >
          <Text style={[typography.h2, { color: colors.textPrimary }]}>
            {initialJob ? 'Edit Job Listing' : 'Create Job Listing'}
          </Text>
          <AppButton
            title="Cancel"
            size="sm"
            variant="ghost"
            onPress={() => {
              setSubmitError('');
              onClose();
            }}
          />
        </View>

        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Controller
            control={control}
            name="title"
            render={({ field: { onChange, value } }) => (
              <AppInput
                label="Job Title"
                placeholder="e.g. Junior React Native Developer"
                value={value}
                onChangeText={onChange}
                error={errors.title?.message}
              />
            )}
          />

          <Text style={[typography.caption, { color: colors.textSecondary }]}>CATEGORY</Text>
          <View style={styles.chipWrap}>
            {CATEGORIES.map((c) => (
              <SkillChip
                key={c.id}
                label={c.label}
                selected={watchedCat === c.id}
                onPress={() => setValue('category', c.id, { shouldValidate: true })}
              />
            ))}
          </View>

          <Text style={[typography.caption, { color: colors.textSecondary }]}>EMPLOYMENT TYPE</Text>
          <View style={styles.chipWrap}>
            {EMP_TYPES.map((t) => (
              <SkillChip
                key={t.id}
                label={t.label}
                selected={watchedEmp === t.id}
                onPress={() => setValue('employment_type', t.id, { shouldValidate: true })}
              />
            ))}
          </View>

          <Controller
            control={control}
            name="description"
            render={({ field: { onChange, value } }) => (
              <AppInput
                label="Description"
                placeholder="Describe role scope, shift timings, and team..."
                multiline
                value={value}
                onChangeText={onChange}
                error={errors.description?.message}
              />
            )}
          />

          <View style={styles.row}>
            <View style={styles.half}>
              <Controller
                control={control}
                name="min_experience_years"
                render={({ field: { onChange, value } }) => (
                  <AppInput
                    label="Min Exp (Years)"
                    keyboardType="numeric"
                    value={value}
                    onChangeText={onChange}
                    error={errors.min_experience_years?.message}
                  />
                )}
              />
            </View>
            <View style={styles.half}>
              <Controller
                control={control}
                name="vacancies"
                render={({ field: { onChange, value } }) => (
                  <AppInput
                    label="Vacancies"
                    keyboardType="numeric"
                    value={value}
                    onChangeText={onChange}
                    error={errors.vacancies?.message}
                  />
                )}
              />
            </View>
          </View>

          <View style={styles.row}>
            <View style={styles.half}>
              <Controller
                control={control}
                name="salary_min"
                render={({ field: { onChange, value } }) => (
                  <AppInput
                    label="Min Salary (INR)"
                    placeholder="20000"
                    keyboardType="numeric"
                    value={value}
                    onChangeText={onChange}
                    error={errors.salary_min?.message}
                  />
                )}
              />
            </View>
            <View style={styles.half}>
              <Controller
                control={control}
                name="salary_max"
                render={({ field: { onChange, value } }) => (
                  <AppInput
                    label="Max Salary (INR)"
                    placeholder="45000"
                    keyboardType="numeric"
                    value={value}
                    onChangeText={onChange}
                    error={errors.salary_max?.message}
                  />
                )}
              />
            </View>
          </View>

          <Controller
            control={control}
            name="education_required"
            render={({ field: { onChange, value } }) => (
              <AppInput
                label="Education Requirement"
                placeholder="e.g. Graduate / ITI / 12th Pass"
                value={value}
                onChangeText={onChange}
                error={errors.education_required?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="location_name"
            render={({ field: { onChange, value } }) => (
              <AppInput
                label="Work Location Address"
                placeholder="e.g. Phase 8B IT Park"
                value={value}
                onChangeText={onChange}
                error={errors.location_name?.message}
              />
            )}
          />

          <Text style={[typography.caption, { color: colors.textSecondary }]}>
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

          <Text style={[typography.caption, { color: colors.textSecondary }]}>REQUIRED SKILLS</Text>
          <View style={styles.chipWrap}>
            {DEFAULT_SKILLS.map((skill) => (
              <SkillChip
                key={skill}
                label={skill}
                selected={watchedSkills.includes(skill)}
                onPress={() => toggleSkill(skill)}
              />
            ))}
          </View>
          {errors.skills ? (
            <Text style={[typography.caption, { color: colors.error }]}>
              {errors.skills.message}
            </Text>
          ) : null}

          <Controller
            control={control}
            name="external_apply_url"
            render={({ field: { onChange, value } }) => (
              <AppInput
                label="External Application URL (Optional)"
                placeholder="https://..."
                autoCapitalize="none"
                value={value}
                onChangeText={onChange}
                error={errors.external_apply_url?.message}
              />
            )}
          />

          {submitError ? (
            <Text style={[typography.bodySmall, { color: colors.error }]}>{submitError}</Text>
          ) : null}

          <AppButton
            title={initialJob ? 'Save Listing Changes' : 'Publish Job Listing'}
            onPress={handleSubmit(handleFormSubmit)}
            loading={isSaving}
            fullWidth
            size="lg"
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  scroll: { padding: 18, gap: 14, paddingBottom: 44 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
});
