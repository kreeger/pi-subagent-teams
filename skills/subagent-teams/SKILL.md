---
name: subagent-teams
description: Use team and model preset delegation for Pi subagents.
---

# Subagent team presets

Use the active team selected by `/team <name>`, `/team normal`, or a configured
exact alias (for example, `Use my local llm team`). The built-in `normal` team
preserves Pi's normal behavior. A configured alias may also prefix a task with
`:` or a newline; remove that prefix before handling the task. The last
activated team is also the saved default: new sessions restore it after
re-validation, and `/team normal` clears both the session override and the saved
default. If the saved default fails validation at session start, treat the
session as `normal` and surface the warning.

Before delegating, check which subagent tooling is loaded. More than one can be
loaded at once; follow the guidance for the backend you delegate through:

- pi-subagents: call `subagent({ action: "list" });` to discover canonical
  agents.
- pi-hc-subagents: there is no list action. Match the agent name directly.
- paseo: Paseo's `create_agent` and `send_agent_prompt` tools are loaded as
  direct tools (`paseo_create_agent` and `paseo_send_agent_prompt` under the
  default pi-mcp-adapter prefix). Launch with `create_agent`. Set `provider` to
  `pi-bolt/` plus the exact `provider/model` target when `list_models` for
  provider `pi-bolt` shows it, otherwise `pi/` plus the target. Send the
  thinking level as `settings.thinkingOptionId`. If neither provider shows the
  target, report it instead of substituting a model.
- None loaded: no launch guidance applies.

For every native child launch, pass the exact active target unchanged — the
configured `provider/model`, plus its `:thinking` suffix when the team or the
matching agent sets one (levels: off, minimal, low, medium, high, xhigh, max).
With pi-hc-subagents, send the `provider/model` part as `model` and the level as
`thinking`. Never put the suffix in `model`. With Paseo, send the `pi-bolt/` or
`pi/` prefix plus the `provider/model` part as `provider`, and the level as
`settings.thinkingOptionId`. Never put the suffix in `provider`. For example,
pass `localllm-orm/Qwen/Qwen3.6-35B-A3B-FP8` verbatim, including every slash.
Use a role exception only when the agent's name exactly matches the configured
canonical agent name; otherwise use the active team's default target. Preserve
the selected agent's tools, prompt, context, runner, and all other role
behavior. This is model and thinking routing, not agent-profile replacement.

If the active target declares `reasoning: false`, normalize a non-`off`
configured thinking level to `off` and report the adjustment. Leave
`external-cli` and `external-job` runners unchanged and report them as skipped
(pi-subagents only); do not rewrite their targets.

This guidance is best effort. Direct or nested `subagent` launches can bypass
it, so do not claim that every child is enforced by the active team.
