import { describe, expect, it } from "vitest";
import { detectSubagentBackend, type LoadedTool } from "../backend.js";

const HC_SOURCE = {
  source: "npm:pi-hc-subagents",
  path: "/Users/me/.pi/agent/npm/node_modules/pi-hc-subagents/src/index.ts",
};
const SUBAGENTS_SOURCE = {
  source: "npm:pi-subagents",
  path: "/Users/me/.pi/agent/npm/node_modules/pi-subagents/dist/index.js",
};

function tools(
  owner: { source: string; path: string },
  names: string[],
): LoadedTool[] {
  return names.map((name) => ({ name, sourceInfo: owner }));
}

describe("detectSubagentBackend", () => {
  it("detects pi-hc-subagents from the owner of its subagent tool", () => {
    expect(
      detectSubagentBackend(
        tools(HC_SOURCE, [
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
        tools(SUBAGENTS_SOURCE, ["read", "subagent", "bg_wait"]),
      ),
    ).toBe("pi-subagents");
  });

  it("detects pi-subagents from its loader before the tool is active", () => {
    expect(
      detectSubagentBackend(tools(SUBAGENTS_SOURCE, ["subagents_enable"])),
    ).toBe("pi-subagents");
  });

  it("prefers the subagent tool's owner when both packages' tools are loaded", () => {
    const both: LoadedTool[] = [
      { name: "subagent", sourceInfo: SUBAGENTS_SOURCE },
      { name: "subagent_read", sourceInfo: HC_SOURCE },
    ];
    expect(detectSubagentBackend(both)).toBe("pi-subagents");
    const reversed: LoadedTool[] = [
      { name: "subagent", sourceInfo: HC_SOURCE },
      { name: "subagents_enable", sourceInfo: SUBAGENTS_SOURCE },
    ];
    expect(detectSubagentBackend(reversed)).toBe("pi-hc-subagents");
  });

  it("returns undefined when no subagent package is loaded", () => {
    expect(
      detectSubagentBackend(tools(SUBAGENTS_SOURCE, ["read", "bash"])),
    ).toBeUndefined();
    expect(detectSubagentBackend([])).toBeUndefined();
  });
});
