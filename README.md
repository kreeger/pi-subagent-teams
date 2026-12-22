# @kreeger/pi-subagent-teams

Session-scoped model presets for Pi subagent teams.

This package adds a Pi extension and a bundled `subagent-teams` skill. It
changes the model target used for native child delegation without changing the
parent model or agent profiles.

## Install and configure

Install the package:

```bash
pi install npm:@kreeger/pi-subagent-teams
```

Create `~/.pi/agent/teams.json` with your team presets:

```json
{
  "teams": {
    "local-llm": {
      "aliases": ["Use my local llm team"],
      "model": "localllm-orm/Qwen/Qwen3.6-35B-A3B-FP8",
      "agents": {
        "worker": "localllm-orm/Qwen/Qwen3.6-35B-A3B-FP8"
      }
    },
    "budget": {
      "aliases": ["Use my budget team"],
      "model": "openai/gpt-4o-mini",
      "thinking": "low",
      "agents": {
        "planner": "anthropic/claude-sonnet-4:high",
        "worker": {
          "model": "openai/gpt-4o-mini",
          "thinking": "off"
        },
        "reviewer": "openai/gpt-4o:medium"
      }
    }
  }
}
```

Each model target must be an exact, fully qualified `provider/model` ID. `model`
is the default for native children. An entry in `agents` overrides the target
for a canonical agent name.

Every agent can also carry its own thinking level. Write it as an object
`{ "model": "...", "thinking": "high" }`, or use the shorthand suffix
`"provider/model:high"`. Valid levels, from least to most thinking, are `off`,
`minimal`, `low`, `medium`, `high`, `xhigh`, and `max` — the same levels the Pi
subagents tool accepts as a `provider/id:level` suffix. An optional team-level
`thinking` applies to every agent without its own level. When neither is set,
pi-subagents children keep the parent session's current thinking level, and
pi-hc-subagents children use their own default (it never receives the parent's
level). If a selected model declares `reasoning: false`, a non-`off` effective
level is normalized to `off` and reported at activation and in the delegation
guidance.

## Use teams

The built-in `normal` team requires no configuration and preserves Pi's
pass-through behavior.

- `/team` shows the active snapshot, configuration diagnostics, validation
  status, and skipped runners.
- `/team local-llm` validates and activates the configured team.
- `/team normal` clears the session override.
- `/skill:subagent-teams` explicitly loads the delegation guidance.

Aliases are matched exactly after case and whitespace normalization. The
built-in aliases are `normal` and `Use my normal team`. An alias can be a
standalone message or an anchored task prefix:

```text
Use my local llm team: investigate the failing test
Use my local llm team
investigate the failing test
```

The prefix is removed before the task is processed. A match in the middle of a
sentence does not activate a team.

## Lifetime and validation

An activated preset lasts until the Pi session ends, and the last activated team
also becomes the saved default: every new session restores it after
re-validating it against the current configuration and model registry.
`/team normal` clears both the session override and the saved default. If the
saved default no longer resolves or fails validation at session start, it is
cleared and the session starts on `normal` with a warning. Pi snapshots the
validated team definition when you select it, so later edits to `teams.json`
take effect only after you select the team again. The saved default stores the
team name only — never credentials or model credentials.

The snapshot survives `/reload`, compaction, and `/resume`. A `/new` session
starts with the saved default team, and forked sessions do not implicitly
inherit the override. Session state stores model snapshots, not credentials.

Activation validates every unique target against Pi's exact model registry. A
`localllm-*` target also receives a live connectivity and auth probe. Other
providers use registry and auth validation because Pi has no universal health
API.

If configuration is missing or malformed, activation fails safe to `normal`.
Invalid configured teams and unavailable local targets produce actionable
diagnostics, and failed activation does not replace the current active team.

Role keys are checked syntactically. When delegation resolves the canonical
agent list, an unmatched role falls back to the preset default. Before
launching, the parent guidance follows the launch steps for the loaded subagent
package (see below) and reports when a target cannot be honored.

Team settings do not change roles, prompts, tools, context, outputs, or other
agent behavior. `external-cli` and `external-job` runners remain unchanged and
are reported as skipped (pi-subagents only).

## Best-effort routing

While a team is active, the extension adds model-routing guidance to the parent
turn. The extension detects the loaded subagent tooling from its registered
tools and writes launch steps for each one it finds:

- `pi-subagents`: call `subagent({ action: "list" })` before each native child
  launch, then pass the exact active target, including any `:thinking` suffix,
  as the `model` argument.
- `pi-hc-subagents`: there is no list action, so match the agent name directly.
  Pass `provider/model` as the `model` argument and the thinking level as the
  separate `thinking` argument. The suffix is never part of `model`.
- `paseo`: detected when the Paseo MCP tools `create_agent` and
  `send_agent_prompt` are loaded as direct tools (named `paseo_create_agent` and
  `paseo_send_agent_prompt` under pi-mcp-adapter's default prefix). Launch each
  child with `create_agent`, set `provider` to `pi-bolt/` plus the exact
  `provider/model` target (for example `pi-bolt/anthropic/claude-haiku-5-5`)
  when `list_models` for provider `pi-bolt` shows the target, otherwise `pi/`
  plus the target. Send the thinking level as `settings.thinkingOptionId`. If
  neither provider shows the target, the parent reports it instead of
  substituting a model.
- No subagent tooling loaded: no launch guidance is added.

Paseo tools reached only through the MCP `mcp` proxy are not visible by name, so
they are not detected. Expose them as direct tools with pi-mcp-adapter's
`directTools` setting. Paseo rewrites its own server entry when it launches Pi,
so a per-server `directTools` setting is lost there; use the global
`settings.directTools` setting instead.

Several backends can be loaded at once, for example pi-hc-subagents and Paseo.
The parent follows the guidance for the backend it delegates through. The parent
passes the exact active target to each native child launch, using a role
exception only for a matching canonical agent. `/team` lists the detected
backends.

Pi's parent thinking level is inherited only by pi-subagents children, so the
thinking adjustments from it apply only when pi-subagents is loaded or no
backend is loaded.

Routing is best effort. Direct or nested `subagent` launches can bypass the
guidance because the extension does not intercept the upstream runtime. The
parent model and normal Pi configuration are never mutated.
