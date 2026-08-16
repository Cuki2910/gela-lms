export const MAX_ASSIGNMENT_MATERIAL_VIDEO_BYTES = 200 * 1024 * 1024;

const VIDEO_EXTENSIONS: Record<string, string> = {
  mp4: 'video/mp4',
  webm: 'video/webm',
};

export function getAssignmentMaterialVideoType(file: File) {
  const extension = file.name.split('.').pop()?.toLowerCase();
  if (!extension || VIDEO_EXTENSIONS[extension] !== file.type) return null;
  return file.type;
}

export function detectAssignmentMaterialVideo(bytes: Uint8Array) {
  const isMp4 = bytes.length >= 8
    && String.fromCharCode(...bytes.slice(4, 8)) === 'ftyp';
  const isWebm = bytes.length >= 4
    && bytes[0] === 0x1a
    && bytes[1] === 0x45
    && bytes[2] === 0xdf
    && bytes[3] === 0xa3;
  return isMp4 ? 'video/mp4' : isWebm ? 'video/webm' : null;
}

export function isDirectVideoUrl(url: string) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && /\.(mp4|webm)$/i.test(parsed.pathname);
  } catch {
    return false;
  }
}
