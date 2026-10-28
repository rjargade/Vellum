import { describe, it, expect } from "vitest";
import { encryptToken, decryptToken } from "@/lib/crypto";

describe("Token Encryption (AES-256-GCM)", () => {
  it("encrypts and decrypts a refresh token successfully", () => {
    const originalToken = "1//04sample_google_refresh_token_xyz_123456789";
    const encrypted = encryptToken(originalToken);

    expect(encrypted).not.toBe(originalToken);
    expect(encrypted.split(":")).toHaveLength(3);

    const decrypted = decryptToken(encrypted);
    expect(decrypted).toBe(originalToken);
  });

  it("produces distinct ciphertexts for identical inputs due to random IV", () => {
    const token = "my-secret-token";
    const enc1 = encryptToken(token);
    const enc2 = encryptToken(token);

    expect(enc1).not.toBe(enc2);
    expect(decryptToken(enc1)).toBe(token);
    expect(decryptToken(enc2)).toBe(token);
  });

  it("throws an error when ciphertext or auth tag is tampered with", () => {
    const token = "secret-token-to-tamper";
    const encrypted = encryptToken(token);
    const [iv, cipher, authTag] = encrypted.split(":");

    // Tamper with the ciphertext
    const tamperedCipher = Buffer.from(cipher, "base64");
    tamperedCipher[0] = tamperedCipher[0] ^ 0xff;
    const tamperedData = `${iv}:${tamperedCipher.toString("base64")}:${authTag}`;

    expect(() => decryptToken(tamperedData)).toThrow();
  });

  it("throws an error for malformed encrypted string", () => {
    expect(() => decryptToken("invalid:format")).toThrow();
    expect(() => decryptToken("invalidformat")).toThrow();
  });
});
