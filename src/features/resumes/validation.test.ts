import { describe, expect, it } from 'vitest';
import { RESUME_MAX_BYTES, resumeContentTypes, validateResumeFile } from './validation';

const pdfBytes = new TextEncoder().encode('%PDF-1.7\n');
const zipBytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]);

function file(name: string, bytes: Uint8Array, size = bytes.length) {
  return { name, bytes, size };
}

describe('validateResumeFile', () => {
  it('accepts a PDF', () => {
    expect(validateResumeFile(file('Jane CV.pdf', pdfBytes))).toEqual({
      ok: true,
      value: { fileName: 'Jane CV.pdf', extension: 'pdf', contentType: resumeContentTypes.pdf, sizeBytes: pdfBytes.length },
    });
  });

  it('accepts a DOCX (a ZIP with a .docx extension), whatever the extension case', () => {
    const result = validateResumeFile(file('Jane CV.DOCX', zipBytes));
    expect(result.ok && result.value.contentType).toBe(resumeContentTypes.docx);
    expect(result.ok && result.value.extension).toBe('docx');
  });

  it.each([
    ['.pdf with ZIP content', file('cv.pdf', zipBytes)],
    ['.docx with PDF content', file('cv.docx', pdfBytes)],
    ['.zip archive', file('cv.zip', zipBytes)],
    ['PDF without an extension', file('cv', pdfBytes)],
    ['text renamed to .pdf', file('cv.pdf', new TextEncoder().encode('hello'))],
    ['PNG renamed to .pdf', file('cv.pdf', new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))],
  ])('rejects %s', (_label, input) => {
    const result = validateResumeFile(input);
    expect(result.ok).toBe(false);
  });

  it('rejects a missing or empty file', () => {
    expect(validateResumeFile(null)).toEqual({ ok: false, error: 'Choose a file to upload.' });
    expect(validateResumeFile(file('cv.pdf', new Uint8Array(), 0))).toEqual({ ok: false, error: 'Choose a file to upload.' });
  });

  it('accepts exactly 5 MB and rejects one byte more', () => {
    expect(validateResumeFile(file('cv.pdf', pdfBytes, RESUME_MAX_BYTES)).ok).toBe(true);
    expect(validateResumeFile(file('cv.pdf', pdfBytes, RESUME_MAX_BYTES + 1))).toEqual({ ok: false, error: 'Choose a file that is 5 MB or smaller.' });
  });

  it('sanitizes the stored file name', () => {
    const result = validateResumeFile(file('C:\\fakepath\\my\u0000cv.pdf', pdfBytes));
    expect(result.ok && result.value.fileName).toBe('mycv.pdf');
  });

  it('shortens long names and keeps the extension', () => {
    const result = validateResumeFile(file(`${'x'.repeat(400)}.docx`, zipBytes));
    expect(result.ok && result.value.fileName).toHaveLength(255);
    expect(result.ok && result.value.fileName.endsWith('.docx')).toBe(true);
  });
});
