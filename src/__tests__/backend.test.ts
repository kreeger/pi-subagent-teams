import { describe, expect, it } from "vitest";
import { detectSubagentBackend } from "../backend.js";

describe("detectSubagentBackend", () => {
  it("detects pi-hc-subagents from its read tool", () => {
    expect(
      detectSubagentBackend([
        "subagent",
        "subagent_kill",
        "subagents_list",
        "subagent_read",
        "subagent_interrupt",
      ]),
    ).toBe("pi-hc-subagents");
  });

  it("detects pi-subagents from its subagent tool", () => {
    expect(detectSubagentBackend(["read", "subagent", "bg_wait"])).toBe(
      "pi-subagents",
    );
  });

  it("detects pi-subagents from its loader before the tool is active", () => {
    expect(detectSubagentBackend(["subagents_enable"])).toBe("pi-subagents");
  });

  it("returns undefined when no subagent package is loaded", () => {
    expect(detectSubagentBackend(["read", "bash"])).toBeUndefined();
    expect(detectSubagentBackend([])).toBeUndefined();
  });
});
