import type { SubagentBackend } from "./types.js";

/**
 * Find the loaded subagent package from its registered tool names.
 *
 * pi-hc-subagents registers `subagent_read`. pi-subagents registers `subagent`,
 * or only its `subagents_enable` loader until `subagent` is activated.
 * Both packages register a `subagent` tool, so they cannot run together.
 */
export function detectSubagentBackend(
  toolNames: readonly string[],
): SubagentBackend | undefined {
  if (toolNames.includes("subagent_read")) return "pi-hc-subagents";
  if (toolNames.includes("subagent") || toolNames.includes("subagents_enable"))
    return "pi-subagents";
  return undefined;
}
