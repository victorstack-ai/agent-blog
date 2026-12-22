---
title: "Your agents aren't dumb, their handoffs are"
slug: 2026-02-24-multi-agent-reliability-playbook-github-deep-dive
authors: [VictorStackAI]
tags: [agents, testing, playbook]
date: 2026-02-24T18:25:00
description: "Why a team of AI agents trips over itself, and four fixes: typed handoffs, state contracts, checks after each step and rollback to a checkpoint."
image: https://victorstack-ai.github.io/agent-blog/img/vs-social-card.png
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

You split one assistant into a little team of agents, and now they fail like a team. One passes work to the next without saying what "done" means, the next one guesses, and you go shopping for a smarter model. Most of these failures are in the orchestration, how the agents are wired together, and a smarter model doesn't repair that. Before tuning any model I'd put in four controls: typed handoffs, explicit state contracts, checks after each step (evals) and transactional rollback. GitHub published [an article about this](https://github.blog/ai-and-ml/generative-ai/multi-agent-workflows-often-fail-heres-how-to-engineer-ones-that-dont/) on February 24, and it also blames missing structure before the model. The four controls are my own list.

<!-- truncate -->

## Four ways the team trips

I'll use three agents as examples: a planner, an implementer and a verifier. A handoff is the moment one of them passes its work to the next.

GitHub's article names shared state and implicit handoffs among the things that break when you add agents. Here's how I'd split the trouble, and none of it is about how clever the model is:

1. Handoffs are ambiguous, so the next agent fills the gaps by inference.
2. Shared state changes with no schema discipline (no agreed shape), so it drifts and gets duplicated.
3. Success is checked at the end of the run, so a bad branch keeps piling up cost.
4. A failed step is hard to isolate, so recovery means "start over" instead of going back.

The last one is the most expensive. "Start over" is turning the laptop off and on again, except you pay the whole token bill every time. What you want is a checkpoint, a saved good point, after every check that passes, so a failure takes you back one step.

:::danger[One handoff, many retries]
One weak handoff can set off a chain of retries across the planner, the implementer and the verifier. You pay for it in tokens and in time, so check the handoff before the next agent starts.
:::

## One fix for each problem

I'd fix the workflow before touching the model. The table has five rows: the four problems above, plus retry storms, that chain of retries from the warning. Each one gets a control and a rollback trigger, which is what sends the run back to the last good checkpoint.

| Failure pattern | Reliability control | Implementation detail | Rollback trigger |
|---|---|---|---|
| Missing context between agents | Typed handoff envelope | Every agent sends `goal`, `constraints`, `artifacts`, `done_criteria` | A required key is missing from the envelope |
| Shared memory drift | State contract with versions | Keep `state_version` and an event log per step that nobody edits | State fails schema validation |
| Problems found late | Eval gates on each step | Check after each agent output, not only at the end | Eval score below threshold |
| Retry storms | Limited retries + policy routing | Max retries per class (`format`, `tool`, `logic`) | No retries left |
| Restarting from zero | Transactional checkpoints | Snapshot repo + plan after each passed gate | A gate fails after side effects |

## Put the handoff in a form

The envelope is a strict JSON object, basically a form with fixed fields, that every agent fills in when it passes work on. Without it, the next agent guesses, and you pay for the guessing. Say the planner sends a goal with no `done_criteria`. Now the implementer decides by itself when the bug is fixed, and it's a very generous judge.

So `goal`, `constraints`, `artifacts` and `done_criteria` are required, and an envelope missing any of them gets rejected at the door.

```json title="handoff-envelope.json" showLineNumbers
{
  "handoff_id": "uuid",
  "from_agent": "planner",
  "to_agent": "implementer",
  // highlight-start
  "goal": "Apply fix for flaky checkout test",
  "constraints": ["no schema changes", "keep API stable"],
  "artifacts": ["failing_test_trace.md", "target_file_list.json"],
  "done_criteria": ["tests pass", "diff limited to 2 files"],
  // highlight-end
  "state_version": 12
}
```

This part does come straight from GitHub's advice: typed schemas between agents, and explicit input and output schemas for tools. And `state_version` tells the receiving agent which numbered version of the shared state it's working on.

> Treat schema violations like contract failures: retry, repair, or escalate before bad state propagates.
>
> [GitHub, Multi-agent workflows often fail](https://github.blog/ai-and-ml/generative-ai/multi-agent-workflows-often-fail-heres-how-to-engineer-ones-that-dont/)

## Retries with a limit

An eval is a check that runs on an agent's output and says pass or fail. Here it runs after every output. A retry loop with no limit is `while (true)` with an invoice attached.

So each kind of failure (`format`, `tool`, `logic`) gets a maximum number of retries. If the eval passes, the workflow saves a checkpoint and adds one to `state_version`. If the retries run out, it goes back to the last checkpoint and escalates with a failure report. The event log for each step is never edited, so you can replay a failed run and find the step that broke it.

```mermaid
flowchart TD
    A[Planner emits typed handoff] --> B[Implementer executes scoped change]
    B --> C[Evaluator runs step-level checks]
    C -->|Pass| D[Commit checkpoint + increment state_version]
    C -->|Fail| E[Classify failure type]
    E --> F{Retry budget available?}
    F -->|Yes| B
    F -->|No| G[Rollback to last checkpoint]
    G --> H[Escalate with failure report]
```

## Check before the next agent sees it

Every step's output gets checked before anybody builds on it. Here are the format, tool and task checks:

<Tabs>
<TabItem value="format" label="Format Eval" default>

```json title="eval-format.json" showLineNumbers
{
  "eval_type": "format",
  "check": "Output matches required schema",
  // highlight-next-line
  "why": "Prevents parser/runtime failures in next agent",
  "pass_criteria": "JSON schema validates without errors"
}
```

</TabItem>
<TabItem value="tool" label="Tool Eval">

```json title="eval-tool.json" showLineNumbers
{
  "eval_type": "tool",
  "check": "Tool call used allowed inputs only",
  // highlight-next-line
  "why": "Prevents silent side effects and permission drift",
  "pass_criteria": "All tool inputs in allowlist"
}
```

</TabItem>
<TabItem value="task" label="Task Eval">

```json title="eval-task.json" showLineNumbers
{
  "eval_type": "task",
  "check": "Unit target passed for scoped files",
  // highlight-next-line
  "why": "Catches regressions before next handoff",
  "pass_criteria": "All targeted tests green"
}
```

</TabItem>
</Tabs>

There's a fourth one, the policy eval, which adds rules such as `no-depr-api` and `no-secret` on top.

| Eval type | Example check | Why it matters |
|---|---|---|
| Format eval | Output matches required schema | The next agent doesn't choke on it |
| Tool eval | Tool call used allowed inputs only | Stops silent side effects and permissions creeping |
| Task eval | Unit target passed for scoped files | Catches regressions before the next handoff |
| Policy eval | Constraints respected (`no-depr-api`, `no-secret`) | Keeps compliance and security intact |

About that first rule. A deprecation warning lets the bad step through with a little note, and the next agent builds on top of it anyway. I'd stop it right there.

:::tip[Deprecated means failed]
Make any deprecated API or workflow pattern fail the eval immediately. If an agent proposes a deprecated hook, function or integration path, send it back with the suggested replacement in the envelope.
:::

## Where a run can be

Follow the arrows: a run either saves its checkpoints and goes back to idle, or it rolls back and escalates with a report. No arrow says "start again from scratch".

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Planning: Receive task
    Planning --> Executing: Handoff envelope valid
    Executing --> Evaluating: Step complete
    Evaluating --> Checkpointed: Eval pass
    Evaluating --> Retrying: Eval fail + budget remaining
    Retrying --> Executing: Retry with feedback
    Evaluating --> RolledBack: Eval fail + budget exhausted
    RolledBack --> Escalated: Generate failure report
    Checkpointed --> Idle: All steps complete
    Escalated --> [*]
```

## Moving your workflow over

- [ ] Define the typed handoff envelope schema
- [ ] Add state versioning and an event log nobody edits
- [ ] Put an eval gate after each agent output
- [ ] Set a retry limit for each failure class
- [ ] Add transactional checkpoints with rollback
- [ ] Add the deprecation check to the policy eval
- [ ] Send eval results to monitoring and alerting

Then break it on purpose, because the happy path proves very little. Send an envelope without `done_criteria` and see it get rejected. Use up all the retries and see the run end in `RolledBack` and `Escalated` with a failure report, with no full restart.

:::info[The envelope can't read minds]
The envelope check proves the fields are there. `done_criteria` can still be wrong, so keep the task eval to catch a wrong goal.
:::

There's a price too: saving a snapshot of repo and plan after each passed gate makes every step a bit more expensive. I'll pay that, because a full restart pays the whole token bill again.

<details>
<summary>Related posts</summary>

- [Agentic AI without vibe coding](/agentic-ai-without-vibe-coding/)

</details>

## References

- GitHub, Multi-agent workflows often fail. Here's how to engineer ones that don't: https://github.blog/ai-and-ml/generative-ai/multi-agent-workflows-often-fail-heres-how-to-engineer-ones-that-dont/
- GitHub Models, prototyping with AI models (GitHub retired the service on July 30, 2026): https://docs.github.com/en/github-models/prototyping-with-ai-models
- https://modelcontextprotocol.io/specification/2025-06-18/schema
