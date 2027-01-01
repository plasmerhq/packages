import { describe, expect, it } from "vitest";
import {
  authSignupSchema,
  botProtectionModeSchema,
  preferencesPatchSchema,
  syncPushRequestSchema,
  userKeyPutSchema,
} from "../src/index.js";

describe("@plasmerhq/contracts", () => {
  it("accepts valid signup", () => {
    const parsed = authSignupSchema.parse({
      email: "person@example.com",
      password: "long-enough-password",
      botProtectionMode: "strict",
    });
    expect(parsed.botProtectionMode).toBe("strict");
  });

  it("rejects invalid plan/bot mode values via schema", () => {
    expect(() => botProtectionModeSchema.parse("extreme")).toThrow();
  });

  it("accepts preferences patch", () => {
    const parsed = preferencesPatchSchema.parse({ botProtectionMode: "off", offlineSearch: false });
    expect(parsed.botProtectionMode).toBe("off");
  });

  it("validates sync push payload", () => {
    const parsed = syncPushRequestSchema.parse({
      updates: [
        {
          docId: "doc-1",
          isSnapshot: false,
          cryptoVersion: 1,
          wrappedDek: { cryptoVersion: 1, alg: "xchacha20poly1305", nonce: "bm9uY2U=", ciphertext: "Y2lwaGVy" },
          nonce: "bm9uY2U=",
          ciphertext: "Y2lwaGVy",
        },
      ],
    });
    expect(parsed.updates).toHaveLength(1);
  });

  it("validates key put payload", () => {
    const parsed = userKeyPutSchema.parse({
      cryptoVersion: 1,
      kdfSalt: "c2FsdA==",
      wrappedVaultKey: { cryptoVersion: 1, alg: "xchacha20poly1305", nonce: "bg==", ciphertext: "Yw==" },
      publicX25519: "cHVi",
      publicEd25519: "cHViMg==",
    });
    expect(parsed.cryptoVersion).toBe(1);
  });
});
