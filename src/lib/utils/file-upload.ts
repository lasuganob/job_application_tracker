/** Returns the uploaded file for `name`, or null when nothing (or an empty file) was chosen. */
export function readUploadedFile(formData: FormData, name: string): File | null {
  const value = formData.get(name);
  return value instanceof File && value.size > 0 ? value : null;
}

export type FileKind = 'pdf' | 'zip' | 'png' | 'jpeg' | 'webp';

function startsWith(bytes: Uint8Array, signature: readonly number[], offset = 0): boolean {
  if (bytes.length < offset + signature.length) return false;
  return signature.every((byte, index) => bytes[offset + index] === byte);
}

const PDF = [0x25, 0x50, 0x44, 0x46, 0x2d]; // %PDF-
const ZIP = [0x50, 0x4b, 0x03, 0x04]; // PK\x03\x04 (DOCX files are ZIP archives)
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]; // \x89PNG\r\n\x1a\n
const JPEG = [0xff, 0xd8, 0xff];
const RIFF = [0x52, 0x49, 0x46, 0x46]; // RIFF
const WEBP = [0x57, 0x45, 0x42, 0x50]; // WEBP, at offset 8

/**
 * Identifies a file from its content, never from the browser-supplied type or the file name.
 * Returns null for anything that is not one of the supported kinds.
 */
export function detectFileKind(bytes: Uint8Array): FileKind | null {
  if (startsWith(bytes, PDF)) return 'pdf';
  if (startsWith(bytes, ZIP)) return 'zip';
  if (startsWith(bytes, PNG)) return 'png';
  if (startsWith(bytes, JPEG)) return 'jpeg';
  if (startsWith(bytes, RIFF) && startsWith(bytes, WEBP, 8)) return 'webp';
  return null;
}

/** The `accept` value for image inputs; the server still decides the type from the content. */
export const IMAGE_ACCEPT = 'image/png,image/jpeg,image/webp';

const imageTypes = {
  png: { contentType: 'image/png', extension: 'png' },
  jpeg: { contentType: 'image/jpeg', extension: 'jpg' },
  webp: { contentType: 'image/webp', extension: 'webp' },
} as const satisfies Partial<Record<FileKind, { contentType: string; extension: string }>>;

type ImageKind = keyof typeof imageTypes;
export type ValidImage = (typeof imageTypes)[ImageKind];

function isImageKind(kind: FileKind | null): kind is ImageKind {
  return kind === 'png' || kind === 'jpeg' || kind === 'webp';
}

/**
 * PNG, JPEG, or WebP up to `maxBytes`, decided by the file content. SVG and every other type is
 * rejected, whatever the file is called. The stored type and extension come from the content.
 */
export function validateImage(
  file: { size: number; bytes: Uint8Array } | null,
  maxBytes: number,
  sizeMessage: string,
): { ok: true; value: ValidImage } | { ok: false; error: string } {
  if (!file || file.size === 0) return { ok: false, error: 'Choose an image to upload.' };
  if (file.size > maxBytes) return { ok: false, error: sizeMessage };
  const kind = detectFileKind(file.bytes);
  if (!isImageKind(kind)) return { ok: false, error: 'Upload a PNG, JPEG, or WebP image.' };
  return { ok: true, value: imageTypes[kind] };
}

export const FILE_NAME_MAX = 255;

/** The lowercase extension without the dot, or '' when there is none. */
export function fileExtension(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot > 0 && dot < name.length - 1 ? name.slice(dot + 1).toLowerCase() : '';
}

/**
 * Makes an uploaded file name safe to store and show: drops any folder path, removes control
 * characters, trims, and shortens it to 255 characters while keeping the extension. Uses
 * `fallback` when nothing is left.
 */
export function sanitizeFileName(name: string, fallback: string): string {
  const base = name.split(/[\\/]/).pop() ?? '';
  const cleaned = base.replace(/[\u0000-\u001f\u007f-\u009f]/g, '').trim();
  if (!cleaned || cleaned === '.' || cleaned === '..') return fallback;
  if (cleaned.length <= FILE_NAME_MAX) return cleaned;

  const extension = fileExtension(cleaned);
  if (!extension || extension.length >= FILE_NAME_MAX - 1) return cleaned.slice(0, FILE_NAME_MAX).trimEnd();
  const stem = cleaned.slice(0, cleaned.length - extension.length - 1);
  return `${stem.slice(0, FILE_NAME_MAX - extension.length - 1).trimEnd()}.${extension}`;
}
