import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { AppButton } from './AppButton';

/**
 * Centered modal dialog for confirmations, consent prompts, and alerts.
 */
export function CustomModal({
  visible,
  title,
  description,
  icon = 'information-circle-outline',
  tone = 'primary',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onClose,
  children,
}) {
  const { colors, typography, radii, shadows } = useTheme();
  const toneColor = colors[tone] || colors.primary;
  const toneSoft = colors[`${tone}Soft`] || colors.primarySoft;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.dialog,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radii.xl,
            },
            shadows.lg,
          ]}
        >
          <View
            style={[styles.iconCircle, { backgroundColor: toneSoft, borderRadius: radii.pill }]}
          >
            <Ionicons name={icon} size={26} color={toneColor} />
          </View>
          {title ? (
            <Text style={[typography.h3, styles.title, { color: colors.textPrimary }]}>
              {title}
            </Text>
          ) : null}
          {description ? (
            <Text style={[typography.bodySmall, styles.desc, { color: colors.textSecondary }]}>
              {description}
            </Text>
          ) : null}
          {children}

          <View style={styles.actions}>
            {onClose && cancelLabel ? (
              <AppButton
                title={cancelLabel}
                variant="outline"
                onPress={onClose}
                style={styles.actionBtn}
              />
            ) : null}
            {onConfirm ? (
              <AppButton
                title={confirmLabel}
                variant={tone === 'error' ? 'danger' : 'primary'}
                onPress={onConfirm}
                style={styles.actionBtn}
              />
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  dialog: {
    width: '100%',
    maxWidth: 380,
    padding: 22,
    borderWidth: 1,
    alignItems: 'center',
  },
  iconCircle: {
    width: 54,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: {
    textAlign: 'center',
    marginBottom: 6,
  },
  desc: {
    textAlign: 'center',
    marginBottom: 16,
  },
  actions: {
    flexDirection: 'row',
    width: '100%',
    gap: 10,
    marginTop: 8,
  },
  actionBtn: {
    flex: 1,
  },
});
