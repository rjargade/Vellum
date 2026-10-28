import { describe, it, expect } from "vitest";
import { verifyImageMagicBytes } from "@/lib/magic-bytes";

describe("Image Magic Bytes Verification", () => {
  it("recognizes valid JPEG header", () => {
    const jpegBuffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
    const res = verifyImageMagicBytes(jpegBuffer);
    expect(res.valid).toBe(true);
    expect(res.mimeType).toBe("image/jpeg");
  });

  it("recognizes valid PNG header", () => {
    const pngBuffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
    const res = verifyImageMagicBytes(pngBuffer);
    expect(res.valid).toBe(true);
    expect(res.mimeType).toBe("image/png");
  });

  it("recognizes valid WebP header", () => {
    const webpBuffer = Buffer.from([
      0x52, 0x49, 0x46, 0x46, // RIFF
      0x24, 0x00, 0x00, 0x00,
      0x57, 0x45, 0x42, 0x50, // WEBP
    ]);
    const res = verifyImageMagicBytes(webpBuffer);
    expect(res.valid).toBe(true);
    expect(res.mimeType).toBe("image/webp");
  });

  it("rejects non-image or corrupted files", () => {
    const pdfBuffer = Buffer.from("%PDF-1.4 sample file content");
    expect(verifyImageMagicBytes(pdfBuffer).valid).toBe(false);

    const exeBuffer = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]);
    expect(verifyImageMagicBytes(exeBuffer).valid).toBe(false);
  });
});
