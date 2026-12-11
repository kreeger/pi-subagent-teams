import { describe, expect, it } from "vitest";
import { detectSubagentBackends, type LoadedTool } from "../backend.js";

const HC_PATH =
  "/Users/me/.pi/agent/npm/node_modules/pi-hc-subagents/src/index.ts";
const SUBAGENTS_PATH =
  "/Users/me/.pi/agent/npm/node_modules/pi-subagents/bundle/index.js";
const MCP_PATH = "/Users/me/.pi/agent/npm/node_modules/pi-mcp-adapter/index.ts";

function tools(path: string, names: string[]): LoadedTool[] {
  return names.map((name) => ({ name, sourceInfo: { path } }));
}

describe("detectSubagentBackends", () => {
  it("detects pi-hc-subagents from the owner of its subagent tool", () => {
    expect(
      detectSubagentBackends(
        tools(HC_PATH, [
          "subagent",
          "subagent_kill",
          "subagents_list",
          "subagent_read",
          "subagent_interrupt",
        ]),
      ),
    ).toEqual(["pi-hc-subagents"]);
  });

  it("detects pi-subagents from the owner of its subagent tool", () => {
    expect(
      detectSubagentBackends(
        tools(SUBAGENTS_PATH, ["read", "subagent", "bg_wait"]),
      ),
    ).toEqual(["pi-subagents"]);
  });

  it("detects pi-subagents from its loader before the tool is active", () => {
    expect(
      detectSubagentBackends(tools(SUBAGENTS_PATH, ["subagents_enable"])),
    ).toEqual(["pi-subagents"]);
  });

  it("does not depend on the package name appearing in the path", () => {
    expect(
      detectSubagentBackends(
        tools("/Users/me/src/my-checkout/src/index.ts", [
          "subagent",
          "subagent_read",
        ]),
      ),
    ).toEqual(["pi-hc-subagents"]);
  });

  it("uses the subagent tool's owner when another package also owns a tool", () => {
    const piSubagentsOwnsSubagent: LoadedTool[] = [
      { name: "subagent", sourceInfo: { path: SUBAGENTS_PATH } },
      { name: "subagent_read", sourceInfo: { path: HC_PATH } },
    ];
    expect(detectSubagentBackends(piSubagentsOwnsSubagent)).toEqual([
      "pi-subagents",
    ]);
    const hcOwnsSubagent: LoadedTool[] = [
      { name: "subagent", sourceInfo: { path: HC_PATH } },
      { name: "subagent_read", sourceInfo: { path: HC_PATH } },
      { name: "subagents_enable", sourceInfo: { path: SUBAGENTS_PATH } },
    ];
    expect(detectSubagentBackends(hcOwnsSubagent)).toEqual(["pi-hc-subagents"]);
  });

  it("detects Paseo from its direct create and send tools", () => {
    expect(
      detectSubagentBackends(
        tools(MCP_PATH, ["paseo_create_agent", "paseo_send_agent_prompt"]),
      ),
    ).toEqual(["paseo"]);
    expect(
      detectSubagentBackends(
        tools(MCP_PATH, ["create_agent", "send_agent_prompt"]),
      ),
    ).toEqual(["paseo"]);
  });

  it("keeps a native backend and Paseo together when both are loaded", () => {
    expect(
      detectSubagentBackends([
        ...tools(HC_PATH, ["subagent", "subagent_read"]),
        ...tools(MCP_PATH, ["paseo_create_agent", "paseo_send_agent_prompt"]),
      ]),
    ).toEqual(["pi-hc-subagents", "paseo"]);
  });

  it("does not detect Paseo from one tool alone", () => {
    expect(
      detectSubagentBackends(tools(MCP_PATH, ["paseo_create_agent"])),
    ).toEqual([]);
  });

  it("returns an empty list when no subagent tooling is loaded", () => {
    expect(
      detectSubagentBackends(tools(SUBAGENTS_PATH, ["read", "bash"])),
    ).toEqual([]);
    expect(detectSubagentBackends([])).toEqual([]);
  });
});
