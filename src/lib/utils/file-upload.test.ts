import { describe, expect, it } from 'vitest';
import { detectFileKind, fileExtension, readUploadedFile, sanitizeFileName, validateImage } from './file-upload';

const bytes = (...values: number[]) => new Uint8Array(values);
const ascii = (text: string) => new TextEncoder().encode(text);

describe('detectFileKind', () => {
  it.each([
    ['pdf', ascii('%PDF-1.7\n')],
    ['zip', bytes(0x50, 0x4b, 0x03, 0x04, 0x14, 0x00)],
    ['png', bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00)],
    ['jpeg', bytes(0xff, 0xd8, 0xff, 0xe0, 0x00)],
    ['webp', ascii('RIFF\u0000\u0000\u0000\u0000WEBPVP8 ')],
  ] as const)('detects %s', (kind, content) => {
    expect(detectFileKind(content)).toBe(kind);
  });

  it.each([
    ['empty', bytes()],
    ['truncated PDF', ascii('%PDF')],
    ['truncated PNG', bytes(0x89, 0x50, 0x4e, 0x47)],
    ['truncated WebP', ascii('RIFF\u0000\u0000\u0000\u0000WEB')],
    ['RIFF that is not WebP', ascii('RIFF\u0000\u0000\u0000\u0000WAVEfmt ')],
    ['GIF', ascii('GIF89a')],
    ['SVG', ascii('<svg xmlns="http://www.w3.org/2000/svg"></svg>')],
    ['plain text', ascii('hello world')],
  ])('rejects %s', (_label, content) => {
    expect(detectFileKind(content)).toBeNull();
  });
});

describe('fileExtension', () => {
  it.each([
    ['resume.PDF', 'pdf'],
    ['my.resume.docx', 'docx'],
    ['noextension', ''],
    ['.hidden', ''],
    ['trailingdot.', ''],
  ])('%s → %j', (name, extension) => {
    expect(fileExtension(name)).toBe(extension);
  });
});

describe('sanitizeFileName', () => {
  it('keeps a normal name', () => {
    expect(sanitizeFileName('Jane Doe Resume.pdf', 'resume.pdf')).toBe('Jane Doe Resume.pdf');
  });

  it.each([
    ['C:\\Users\\jane\\cv.pdf', 'cv.pdf'],
    ['../../etc/cv.docx', 'cv.docx'],
    ['folder/sub/cv.pdf', 'cv.pdf'],
  ])('removes the path from %s', (name, expected) => {
    expect(sanitizeFileName(name, 'resume.pdf')).toBe(expected);
  });

  it('removes control characters and trims', () => {
    expect(sanitizeFileName('  cv\u0000\n\u001f.pdf\u007f ', 'resume.pdf')).toBe('cv.pdf');
  });

  it.each(['', '   ', '\u0000\u0001', 'folder/', '..'])('uses the fallback for %j', (name) => {
    expect(sanitizeFileName(name, 'resume.pdf')).toBe('resume.pdf');
  });

  it('caps the length at 255 and keeps the extension', () => {
    const result = sanitizeFileName(`${'a'.repeat(300)}.docx`, 'resume.docx');
    expect(result).toHaveLength(255);
    expect(result.endsWith('.docx')).toBe(true);
  });

  it('keeps a 255-character name unchanged', () => {
    const name = `${'a'.repeat(251)}.pdf`;
    expect(sanitizeFileName(name, 'resume.pdf')).toBe(name);
  });
});

describe('readUploadedFile', () => {
  it('returns a chosen file', () => {
    const data = new FormData();
    data.set('file', new File(['%PDF-'], 'cv.pdf'));
    expect(readUploadedFile(data, 'file')?.name).toBe('cv.pdf');
  });

  it('returns null for an empty file, text, or nothing', () => {
    const data = new FormData();
    data.set('empty', new File([], 'cv.pdf'));
    data.set('text', 'cv.pdf');
    expect(readUploadedFile(data, 'empty')).toBeNull();
    expect(readUploadedFile(data, 'text')).toBeNull();
    expect(readUploadedFile(data, 'missing')).toBeNull();
  });
});

describe('validateImage', () => {
  const png = bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00);
  const image = (content: Uint8Array, size = content.length) => ({ bytes: content, size });
  const check = (file: { bytes: Uint8Array; size: number } | null, max = 100) => validateImage(file, max, 'Too big.');

  it.each([
    ['PNG', png, 'image/png', 'png'],
    ['JPEG', bytes(0xff, 0xd8, 0xff, 0xe0), 'image/jpeg', 'jpg'],
    ['WebP', ascii('RIFF\u0000\u0000\u0000\u0000WEBPVP8 '), 'image/webp', 'webp'],
  ] as const)('accepts %s and takes the type from the content', (_label, content, contentType, extension) => {
    expect(check(image(content))).toEqual({ ok: true, value: { contentType, extension } });
  });

  it.each([
    ['SVG', ascii('<svg xmlns="http://www.w3.org/2000/svg"/>')],
    ['PDF', ascii('%PDF-1.7')],
    ['ZIP', bytes(0x50, 0x4b, 0x03, 0x04)],
    ['text named like an image', ascii('not an image')],
  ])('rejects %s', (_label, content) => {
    expect(check(image(content))).toEqual({ ok: false, error: 'Upload a PNG, JPEG, or WebP image.' });
  });

  it('accepts exactly the limit and rejects one byte more with the given message', () => {
    expect(check(image(png, 100)).ok).toBe(true);
    expect(check(image(png, 101))).toEqual({ ok: false, error: 'Too big.' });
  });

  it('rejects a missing or empty file', () => {
    expect(check(null)).toEqual({ ok: false, error: 'Choose an image to upload.' });
    expect(check(image(bytes(), 0))).toEqual({ ok: false, error: 'Choose an image to upload.' });
  });
});
