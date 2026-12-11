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
};

export function buildTeamSystemNote(
  snapshot: TeamSnapshot | undefined,
  adjustments: readonly ThinkingAdjustment[] = [],
  warnings: readonly ValidationIssue[] = [],
  backend?: SubagentBackend,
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
    backend
      ? LAUNCH_GUIDANCE[backend]
      : "No subagent package is loaded, so no launch guidance applies.",
  ];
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
