import type {
  AgentTarget,
  SubagentBackend,
  TeamSnapshot,
  ThinkingAdjustment,
  ValidationIssue,
} from "./types.js";

export function composeTarget(target: AgentTarget): string {
  return target.thinking ? `${target.model}:${target.thinking}` : target.model;
}

const APPLY_ROLE_EXCEPTION =
  "Apply the matching canonical agent's role exception when one exists; otherwise use the exact default model.";
const PRESERVES_ROLE =
  "This guidance changes model and thinking level only and preserves role settings, prompts, tools, and other configuration for each agent.";
const NORMALIZE_THINKING =
  "If the target does not support the configured thinking level, use thinking off and report the normalization.";
const BEST_EFFORT =
  "This is best-effort guidance: direct or nested launches can bypass the active team.";

const LAUNCH_GUIDANCE: Record<SubagentBackend, string> = {
  "pi-subagents": [
    'Before each native child launch, call subagent({ action: "list" }) to discover canonical agents.',
    APPLY_ROLE_EXCEPTION,
    PRESERVES_ROLE,
    "Pass the exact fully qualified target, including any :thinking suffix shown, on every native child launch and avoid ad hoc model escapes.",
    NORMALIZE_THINKING,
    "Leave external-cli and external-job runners unchanged; report them as skipped.",
    BEST_EFFORT,
  ].join(" "),
  "pi-hc-subagents": [
    APPLY_ROLE_EXCEPTION,
    "pi-hc-subagents has no list action, so match the launched agent's name against the role exceptions above.",
    PRESERVES_ROLE,
    "Pass the exact fully qualified target on every native child launch. Send the provider/model part as the subagent model parameter, and send the :thinking level, when one is shown, as its thinking parameter. Never put the suffix in model. Avoid ad hoc model escapes.",
    NORMALIZE_THINKING,
    BEST_EFFORT,
  ].join(" "),
  paseo: [
    APPLY_ROLE_EXCEPTION,
    "Paseo has no canonical agent list, so match the launched agent's name against the role exceptions above.",
    PRESERVES_ROLE,
    "Launch each native child with create_agent (named paseo_create_agent when Pi prefixes MCP tool names). Set provider to pi-bolt/ followed by the exact provider/model target when list_models for provider pi-bolt shows the target, for example pi-bolt/anthropic/claude-haiku-5-5. Otherwise set provider to pi/ followed by the target. Paseo splits provider at its first slash, so keep the target's own slashes. Send the :thinking level, when one is shown, as settings.thinkingOptionId. Never put the suffix in provider. Do not select a Paseo profile for the model or thinking level; the team target decides both.",
    "If list_models shows the target for neither provider pi-bolt nor provider pi, report it instead of substituting another model.",
    NORMALIZE_THINKING,
    BEST_EFFORT,
  ].join(" "),
};

export function buildTeamSystemNote(
  snapshot: TeamSnapshot | undefined,
  adjustments: readonly ThinkingAdjustment[] = [],
  warnings: readonly ValidationIssue[] = [],
  backends: readonly SubagentBackend[] = [],
): string {
  if (!snapshot) return "";

  const roleTargets = Object.entries(snapshot.agents)
    .map(
      ([role, target]) =>
        `${role}: ${composeTarget({
          model: target.model,
          thinking: target.thinking ?? snapshot.thinking,
        })}`,
    )
    .join(", ");
  const lines = [
    `active team: ${snapshot.name}.`,
    `default model: ${composeTarget({
      model: snapshot.model,
      thinking: snapshot.thinking,
    })}.`,
    `role exceptions: ${roleTargets || "none"}.`,
    ...(backends.length > 0
      ? backends.map(
          (backend) =>
            `Launch guidance for ${backend}: ${LAUNCH_GUIDANCE[backend]}`,
        )
      : ["No subagent tooling is loaded, so no launch guidance applies."]),
  ];
  if (backends.length > 1) {
    lines.push(
      "Several subagent backends are loaded. Follow the launch guidance for the backend you delegate through.",
    );
  }
  if (adjustments.length > 0) {
    lines.push(
      `Thinking adjustments: ${adjustments
        .map(
          (adjustment) =>
            `${adjustment.from ?? "configured"} thinking to ${adjustment.to} (${adjustment.reason})`,
        )
        .join("; ")}.`,
    );
  }
  if (warnings.length > 0) {
    lines.push(
      `Warnings: ${warnings.map((warning) => warning.message).join(" ")}`,
    );
  }
  return lines.join("\n");
}

export function buildDelegationGuidance(backend: SubagentBackend): string {
  return `Active team delegation guidance. ${LAUNCH_GUIDANCE[backend]}`;
}
