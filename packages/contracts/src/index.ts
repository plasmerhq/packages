import { z } from "zod";

export const planSchema = z.enum(["free", "personal", "household", "teams"]);
export type Plan = z.infer<typeof planSchema>;

export const botProtectionModeSchema = z.enum(["standard", "strict", "off"]);
export type BotProtectionMode = z.infer<typeof botProtectionModeSchema>;

export const themeModeSchema = z.enum(["light", "dark", "system", "high-contrast"]);
export type ThemeMode = z.infer<typeof themeModeSchema>;

export const cryptoVersionSchema = z.literal(1);
export type CryptoVersion = z.infer<typeof cryptoVersionSchema>;

export const uuidSchema = z.string().uuid();
export const emailSchema = z.string().email().max(320);
export const isoDateSchema = z.string().datetime({ offset: true });

export const errorResponseSchema = z.object({
  error: z.object({
    code: z.string().min(1),
    message: z.string().min(1),
    requestId: z.string().min(1).optional(),
  }),
});
export type ErrorResponse = z.infer<typeof errorResponseSchema>;

export const userSchema = z.object({
  id: uuidSchema,
  email: emailSchema,
  plan: planSchema,
  householdId: uuidSchema.nullable(),
  botProtectionMode: botProtectionModeSchema,
  guardStrictFido2: z.boolean(),
  isFrozen: z.boolean(),
  frozenAt: isoDateSchema.nullable(),
  createdAt: isoDateSchema,
});
export type User = z.infer<typeof userSchema>;

export const authSignupSchema = z.object({
  email: emailSchema,
  password: z.string().min(12).max(1024),
  botProtectionMode: botProtectionModeSchema.optional(),
});
export type AuthSignupInput = z.infer<typeof authSignupSchema>;

export const authLoginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(1024),
});
export type AuthLoginInput = z.infer<typeof authLoginSchema>;

export const authSessionSchema = z.object({
  user: userSchema,
  sessionId: z.string().min(1),
});
export type AuthSession = z.infer<typeof authSessionSchema>;

export const preferencesSchema = z.object({
  botProtectionMode: botProtectionModeSchema,
  guardStrictFido2: z.boolean(),
  blockEmailTrackers: z.boolean().default(true),
  fileVersionRetention: z.enum(["10y", "1y", "90d"]).default("10y"),
  offlineSearch: z.boolean().default(true),
  alwaysPrintOnWhitePaper: z.boolean().default(true),
  themeMode: themeModeSchema.default("light"),
});
export type Preferences = z.infer<typeof preferencesSchema>;

export const preferencesPatchSchema = preferencesSchema.partial();
export type PreferencesPatch = z.infer<typeof preferencesPatchSchema>;

export const encryptedEnvelopeSchema = z.object({
  cryptoVersion: cryptoVersionSchema,
  alg: z.literal("xchacha20poly1305"),
  nonce: z.string().min(1), // base64
  ciphertext: z.string().min(1), // base64
  aad: z.string().optional(), // base64
});
export type EncryptedEnvelope = z.infer<typeof encryptedEnvelopeSchema>;

export const userKeyRecordSchema = z.object({
  userId: uuidSchema,
  cryptoVersion: cryptoVersionSchema,
  kdfSalt: z.string().min(1), // base64
  wrappedVaultKey: encryptedEnvelopeSchema,
  publicX25519: z.string().min(1), // base64
  publicEd25519: z.string().min(1), // base64
  updatedAt: isoDateSchema,
});
export type UserKeyRecord = z.infer<typeof userKeyRecordSchema>;

export const userKeyPutSchema = z.object({
  cryptoVersion: cryptoVersionSchema,
  kdfSalt: z.string().min(1),
  wrappedVaultKey: encryptedEnvelopeSchema,
  publicX25519: z.string().min(1),
  publicEd25519: z.string().min(1),
});
export type UserKeyPutInput = z.infer<typeof userKeyPutSchema>;

export const yjsUpdatePushSchema = z.object({
  docId: z.string().min(1).max(256),
  isSnapshot: z.boolean().default(false),
  cryptoVersion: cryptoVersionSchema,
  wrappedDek: encryptedEnvelopeSchema,
  nonce: z.string().min(1), // base64 (payload nonce; may mirror envelope)
  ciphertext: z.string().min(1), // base64
});
export type YjsUpdatePush = z.infer<typeof yjsUpdatePushSchema>;

export const yjsUpdateRecordSchema = yjsUpdatePushSchema.extend({
  seq: z.number().int().positive(),
  userId: uuidSchema,
  createdAt: isoDateSchema,
});
export type YjsUpdateRecord = z.infer<typeof yjsUpdateRecordSchema>;

export const syncPullQuerySchema = z.object({
  docId: z.string().min(1).max(256),
  sinceSeq: z.coerce.number().int().min(0).default(0),
  limit: z.coerce.number().int().min(1).max(500).default(200),
});
export type SyncPullQuery = z.infer<typeof syncPullQuerySchema>;

export const syncPullResponseSchema = z.object({
  updates: z.array(yjsUpdateRecordSchema),
  nextSeq: z.number().int().min(0),
});
export type SyncPullResponse = z.infer<typeof syncPullResponseSchema>;

export const syncPushRequestSchema = z.object({
  updates: z.array(yjsUpdatePushSchema).min(1).max(100),
});
export type SyncPushRequest = z.infer<typeof syncPushRequestSchema>;

export const syncPushAckSchema = z.object({
  ok: z.literal(true),
  accepted: z.number().int().min(0),
  updates: z.array(z.object({
    seq: z.number().int().positive(),
    createdAt: isoDateSchema,
    docId: z.string().min(1),
  })),
});
export type SyncPushAck = z.infer<typeof syncPushAckSchema>;

export const billingWebhookAckSchema = z.object({
  received: z.literal(true),
});
export type BillingWebhookAck = z.infer<typeof billingWebhookAckSchema>;

export const healthSchema = z.object({
  ok: z.literal(true),
  service: z.string(),
  time: isoDateSchema,
});
export type Health = z.infer<typeof healthSchema>;

export const readySchema = z.object({
  ok: z.boolean(),
  checks: z.record(z.object({ ok: z.boolean(), latencyMs: z.number().optional(), error: z.string().optional() })),
  time: isoDateSchema,
});
export type Ready = z.infer<typeof readySchema>;

export const PLAN_LIMITS: Record<Plan, { maxMaskedAddresses: number; fileVersions: "10y" | "1y" | "90d" | "30d" }> = {
  free: { maxMaskedAddresses: 10, fileVersions: "90d" },
  personal: { maxMaskedAddresses: 100, fileVersions: "10y" },
  household: { maxMaskedAddresses: 500, fileVersions: "10y" },
  teams: { maxMaskedAddresses: 2000, fileVersions: "10y" },
};
