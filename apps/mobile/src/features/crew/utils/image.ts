import type { UploadFile } from '@redirect/shared';
import * as ImagePicker from 'expo-image-picker';

export type PickedPhoto = UploadFile & { uri: string };
export type PickResult = { photo: PickedPhoto | null; error: string | null };

const OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.6 };

/** Camera or gallery, with the permission prompt. photo is null when cancelled. */
export async function pickPhoto(source: 'camera' | 'library'): Promise<PickResult> {
  const permission =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    return { photo: null, error: `Allow ${source === 'camera' ? 'camera' : 'photo'} access in Settings to add a photo.` };
  }
  const result =
    source === 'camera' ? await ImagePicker.launchCameraAsync(OPTIONS) : await ImagePicker.launchImageLibraryAsync(OPTIONS);
  const asset = result.canceled ? null : result.assets[0];
  return { photo: asset ? { uri: asset.uri, mimeType: asset.mimeType ?? 'image/jpeg' } : null, error: null };
}
