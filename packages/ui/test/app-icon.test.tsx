import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { AppIcon } from "../src/icons/AppIcon.js";

describe("AppIcon", () => {
  it("uses unique gradient/clip ids when rendered hidden and visible", () => {
    const { container } = render(
      <div>
        <div style={{ display: "none" }}>
          <AppIcon name="mail" title="Mail hidden" />
        </div>
        <div>
          <AppIcon name="mail" title="Mail visible" />
        </div>
      </div>
    );

    const ids = Array.from(container.querySelectorAll("[id]")).map((n) => n.getAttribute("id"));
    const unique = new Set(ids);
    expect(ids.length).toBeGreaterThan(0);
    expect(unique.size).toBe(ids.length);
  });
});
