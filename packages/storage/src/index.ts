/*
 * Unified SQLite + FTS5 adapter.
 * - Web: @sqlite.org/sqlite-wasm (OPFS) when available (dynamic import).
 * - Tauri/Expo/native: caller can inject a native SQLite driver matching SqliteDriver.
 * - Tests/Node: falls back to in-memory adapter with same API surface.
 *
 * This keeps the interface stable across platforms without bundling native deps.
 */

export interface SqliteRunResult {
  changes: number;
  lastInsertRowid?: number | bigint;
}

export interface SqliteDriver {
  exec(sql: string): Promise<void>;
  run(sql: string, params?: unknown[]): Promise<SqliteRunResult>;
  all<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  close(): Promise<void>;
}

export interface StorageAdapter {
  driver: SqliteDriver;
  init(): Promise<void>;
  close(): Promise<void>;
  search(query: string, limit?: number): Promise<SearchRow[]>;
  indexDocument(doc: SearchDoc): Promise<void>;
  removeDocument(id: string): Promise<void>;
}

export interface SearchDoc {
  id: string;
  kind: "note" | "file" | "contact" | "message" | "task" | "other";
  title: string;
  body: string;
  updatedAt: string;
}

export interface SearchRow extends SearchDoc {
  rank: number;
}

function assertSafeId(id: string) {
  if (!id || id.length > 256) throw new Error("Invalid document id");
}

/** Minimal in-memory driver for tests and fallback. Not a full SQL engine.
 * Supports the specific query patterns used by Plasmer storage/permissions.
 */
export class MemoryDriver implements SqliteDriver {
  private docs = new Map<string, SearchDoc>();
  private tables = new Map<string, Map<string, Record<string, unknown>>>();

  async exec(_sql: string): Promise<void> {
    // no-op; schema is implicit
  }
  private table(name: string) {
    let t = this.tables.get(name);
    if (!t) { t = new Map(); this.tables.set(name, t); }
    return t;
  }
  async run(sql: string, params: unknown[] = []): Promise<SqliteRunResult> {
    const s = sql.toLowerCase().trim();
    if (s.startsWith("insert") || s.startsWith("replace")) {
      if (s.includes("into search_index")) {
        const [id, kind, title, body, updatedAt] = params as [string, SearchDoc["kind"], string, string, string];
        this.docs.set(id, { id, kind, title, body, updatedAt });
        return { changes: 1 };
      }
      if (s.includes("into permission_grants")) {
        const [action, payload_nonce, payload_ciphertext, payload_alg, crypto_version, updated_at] = params as any[];
        this.table("permission_grants").set(String(action), { action, payload_nonce, payload_ciphertext, payload_alg, crypto_version, updated_at });
        return { changes: 1 };
      }
      // generic: store by first param as key
      const key = String(params[0] ?? crypto.randomUUID());
      this.table("generic").set(key, { params });
      return { changes: 1 };
    }
    if (s.startsWith("delete")) {
      if (s.includes("from search_index")) {
        const [id] = params as [string];
        const existed = this.docs.delete(id);
        return { changes: existed ? 1 : 0 };
      }
      if (s.includes("from permission_grants")) {
        const [action] = params as [string];
        const existed = this.table("permission_grants").delete(String(action));
        return { changes: existed ? 1 : 0 };
      }
      return { changes: 0 };
    }
    return { changes: 0 };
  }
  async all<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
    const s = sql.toLowerCase();
    if (s.includes("from search_index") && s.includes("count(*)")) {
      return [{ count: this.docs.size } as unknown as T];
    }
    if (s.includes("from search_index")) {
      const [q, limitRaw] = params as [string, number];
      const limit = typeof limitRaw === "number" ? limitRaw : 20;
      const needle = String(q).toLowerCase().trim();
      if (!needle) return [] as T[];
      const terms = needle.split(/\s+/).filter(Boolean);
      const rows: SearchRow[] = [];
      for (const doc of this.docs.values()) {
        const hay = `${doc.title}\n${doc.body}`.toLowerCase();
        const score = terms.reduce((acc, t) => acc + (hay.includes(t) ? 1 : 0), 0);
        if (score > 0) rows.push({ ...doc, rank: score });
      }
      rows.sort((a, b) => b.rank - a.rank || b.updatedAt.localeCompare(a.updatedAt));
      return rows.slice(0, limit) as unknown as T[];
    }
    if (s.includes("from permission_grants")) {
      const t = this.table("permission_grants");
      if (s.includes("where action")) {
        const [action] = params as [string];
        const row = t.get(String(action));
        return (row ? [row] : []) as unknown as T[];
      }
      return Array.from(t.values()).sort((a: any, b: any) => String(b.updated_at).localeCompare(String(a.updated_at))) as unknown as T[];
    }
    return [] as T[];
  }
  async close(): Promise<void> {
    this.docs.clear();
    this.tables.clear();
  }
  _size() {
    return this.docs.size;
  }
}

/** Web OPFS driver using @sqlite.org/sqlite-wasm when available. */
export class WebSqliteDriver implements SqliteDriver {
  private db: any = null;
  private sqlite3: any = null;

