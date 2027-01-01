import { describe, expect, it } from "vitest";
import { MemoryDriver } from "@plasmerhq/storage";
import { PermissionManager, createMemoryPermissionKey } from "../src/index.js";

describe("@plasmerhq/permissions", () => {
  it("stores always_allow and reuses it", async () => {
    let prompts = 0;
    const pm = new PermissionManager({
      driver: new MemoryDriver(),
      encryptionKey: createMemoryPermissionKey(),
      prompt: async () => { prompts += 1; return "always_allow"; },
    });
    const a = await pm.requestPermission({ action: "contacts.read", reason: "sync contacts", actor: "Plaza Draft" });
    const b = await pm.requestPermission({ action: "contacts.read", reason: "sync contacts", actor: "Plaza Draft" });
    expect(a).toBe("always_allow");
    expect(b).toBe("always_allow");
    expect(prompts).toBe(1);
  });

  it("does not persist allow_once", async () => {
    let prompts = 0;
    const pm = new PermissionManager({
      driver: new MemoryDriver(),
      encryptionKey: createMemoryPermissionKey(),
      prompt: async () => { prompts += 1; return "allow_once"; },
    });
    await pm.requestPermission({ action: "files.read", reason: "open a file" });
    await pm.requestPermission({ action: "files.read", reason: "open a file" });
    expect(prompts).toBe(2);
  });
});
