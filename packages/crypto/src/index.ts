import sodium from "libsodium-wrappers-sumo";

export const CRYPTO_VERSION = 1 as const;
export type CryptoVersion = typeof CRYPTO_VERSION;

export interface EncryptedPayload {
  cryptoVersion: CryptoVersion;
  alg: "xchacha20poly1305";
  nonce: string; // base64
  ciphertext: string; // base64
  aad?: string; // base64
}

export interface MasterKeys {
  authVerifier: Uint8Array;
  masterKek: Uint8Array;
}

export interface AccountKeyring {
  cryptoVersion: CryptoVersion;
  kdfSalt: Uint8Array;
  rvk: Uint8Array; // 256-bit recovery vault key
  wrappedVaultKey: EncryptedPayload;
  publicX25519: Uint8Array;
  privateX25519: Uint8Array;
  publicEd25519: Uint8Array;
  privateEd25519: Uint8Array;
}

export interface PublicAccountKeyring {
  cryptoVersion: CryptoVersion;
  kdfSalt: string; // base64
  wrappedVaultKey: EncryptedPayload;
  publicX25519: string; // base64
  publicEd25519: string; // base64
}

let ready: Promise<void> | null = null;
export async function initCrypto(): Promise<void> {
  if (!ready) ready = sodium.ready;
  await ready;
}

function ensureReady() {
  // sodium.ready must have been awaited via initCrypto()
  if (!sodium) throw new Error("libsodium not initialized");
}

export function toBase64(bytes: Uint8Array): string {
  ensureReady();
  return sodium.to_base64(bytes, sodium.base64_variants.ORIGINAL);
}

export function fromBase64(value: string): Uint8Array {
  ensureReady();
  return sodium.from_base64(value, sodium.base64_variants.ORIGINAL);
}

export function utf8(value: string): Uint8Array {
  return sodium.from_string(value);
}

export function fromUtf8(bytes: Uint8Array): string {
  return sodium.to_string(bytes);
}

function randomBytes(length: number): Uint8Array {
  return sodium.randombytes_buf(length);
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

async function hkdfSha256(ikm: Uint8Array, info: string, length: number): Promise<Uint8Array> {
  const salt = new Uint8Array(32); // deterministic zero salt; separation comes from info
  const key = await crypto.subtle.importKey("raw", toArrayBuffer(ikm), "HKDF", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: toArrayBuffer(salt),
      info: toArrayBuffer(utf8(info)),
    },
    key,
    length * 8,
  );
  return new Uint8Array(bits);
}

export interface DeriveMasterKeysParams {
  password: string;
  kdfSalt: Uint8Array;
  opsLimit?: number;
  memLimit?: number;
}

/**
 * DeriveMasterKeys: Argon2id(password, kdfSalt) -> seed, then HKDF-SHA256
 * to split into independent authVerifier and masterKek.
 */
export async function deriveMasterKeys(params: DeriveMasterKeysParams): Promise<MasterKeys> {
  await initCrypto();
  const { password, kdfSalt } = params;
  const opsLimit = params.opsLimit ?? sodium.crypto_pwhash_OPSLIMIT_MODERATE;
  const memLimit = params.memLimit ?? sodium.crypto_pwhash_MEMLIMIT_MODERATE;

  const seed = sodium.crypto_pwhash(
    32,
    password,
    kdfSalt,
    opsLimit,
    memLimit,
    sodium.crypto_pwhash_ALG_ARGON2ID13,
  );

  const authVerifier = await hkdfSha256(seed, "plasmer/auth-verifier/v1", 32);
  const masterKek = await hkdfSha256(seed, "plasmer/master-kek/v1", 32);

  sodium.memzero(seed);
  return { authVerifier, masterKek };
}

