import * as ImagePicker from 'expo-image-picker';

/**
 * Shared media picker helper for profile photos & organization logos.
 * Handles permission requests, granted/denied/revoked outcomes, and camera/gallery selection.
 */
export async function pickProfileImage(source = 'library') {
  const permission =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

  if (!permission.granted) {
    return {
      uri: null,
      error:
        source === 'camera'
          ? 'Camera permission was denied or revoked. Open device settings to allow access.'
          : 'Photo library permission was denied or revoked. Open device settings to allow access.',
      canOpenSettings: permission.canAskAgain === false,
    };
  }

  const pickerOptions = {
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.7,
  };

  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(pickerOptions)
      : await ImagePicker.launchImageLibraryAsync(pickerOptions);

  if (result.canceled || !result.assets?.[0]?.uri) {
    return { uri: null, error: null, canOpenSettings: false };
  }

  return { uri: result.assets[0].uri, error: null, canOpenSettings: false };
}