  async open(dbName = "plasmer.db"): Promise<void> {
    // Dynamic import so package works without bundling wasm in Node tests.
    const mod: any = await import(/* @vite-ignore */ "@sqlite.org/sqlite-wasm");
    const init = mod.default ?? mod;
    this.sqlite3 = await init({ print: () => {}, printErr: () => {} });
    if (this.sqlite3.oo1?.OpfsDb) {
      this.db = new this.sqlite3.oo1.OpfsDb(dbName, "c");
    } else {
      // "c" = create; avoid "t" (SQL trace), which would print statements to stdout.
      this.db = new this.sqlite3.oo1.DB(dbName, "c");
    }
  }

  async exec(sql: string): Promise<void> {
    this.ensure();
    this.db.exec(sql);
  }
  async run(sql: string, params: unknown[] = []): Promise<SqliteRunResult> {
    this.ensure();
    this.db.exec({ sql, bind: params });
    const changes = this.db.changes?.() ?? 0;
    return { changes };
  }
  async all<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
    this.ensure();
    const rows: T[] = [];
    this.db.exec({
      sql,
      bind: params,
      rowMode: "object",
      callback: (row: T) => rows.push(row),
    });
    return rows;
  }
  async close(): Promise<void> {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
  private ensure() {
    if (!this.db) throw new Error("WebSqliteDriver not opened");
  }
}

export class UnifiedStorage implements StorageAdapter {
  driver: SqliteDriver;
  private initialized = false;

  constructor(driver?: SqliteDriver) {
    this.driver = driver ?? new MemoryDriver();
  }

  static async createForWeb(dbName = "plasmer.db"): Promise<UnifiedStorage> {
    try {
      const driver = new WebSqliteDriver();
      await driver.open(dbName);
      return new UnifiedStorage(driver);
    } catch {
      return new UnifiedStorage(new MemoryDriver());
    }
  }

  async init(): Promise<void> {
    if (this.initialized) return;
    await this.driver.exec(`
      CREATE TABLE IF NOT EXISTS search_index (
        id TEXT PRIMARY KEY,
        kind TEXT NOT NULL,
        title TEXT NOT NULL,
        body TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `);
    // FTS5 virtual table (real SQLite). Memory driver ignores unknown SQL safely.
    try {
      await this.driver.exec(`
        CREATE VIRTUAL TABLE IF NOT EXISTS search_index_fts USING fts5(
          id UNINDEXED,
          title,
          body,
          content='search_index',
          content_rowid='rowid',
          tokenize='porter unicode61'
        );
      `);
      await this.driver.exec(`
        CREATE TRIGGER IF NOT EXISTS search_index_ai AFTER INSERT ON search_index BEGIN
          INSERT INTO search_index_fts(rowid, id, title, body) VALUES (new.rowid, new.id, new.title, new.body);
        END;
      `);
      await this.driver.exec(`
        CREATE TRIGGER IF NOT EXISTS search_index_ad AFTER DELETE ON search_index BEGIN
          INSERT INTO search_index_fts(search_index_fts, rowid, id, title, body) VALUES('delete', old.rowid, old.id, old.title, old.body);
        END;
      `);
      await this.driver.exec(`
        CREATE TRIGGER IF NOT EXISTS search_index_au AFTER UPDATE ON search_index BEGIN
          INSERT INTO search_index_fts(search_index_fts, rowid, id, title, body) VALUES('delete', old.rowid, old.id, old.title, old.body);
          INSERT INTO search_index_fts(rowid, id, title, body) VALUES (new.rowid, new.id, new.title, new.body);
        END;
      `);
    } catch {
      // Non-FTS environments fall back to LIKE search behavior in MemoryDriver/custom drivers.
    }
    this.initialized = true;
  }

  async close(): Promise<void> {
    await this.driver.close();
    this.initialized = false;
  }

  async indexDocument(doc: SearchDoc): Promise<void> {
    assertSafeId(doc.id);
    await this.init();
    // Upsert by delete+insert for cross-driver simplicity.
    await this.driver.run("DELETE FROM search_index WHERE id = ?", [doc.id]);
    await this.driver.run(
      "INSERT INTO search_index (id, kind, title, body, updated_at) VALUES (?, ?, ?, ?, ?)",
      [doc.id, doc.kind, doc.title, doc.body, doc.updatedAt],
    );
  }

  async removeDocument(id: string): Promise<void> {
    assertSafeId(id);
    await this.init();
    await this.driver.run("DELETE FROM search_index WHERE id = ?", [id]);
  }

  async search(query: string, limit = 20): Promise<SearchRow[]> {
    await this.init();
    const q = query.trim();
    if (!q) return [];
    // Try FTS5 first; fallback to in-memory/simple LIKE query.
    try {
      return await this.driver.all<SearchRow>(
        `SELECT s.id, s.kind, s.title, s.body, s.updated_at as updatedAt, bm25(search_index_fts) as rank
         FROM search_index_fts f
         JOIN search_index s ON s.id = f.id
         WHERE search_index_fts MATCH ?
         ORDER BY rank LIMIT ?`,
        [q, limit],
      );
    } catch {
      return await this.driver.all<SearchRow>(
        `SELECT id, kind, title, body, updated_at as updatedAt, 1 as rank
         FROM search_index
         WHERE lower(title || ' ' || body) LIKE ?
         ORDER BY updated_at DESC LIMIT ?`,
        [`%${q.toLowerCase()}%`, limit],
      );
    }
  }
}
