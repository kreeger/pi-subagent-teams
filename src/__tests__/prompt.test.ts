import { describe, expect, it } from "vitest";
import { buildDelegationGuidance, buildTeamSystemNote } from "../prompt.js";
import type {
  TeamSnapshot,
  ThinkingAdjustment,
  ValidationIssue,
} from "../types.js";

const snapshot: TeamSnapshot = {
  name: "local-llm",
  aliases: ["Use my local llm team"],
  model: "localllm-orm/Qwen/Qwen3.6-35B-A3B-FP8",
  agents: {
    worker: { model: "anthropic/claude-sonnet-4" },
    reviewer: { model: "openai/gpt-4o", thinking: "high" },
  },
};

const adjustment: ThinkingAdjustment = {
  from: "high",
  to: "off",
  reason: "Model does not support reasoning.",
};

const warning: ValidationIssue = {
  severity: "warning",
  code: "external-runner",
  message: "external-cli/worker is unchanged.",
};

describe("buildTeamSystemNote", () => {
  it("does not generate guidance for an inactive team", () => {
    expect(buildTeamSystemNote(undefined)).toBe("");
  });

  it("includes deterministic active-team routing guidance for pi-subagents", () => {
    const note = buildTeamSystemNote(
      snapshot,
      [adjustment],
      [warning],
      ["pi-subagents"],
    );
    expect(note).toContain("active team: local-llm");
    expect(note).toContain(
      "default model: localllm-orm/Qwen/Qwen3.6-35B-A3B-FP8",
    );
    expect(note).toContain("worker: anthropic/claude-sonnet-4");
    expect(note).toContain("reviewer: openai/gpt-4o:high");
    expect(note).toContain('subagent({ action: "list" })');
    expect(note).toContain(
      "This guidance changes model and thinking level only and preserves role settings",
    );
    expect(note).toContain("thinking to off");
    expect(note).toContain("external-cli/worker is unchanged");
    expect(note).toContain("direct or nested launches can bypass");
    expect(note).not.toContain("enforce");
  });

  it("gives pi-hc-subagents launch guidance with separate model and thinking parameters", () => {
    const note = buildTeamSystemNote(snapshot, [], [], ["pi-hc-subagents"]);
    expect(note).not.toContain('subagent({ action: "list" })');
    expect(note).not.toContain("external-cli");
    expect(note).toContain("pi-hc-subagents has no list action");
    expect(note).toContain("subagent model parameter");
    expect(note).toContain("thinking parameter");
    expect(note).toContain("Never put the suffix in model");
    expect(note).toContain("direct or nested launches can bypass");
  });

  it("gives Paseo launch guidance that maps the target to provider and thinking", () => {
    const note = buildTeamSystemNote(snapshot, [], [], ["paseo"]);
    expect(note).toContain("Launch guidance for paseo:");
    expect(note).not.toContain('subagent({ action: "list" })');
    expect(note).toContain("create_agent");
    expect(note).toContain("provider to pi-bolt/ followed by");
    expect(note).toContain("pi-bolt/anthropic/claude-haiku-5-5");
    expect(note).toContain("Otherwise set provider to pi/");
    expect(note).toContain("neither provider pi-bolt nor provider pi");
    expect(note).toContain("settings.thinkingOptionId");
    expect(note).toContain("Never put the suffix in provider");
    expect(note).toContain("Do not select a Paseo profile");
    expect(note).toContain("direct or nested launches can bypass");
    expect(note).not.toContain("Several subagent backends");
  });

  it("gives guidance for each loaded backend when several are loaded", () => {
    const note = buildTeamSystemNote(
      snapshot,
      [],
      [],
      ["pi-hc-subagents", "paseo"],
    );
    expect(note).toContain("Launch guidance for pi-hc-subagents:");
    expect(note).toContain("Launch guidance for paseo:");
    expect(note).toContain("Several subagent backends are loaded");
  });

  it("omits launch guidance when no subagent tooling is loaded", () => {
    const note = buildTeamSystemNote(snapshot);
    expect(note).toContain("active team: local-llm");
    expect(note).toContain("No subagent tooling is loaded");
    expect(note).not.toContain("Pass the exact");
  });

  it("emits the team default thinking suffix", () => {
    const note = buildTeamSystemNote(
      { ...snapshot, thinking: "medium" },
      [],
      [],
      ["pi-subagents"],
    );
    expect(note).toContain(
      "default model: localllm-orm/Qwen/Qwen3.6-35B-A3B-FP8:medium",
    );
    expect(note).toContain("worker: anthropic/claude-sonnet-4:medium");
    expect(note).toContain("reviewer: openai/gpt-4o:high");
  });
});

describe("buildDelegationGuidance", () => {
  it("describes the pi-subagents delegation contract", () => {
    const guidance = buildDelegationGuidance("pi-subagents");
    expect(guidance).toContain('subagent({ action: "list" })');
    expect(guidance).toContain("exact default model");
    expect(guidance).toContain("role exception");
    expect(guidance).toContain(
      "This guidance changes model and thinking level only and preserves role settings",
    );
    expect(guidance).toContain("thinking");
    expect(guidance).toContain("external-cli and external-job");
    expect(guidance).toContain("direct or nested launches can bypass");
  });

  it("describes the pi-hc-subagents delegation contract", () => {
    const guidance = buildDelegationGuidance("pi-hc-subagents");
    expect(guidance).not.toContain('subagent({ action: "list" })');
    expect(guidance).toContain("exact default model");
    expect(guidance).toContain("role exception");
    expect(guidance).toContain("thinking parameter");
    expect(guidance).not.toContain("external-cli");
    expect(guidance).toContain("direct or nested launches can bypass");
  });
});
