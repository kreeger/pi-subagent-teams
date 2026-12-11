import type { SubagentBackend } from "./types.js";

/** The tool fields detection reads. Pi's `ToolInfo` provides them. */
export interface LoadedTool {
  name: string;
  sourceInfo: { path: string };
}

/**
 * Find the loaded subagent package from the extension that owns its `subagent` tool.
 *
 * pi-hc-subagents and pi-subagents both register a `subagent` tool. Pi keeps the
 * first registration, so the owner of that tool decides which backend is live.
 * An extension's tools share its entry path, so the owner's other tools identify it:
 * only pi-hc-subagents registers `subagent_read`. Package names are not used because
 * a local install reports `source: "cli"` and no package name.
 * pi-subagents can also expose only its `subagents_enable` loader.
 */
export function detectSubagentBackend(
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
