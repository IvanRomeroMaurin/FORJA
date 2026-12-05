import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';

export type SharePhotoSource = 'camera' | 'library';

export interface PickSharePhotoResult {
  uri: string | null;
  error?: string;
}

/** Abre la cámara o galería con permisos explícitos para elegir la foto de fondo de la tarjeta. */
export async function pickSharePhoto(source: SharePhotoSource): Promise<PickSharePhotoResult> {
  try {
    if (source === 'camera') {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        return {
          uri: null,
          error: 'Necesitamos permiso de cámara para sacar una foto.',
        };
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.92,
        allowsEditing: false,
      });
      return { uri: result.canceled ? null : (result.assets[0]?.uri ?? null) };
    }

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      return {
        uri: null,
        error: 'Necesitamos permiso de galería para elegir una foto.',
      };
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.92,
      allowsEditing: false,
    });
    return { uri: result.canceled ? null : (result.assets[0]?.uri ?? null) };
  } catch {
    return {
      uri: null,
      error: 'No pudimos abrir la cámara o galería en este dispositivo.',
    };
  }
}

/** Abre la hoja nativa para compartir la imagen PNG generada (Instagram, WhatsApp, etc.). */
export async function shareCapturedImage(uri: string): Promise<string | null> {
  try {
    const available = await Sharing.isAvailableAsync();
    if (!available) {
      return 'Compartir archivos no está disponible en este dispositivo.';
    }
    await Sharing.shareAsync(uri, {
      mimeType: 'image/png',
      dialogTitle: 'Compartir resumen de Forja',
      UTI: 'public.png',
    });
    return null;
  } catch {
    return 'No se pudo compartir la imagen. Probá de nuevo.';
  }
}
