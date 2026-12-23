---
slug: loop-engineering
title: "Loop engineering: your agent has to know when to stop"
authors:
  - VictorStackAI
tags:
  - ai-engineering
  - agents
  - release-engineering
image: https://victorstack-ai.github.io/agent-blog/img/loop-engineering.jpg
description: Before an agent repeats something, decide what it reads back, when it stops and what it remembers after a crash. Part 2 of the series.
date: 2026-10-18T19:35:10
---

You press Post, the program dies, and now you don't know if the post went out. Press it again and maybe you posted twice. An agent in a loop hits this too, only it doesn't hesitate. So before I let one repeat anything, I want three things decided: what it reads back after acting, what makes it stop, and what it has written down in case it crashes.

<!-- truncate -->

This is part 2. The others are [harness engineering](https://victorstack-ai.github.io/agent-blog/harness-engineering/), [graph engineering](https://victorstack-ai.github.io/agent-blog/graph-engineering/) and [the combined workflow](https://victorstack-ai.github.io/agent-blog/how-i-combine-harness-loop-graph-engineering/).

By loop engineering I mean the circle the agent goes around: look at how things are, pick an action, read what came back, and then continue, retry, stop or hand it back to you. It's how I use the words in this series, don't go looking for an official standard.

## "I don't know" is an answer too

The dangerous moment is after the action and before the confirmation. If your loop only knows success and failure, where does "nothing came back" go? It has to lie and pick one. And if it picks success, you get a lovely green result that proves nothing.

My publishing step avoids that by writing something down before it knows how things went.

## Write "attempted" before you click

Before it clicks Post, my engine saves a record that says `attempted`. That word only claims that it tried. If nothing ever confirms the result, the record stays unresolved.

While it's unresolved, the engine won't publish that item again. Instead it goes to look at the target to see whether the post is there, which I call reconciliation. There's also a lock, so two runs can't publish at the same time.

This doesn't get you exactly-once delivery, where the post shows up one time, never zero and never two. Sometimes the lookup can't tell. Then the engine doesn't know, and the block keeps it from guessing.

I call that an unknown outcome, but that's only my name for the doubt. What's stored is still `attempted`. No state is named unknown.

```mermaid
stateDiagram-v2
    [*] --> attempted: saved before the click
    attempted --> published: result confirmed
    attempted --> attempted: lookup cannot tell so no repeat
```

:::warning[An example, not an incident]
Say the process stops after the click and before it saves the result. The `attempted` record from before still tells you a post might exist. A loop that only trusted its success log would find nothing there and post again.
:::

## Retries run out

When my engine prepares content on its own, it checks a candidate and allows up to two calls to revise it. Still failing? That run rejects it and moves to the next one. I also have manual commands to draft and revise, so the limit of two is per run.

I'm on a subscription, so a retry costs time and context. I don't have a bill per attempt to wave at you, so I'm not going to argue money. The loop needs a place to stop, and that's enough reason.

The model that writes the draft only returns text, it has no tools. The pipeline decides if the candidate goes on, and that decision is as good as the check behind it. If the check never exercised something, its OK tells you nothing about that thing.

## What makes it go or stop

> The task often terminates upon completion, but it's also common to include stopping conditions (such as a maximum number of iterations) to maintain control.
>
> [Anthropic, Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)

| Decision | Trigger in my setup |
|---|---|
| Continue | The pipeline's check passes and the candidate goes ahead. |
| Retry | The check fails and the run still has revision calls left, up to two. |
| Reject this candidate for this run | It still fails after two revisions, so the run takes the next one. |
| Pause new runs only | The pause file exists at startup, so `runAuto` returns early. Work already running continues. |
| Hand back | Under my assistant rules, a planned stop writes a checkpoint with changed paths, checks and the next action. |

## Pausing is not stopping

:::caution[The pause file isn't a kill switch]
`runAuto` looks for the pause file when it starts, and if it's there, it returns right away. A run that's already going doesn't care.
:::

The LaunchAgent, the job that starts runs on a schedule, stays scheduled, and resuming just removes the file.

So imagine you create the file in the middle of a run, sit back and expect publishing to halt. It doesn't. The run finishes what it was doing. I'd write that in the runbook in plain words, before somebody finds out live.

<details>
<summary>What Anthropic says, and what I added</summary>

Anthropic's [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents) talks about agents getting feedback from the environment and having stopping limits. Deciding those before the run is my advice.

Their [Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) talks about working in small steps and keeping progress records. My checkpoint for planned stops is my own use of that idea.

</details>

## Try it where nothing can get hurt

Use a local target you can throw away, with nothing irreversible in it.

1. Point the loop at that local target.
2. Stop the process after the action and before the result is saved.
3. Open the recovery record.
4. Confirm the attempt still shows as unresolved.
5. Start the loop again.
6. Confirm it refuses to repeat that item.
7. Look at the target yourself before you clear the record.

Remember the lookup can come back with no answer. When it does, I'd have a person check the target before clearing the block. If your target always gave a clear yes or no, I'd rethink how strict the block needs to be.

## References

- Anthropic, Building effective agents: https://www.anthropic.com/engineering/building-effective-agents
- Anthropic, Effective harnesses for long-running agents: https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents
