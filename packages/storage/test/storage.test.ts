import { describe, expect, it } from "vitest";
import { MemoryDriver, UnifiedStorage } from "../src/index.js";

function makeDocs(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    id: `doc-${i}`,
    kind: "note" as const,
    title: `Note ${i}`,
    body: i % 10 === 0 ? `special keyword alpha ${i}` : `body content ${i} lorem ipsum`,
    updatedAt: new Date(Date.UTC(2026, 0, 1, 0, 0, i)).toISOString(),
  }));
}

describe("@plasmerhq/storage", () => {
  it("indexes and searches documents", async () => {
    const storage = new UnifiedStorage(new MemoryDriver());
    await storage.init();
    await storage.indexDocument({ id: "a", kind: "note", title: "Meeting notes", body: "Discuss roadmap", updatedAt: new Date().toISOString() });
    await storage.indexDocument({ id: "b", kind: "file", title: "Budget", body: "Q1 numbers", updatedAt: new Date().toISOString() });
    const res = await storage.search("roadmap");
    expect(res[0]?.id).toBe("a");
  });

  it("searches 1000 items under 50ms (memory adapter baseline)", async () => {
    const storage = new UnifiedStorage(new MemoryDriver());
    await storage.init();
    for (const doc of makeDocs(1000)) await storage.indexDocument(doc);
    const start = performance.now();
    const res = await storage.search("special keyword");
    const ms = performance.now() - start;
    expect(res.length).toBeGreaterThan(0);
    expect(ms).toBeLessThan(50);
  });
});
