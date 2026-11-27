import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

export async function triggerLightHaptic() {
  if (Platform.OS === 'web') return;
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {
    // Ignore haptic errors on unsupported devices or simulators
  }
}

export async function triggerSelectionHaptic() {
  if (Platform.OS === 'web') return;
  try {
    await Haptics.selectionAsync();
  } catch {
    // Ignore haptic errors on unsupported devices
  }
}

export async function triggerSuccessHaptic() {
  if (Platform.OS === 'web') return;
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    // Ignore haptic errors on unsupported devices
  }
}
