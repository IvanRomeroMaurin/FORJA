import { beforeEach, describe, expect, it, vi } from 'vitest';

const imagePickerMocks = vi.hoisted(() => ({
  requestCameraPermissionsAsync: vi.fn(),
  requestMediaLibraryPermissionsAsync: vi.fn(),
  launchCameraAsync: vi.fn(),
  launchImageLibraryAsync: vi.fn(),
}));

const sharingMocks = vi.hoisted(() => ({
  isAvailableAsync: vi.fn(),
  shareAsync: vi.fn(),
}));

vi.mock('expo-image-picker', () => imagePickerMocks);
vi.mock('expo-sharing', () => sharingMocks);

import { pickSharePhoto, shareCapturedImage } from '@mobile/shared/lib/share-card';

describe('share-card helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns an error when camera permission is denied', async () => {
    imagePickerMocks.requestCameraPermissionsAsync.mockResolvedValue({ granted: false });
    const res = await pickSharePhoto('camera');
    expect(res.uri).toBeNull();
    expect(res.error).toContain('cámara');
    expect(imagePickerMocks.launchCameraAsync).not.toHaveBeenCalled();
  });

  it('returns the captured photo URI when camera succeeds', async () => {
    imagePickerMocks.requestCameraPermissionsAsync.mockResolvedValue({ granted: true });
    imagePickerMocks.launchCameraAsync.mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file:///tmp/photo.jpg' }],
    });

    const res = await pickSharePhoto('camera');
    expect(res).toEqual({ uri: 'file:///tmp/photo.jpg' });
  });

  it('returns null without error when library picker is canceled', async () => {
    imagePickerMocks.requestMediaLibraryPermissionsAsync.mockResolvedValue({ granted: true });
    imagePickerMocks.launchImageLibraryAsync.mockResolvedValue({ canceled: true, assets: null });

    const res = await pickSharePhoto('library');
    expect(res).toEqual({ uri: null });
  });

  it('shares the captured PNG when native sharing is available', async () => {
    sharingMocks.isAvailableAsync.mockResolvedValue(true);
    sharingMocks.shareAsync.mockResolvedValue(undefined);

    const err = await shareCapturedImage('file:///tmp/forja-resumen.png');
    expect(err).toBeNull();
    expect(sharingMocks.shareAsync).toHaveBeenCalledWith(
      'file:///tmp/forja-resumen.png',
      expect.objectContaining({ mimeType: 'image/png' }),
    );
  });

  it('returns an error message when native sharing is unavailable', async () => {
    sharingMocks.isAvailableAsync.mockResolvedValue(false);

    const err = await shareCapturedImage('file:///tmp/forja-resumen.png');
    expect(err).toContain('no está disponible');
    expect(sharingMocks.shareAsync).not.toHaveBeenCalled();
  });
});
