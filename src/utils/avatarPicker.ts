import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

export interface PickedAvatarResult {
  ok: boolean;
  dataUri?: string;
  cancelled?: boolean;
  error?: string;
}

const MAX_CLOUD_DATA_URI_LEN = 46_000;

async function compressWebImageToDataUri(sourceUri: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const size = 180;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas unavailable'));
        return;
      }
      const minSide = Math.min(img.width, img.height);
      const sx = Math.max(0, (img.width - minSide) / 2);
      const sy = Math.max(0, (img.height - minSide) / 2);
      ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
      let out = canvas.toDataURL('image/jpeg', 0.78);
      if (out.length > MAX_CLOUD_DATA_URI_LEN) {
        out = canvas.toDataURL('image/jpeg', 0.55);
      }
      resolve(out);
    };
    img.onerror = () => reject(new Error('Failed to decode selected image'));
    img.src = sourceUri;
  });
}

/**
 * Picks a square profile photo from gallery/device and returns a compact image data URI
 * (or local URI fallback on native if larger than cloud sync budget).
 */
export async function pickCustomProfilePhoto(): Promise<PickedAvatarResult> {
  try {
    if (Platform.OS !== 'web') {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        return { ok: false, error: 'permission_denied' };
      }
    }

    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.25,
      base64: true,
    });

    if (res.canceled || !res.assets || res.assets.length === 0) {
      return { ok: false, cancelled: true };
    }

    const asset = res.assets[0];

    if (Platform.OS === 'web' && asset.uri && typeof document !== 'undefined') {
      const compressed = await compressWebImageToDataUri(asset.uri);
      return { ok: true, dataUri: compressed };
    }

    if (asset.base64) {
      const mime = asset.mimeType && asset.mimeType.startsWith('image/')
        ? asset.mimeType
        : 'image/jpeg';
      const dataUri = `data:${mime};base64,${asset.base64}`;
      return { ok: true, dataUri };
    }

    if (asset.uri) {
      return { ok: true, dataUri: asset.uri };
    }

    return { ok: false, error: 'no_image' };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'picker_failed',
    };
  }
}

export function isCloudSyncableAvatarDataUri(uri?: string): boolean {
  if (!uri) return false;
  return (
    uri.length <= MAX_CLOUD_DATA_URI_LEN &&
    /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(uri)
  );
}
