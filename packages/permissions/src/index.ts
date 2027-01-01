import { decryptPayload, encryptPayload, fromBase64, fromUtf8, initCrypto, toBase64, utf8, type EncryptedPayload } from "@plasmerhq/crypto";
import type { SqliteDriver } from "@plasmerhq/storage";

export type PermissionAction =
  | "contacts.read"
  | "calendar.read"
  | "calendar.write"
  | "files.read"
  | "files.write"
  | "mail.read"
  | "mail.draft"
  | "microphone"
  | "camera"
  | "notifications";

export type PermissionDecision = "allow_once" | "always_allow" | "deny";

export interface PermissionRequest {
  action: PermissionAction;
  reason: string;
  actor?: string; // e.g. "Plaza Draft", "Local Mail Connector"
}

export interface PermissionGrant {
  action: PermissionAction;
  decision: PermissionDecision;
  actor?: string;
  reason: string;
  createdAt: string;
}

export interface PermissionPrompt {
  (request: PermissionRequest): Promise<PermissionDecision>;
}

export interface PermissionStoreOptions {
  driver: SqliteDriver;
  /** 32-byte key used to encrypt grants at rest in local SQLite. */
  encryptionKey: Uint8Array;
  prompt: PermissionPrompt;
}

const TABLE_SQL = `
CREATE TABLE IF NOT EXISTS permission_grants (
  action TEXT PRIMARY KEY,
  payload_nonce TEXT NOT NULL,
  payload_ciphertext TEXT NOT NULL,
  payload_alg TEXT NOT NULL,
  crypto_version INTEGER NOT NULL,
  updated_at TEXT NOT NULL
);`;

export class PermissionManager {
  private driver: SqliteDriver;
  private encryptionKey: Uint8Array;
  private prompt: PermissionPrompt;
  private ready = false;

  constructor(options: PermissionStoreOptions) {
    this.driver = options.driver;
    this.encryptionKey = options.encryptionKey;
    this.prompt = options.prompt;
  }

  async init(): Promise<void> {
    if (this.ready) return;
    await initCrypto();
    await this.driver.exec(TABLE_SQL);
    this.ready = true;
  }

  async requestPermission(request: PermissionRequest): Promise<PermissionDecision> {
    await this.init();
    const existing = await this.getGrant(request.action);
    if (existing) {
      if (existing.decision === "always_allow") return "always_allow";
      if (existing.decision === "deny") return "deny";
      // allow_once is not persisted as reusable grant; fall through to prompt
    }

    const decision = await this.prompt(request);
    const grant: PermissionGrant = {
      action: request.action,
      decision,
      actor: request.actor,
      reason: request.reason,
      createdAt: new Date().toISOString(),
    };

    if (decision === "always_allow" || decision === "deny") {
      await this.saveGrant(grant);
    }
    // allow_once: intentionally not stored
    return decision;
  }

  async getGrant(action: PermissionAction): Promise<PermissionGrant | null> {
    await this.init();
    const rows = await this.driver.all<{
      payload_nonce: string;
      payload_ciphertext: string;
      payload_alg: string;
      crypto_version: number;
    }>(
      "SELECT payload_nonce, payload_ciphertext, payload_alg, crypto_version FROM permission_grants WHERE action = ? LIMIT 1",
      [action],
    );
    const row = rows[0];
    if (!row) return null;
    const payload: EncryptedPayload = {
      cryptoVersion: 1,
      alg: "xchacha20poly1305",
      nonce: row.payload_nonce,
      ciphertext: row.payload_ciphertext,
    };
    const aad = utf8(`permission:${action}`);
    const plain = await decryptPayload({ payload, key: this.encryptionKey, aad });
    return JSON.parse(fromUtf8(plain)) as PermissionGrant;
  }

  async listGrants(): Promise<PermissionGrant[]> {
    await this.init();
    const rows = await this.driver.all<{ action: string; payload_nonce: string; payload_ciphertext: string }>(
      "SELECT action, payload_nonce, payload_ciphertext FROM permission_grants ORDER BY updated_at DESC",
    );
    const out: PermissionGrant[] = [];
    for (const row of rows) {
      const payload: EncryptedPayload = { cryptoVersion: 1, alg: "xchacha20poly1305", nonce: row.payload_nonce, ciphertext: row.payload_ciphertext };
      const plain = await decryptPayload({ payload, key: this.encryptionKey, aad: utf8(`permission:${row.action}`) });
      out.push(JSON.parse(fromUtf8(plain)) as PermissionGrant);
    }
    return out;
  }

  async revokeGrant(action: PermissionAction): Promise<void> {
    await this.init();
    await this.driver.run("DELETE FROM permission_grants WHERE action = ?", [action]);
  }

  private async saveGrant(grant: PermissionGrant): Promise<void> {
    const aad = utf8(`permission:${grant.action}`);
    const payload = await encryptPayload({ plaintext: utf8(JSON.stringify(grant)), key: this.encryptionKey, aad });
    await this.driver.run("DELETE FROM permission_grants WHERE action = ?", [grant.action]);
    await this.driver.run(
      `INSERT INTO permission_grants (action, payload_nonce, payload_ciphertext, payload_alg, crypto_version, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [grant.action, payload.nonce, payload.ciphertext, payload.alg, payload.cryptoVersion, grant.createdAt],
    );
  }
}

export function createMemoryPermissionKey(): Uint8Array {
  // For local device storage; caller should persist this in OS keychain/secure enclave in production.
  const key = new Uint8Array(32);
  crypto.getRandomValues(key);
  return key;
}

export function encodeKey(key: Uint8Array): string {
  return toBase64(key);
}
export function decodeKey(key: string): Uint8Array {
  return fromBase64(key);
}
