import type { SubagentBackend } from "./types.js";

/** The tool fields detection reads. Pi's `ToolInfo` provides them. */
export interface LoadedTool {
  name: string;
  sourceInfo: { path: string; source: string };
}

/**
 * Find the loaded subagent package from the extension that owns its `subagent` tool.
 *
 * pi-hc-subagents and pi-subagents both register a `subagent` tool. Pi keeps the
 * first registration, so the owner of that tool decides which backend is live.
 * Read the owner from the tool's source, not from other tool names: pi-hc-subagents
 * also registers `subagent_read`, which can appear even when pi-subagents owns `subagent`.
 * pi-subagents can also expose only its `subagents_enable` loader.
 */
export function detectSubagentBackend(
  tools: readonly LoadedTool[],
): SubagentBackend | undefined {
  const subagent = tools.find((tool) => tool.name === "subagent");
  if (subagent) {
    const owner = `${subagent.sourceInfo.source} ${subagent.sourceInfo.path}`;
    return /pi-hc-subagents/i.test(owner) ? "pi-hc-subagents" : "pi-subagents";
  }
  if (tools.some((tool) => tool.name === "subagents_enable")) {
    return "pi-subagents";
  }
  return undefined;
}
