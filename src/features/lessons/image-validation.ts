export const MAX_FLASHCARD_IMAGE_BYTES = 5 * 1024 * 1024;

const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];

export function detectFlashcardImage(bytes: Uint8Array) {
  if (
    bytes.length >= 3
    && bytes[0] === 0xff
    && bytes[1] === 0xd8
    && bytes[2] === 0xff
  ) {
    return 'image/jpeg';
  }

  if (
    bytes.length >= PNG_SIGNATURE.length
    && PNG_SIGNATURE.every((value, index) => bytes[index] === value)
  ) {
    return 'image/png';
  }

  const riff = String.fromCharCode(...bytes.slice(0, 4));
  const webp = String.fromCharCode(...bytes.slice(8, 12));
  if (bytes.length >= 12 && riff === 'RIFF' && webp === 'WEBP') {
    return 'image/webp';
  }

  return null;
}
