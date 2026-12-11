import type { SubagentBackend } from "./types.js";

/** The tool fields detection reads. Pi's `ToolInfo` provides them. */
export interface LoadedTool {
  name: string;
  sourceInfo: { path: string };
}

/**
 * Paseo's `create_agent` and `send_agent_prompt` tools, as Pi names them. pi-mcp-adapter
 * prefixes direct MCP tools with the server name by default, so the Paseo server
 * (`paseo`) yields `paseo_create_agent`. A `toolPrefix` of `none` yields the bare names.
 */
const PASEO_TOOL_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ["create_agent", "send_agent_prompt"],
  ["paseo_create_agent", "paseo_send_agent_prompt"],
];

/**
 * Find the loaded subagent backends.
 *
 * Native delegation comes from the extension that owns the `subagent` tool. pi-hc-subagents
 * and pi-subagents both register a `subagent` tool, and Pi keeps the first registration, so
 * that owner decides which native backend is live. An extension's tools share its entry
 * path, so the owner's other tools identify it: only pi-hc-subagents registers
 * `subagent_read`. Package names are not used because a local install reports
 * `source: "cli"` and no package name. pi-subagents can also expose only its
 * `subagents_enable` loader.
 *
 * Paseo is detected separately. Its tools can load next to a native backend, so the result
 * can hold both.
 */
export function detectSubagentBackends(
  tools: readonly LoadedTool[],
): SubagentBackend[] {
  const backends: SubagentBackend[] = [];
  const native = detectNativeBackend(tools);
  if (native) backends.push(native);
  if (detectPaseo(tools)) backends.push("paseo");
  return backends;
}

function detectNativeBackend(
  tools: readonly LoadedTool[],
): SubagentBackend | undefined {
  const subagent = tools.find((tool) => tool.name === "subagent");
  if (subagent) {
    const ownerTools = tools
      .filter((tool) => tool.sourceInfo.path === subagent.sourceInfo.path)
      .map((tool) => tool.name);
    return ownerTools.includes("subagent_read")
      ? "pi-hc-subagents"
      : "pi-subagents";
  }
  if (tools.some((tool) => tool.name === "subagents_enable")) {
    return "pi-subagents";
  }
  return undefined;
}

function detectPaseo(tools: readonly LoadedTool[]): boolean {
  const names = new Set(tools.map((tool) => tool.name));
  return PASEO_TOOL_PAIRS.some(
    ([create, send]) => names.has(create) && names.has(send),
  );
}
