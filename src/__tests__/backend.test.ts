import { describe, expect, it } from "vitest";
import { detectSubagentBackend, type LoadedTool } from "../backend.js";

const HC_PATH =
  "/Users/me/.pi/agent/npm/node_modules/pi-hc-subagents/src/index.ts";
const SUBAGENTS_PATH =
  "/Users/me/.pi/agent/npm/node_modules/pi-subagents/bundle/index.js";

function tools(path: string, names: string[]): LoadedTool[] {
  return names.map((name) => ({ name, sourceInfo: { path } }));
}

describe("detectSubagentBackend", () => {
  it("detects pi-hc-subagents from the owner of its subagent tool", () => {
    expect(
      detectSubagentBackend(
        tools(HC_PATH, [
          "subagent",
          "subagent_kill",
          "subagents_list",
          "subagent_read",
          "subagent_interrupt",
        ]),
      ),
    ).toBe("pi-hc-subagents");
  });

  it("detects pi-subagents from the owner of its subagent tool", () => {
    expect(
      detectSubagentBackend(
        tools(SUBAGENTS_PATH, ["read", "subagent", "bg_wait"]),
      ),
    ).toBe("pi-subagents");
  });

  it("detects pi-subagents from its loader before the tool is active", () => {
    expect(
      detectSubagentBackend(tools(SUBAGENTS_PATH, ["subagents_enable"])),
    ).toBe("pi-subagents");
  });

  it("does not depend on the package name appearing in the path", () => {
    expect(
      detectSubagentBackend(
        tools("/Users/me/src/my-checkout/src/index.ts", [
          "subagent",
          "subagent_read",
        ]),
      ),
    ).toBe("pi-hc-subagents");
  });

  it("uses the subagent tool's owner when another package also owns a tool", () => {
    const piSubagentsOwnsSubagent: LoadedTool[] = [
      { name: "subagent", sourceInfo: { path: SUBAGENTS_PATH } },
      { name: "subagent_read", sourceInfo: { path: HC_PATH } },
    ];
    expect(detectSubagentBackend(piSubagentsOwnsSubagent)).toBe("pi-subagents");
    const hcOwnsSubagent: LoadedTool[] = [
      { name: "subagent", sourceInfo: { path: HC_PATH } },
      { name: "subagent_read", sourceInfo: { path: HC_PATH } },
      { name: "subagents_enable", sourceInfo: { path: SUBAGENTS_PATH } },
    ];
    expect(detectSubagentBackend(hcOwnsSubagent)).toBe("pi-hc-subagents");
  });

  it("returns undefined when no subagent package is loaded", () => {
    expect(
      detectSubagentBackend(tools(SUBAGENTS_PATH, ["read", "bash"])),
    ).toBeUndefined();
    expect(detectSubagentBackend([])).toBeUndefined();
  });
});