export async function createAccountKeyring(password: string): Promise<AccountKeyring> {
  await initCrypto();
  const kdfSalt = randomBytes(sodium.crypto_pwhash_SALTBYTES); // 16
  const { masterKek } = await deriveMasterKeys({ password, kdfSalt });

  const rvk = randomBytes(32);
  const x25519 = sodium.crypto_box_keypair();
  const ed25519 = sodium.crypto_sign_keypair();

  const vaultPayload = JSON.stringify({
    rvk: toBase64(rvk),
    privateX25519: toBase64(x25519.privateKey),
    publicX25519: toBase64(x25519.publicKey),
    privateEd25519: toBase64(ed25519.privateKey),
    publicEd25519: toBase64(ed25519.publicKey),
  });

  const wrappedVaultKey = await encryptPayload({
    plaintext: utf8(vaultPayload),
    key: masterKek,
    aad: utf8("plasmer/vault-key/v1"),
  });

  sodium.memzero(masterKek);

  return {
    cryptoVersion: CRYPTO_VERSION,
    kdfSalt,
    rvk,
    wrappedVaultKey,
    publicX25519: x25519.publicKey,
    privateX25519: x25519.privateKey,
    publicEd25519: ed25519.publicKey,
    privateEd25519: ed25519.privateKey,
  };
}

export function serializePublicKeyring(keyring: AccountKeyring): PublicAccountKeyring {
  return {
    cryptoVersion: keyring.cryptoVersion,
    kdfSalt: toBase64(keyring.kdfSalt),
    wrappedVaultKey: keyring.wrappedVaultKey,
    publicX25519: toBase64(keyring.publicX25519),
    publicEd25519: toBase64(keyring.publicEd25519),
  };
}

export interface EncryptPayloadParams {
  plaintext: Uint8Array;
  key: Uint8Array; // 32 bytes
  aad?: Uint8Array;
}

/**
 * Encrypt a payload with a random 256-bit DEK? No: this encrypts directly with the provided key.
 * For per-item envelopes, callers generate a DEK and call encryptPayload with it,
 * then wrap the DEK separately.
 */
export async function encryptPayload(params: EncryptPayloadParams): Promise<EncryptedPayload> {
  await initCrypto();
  if (params.key.length !== 32) throw new Error("encryptPayload requires a 32-byte key");
  const nonce = randomBytes(sodium.crypto_aead_xchacha20poly1305_ietf_NPUBBYTES); // 24
  const ciphertext = sodium.crypto_aead_xchacha20poly1305_ietf_encrypt(
    params.plaintext,
    params.aad ?? null,
    null,
    nonce,
    params.key,
  );
  return {
    cryptoVersion: CRYPTO_VERSION,
    alg: "xchacha20poly1305",
    nonce: toBase64(nonce),
    ciphertext: toBase64(ciphertext),
    ...(params.aad ? { aad: toBase64(params.aad) } : {}),
  };
}

export interface DecryptPayloadParams {
  payload: EncryptedPayload;
  key: Uint8Array;
  aad?: Uint8Array; // if provided, overrides payload.aad for verification
}

export async function decryptPayload(params: DecryptPayloadParams): Promise<Uint8Array> {
  await initCrypto();
  const { payload, key } = params;
  if (payload.cryptoVersion !== CRYPTO_VERSION) {
    throw new Error(`Unsupported crypto_version: ${String(payload.cryptoVersion)}`);
  }
  if (payload.alg !== "xchacha20poly1305") {
    throw new Error(`Unsupported alg: ${String(payload.alg)}`);
  }
  if (key.length !== 32) throw new Error("decryptPayload requires a 32-byte key");
  const nonce = fromBase64(payload.nonce);
  const ciphertext = fromBase64(payload.ciphertext);
  const aad = params.aad ?? (payload.aad ? fromBase64(payload.aad) : null);
  // Will throw if AAD/tag mismatch
  return sodium.crypto_aead_xchacha20poly1305_ietf_decrypt(null, ciphertext, aad, nonce, key);
}

/** Generate a random 256-bit DEK for per-item encryption. */
export async function generateDek(): Promise<Uint8Array> {
  await initCrypto();
  return randomBytes(32);
}

export async function generateKdfSalt(): Promise<Uint8Array> {
  await initCrypto();
  return randomBytes(sodium.crypto_pwhash_SALTBYTES);
}

export function wipe(bytes: Uint8Array): void {
  sodium.memzero(bytes);
}
