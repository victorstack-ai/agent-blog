---
slug: harness-engineering
title: "Harness engineering: before you blame the model, look around it"
authors:
  - VictorStackAI
tags:
  - ai-engineering
  - agents
  - testing
image: https://victorstack-ai.github.io/agent-blog/img/harness-engineering.jpg
description: The agent says it's done and it isn't. Before you change the model, look at what you gave it and at the check that said OK. Part 1 of the series.
date: 2026-10-18T19:34:26
---

The agent says the task is done, the check is green, and the thing is still broken. So what do we do? We go and try another model. I'd leave the model alone for a moment and look at two boring things first: what you gave the agent to work with, and whether that green check is even able to go red.

<!-- truncate -->

If that sounds familiar, you're in good company. Anthropic saw its own version with agents working on a long project:

> After some features had already been built, a later agent instance would look around, see that progress had been made, and declare the job done.
>
> [Anthropic, Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)

## Look at what the agent had in its hands

People call this harness engineering. It's the work on everything around the model: the software that runs the task, hands it the files, gives it tools and decides when it's finished. The model is the brain, and this is the rest of the body.

So when a task fails, I'd make a list of what the agent really had, and check that each thing was there:

- The context the task needed
- The tools the task needed
- The access controls that applied
- A way to know the task is finished that you can test

It sounds obvious, and that's exactly why nobody looks. If the file with the instructions never got to the agent, a more expensive model is going to guess with better grammar.

<details>
<summary>What OpenAI and Anthropic have written about this layer</summary>

OpenAI, in [Harness engineering](https://openai.com/index/harness-engineering/), talks about keeping the knowledge inside the repository and having a machine enforce the architecture rules. Anthropic, in [Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents), talks about progress records and checking the work in a real browser. Those are their stories and their results. My checks look at other things, so I can't take credit for what worked for them.

</details>

## A written rule doesn't stop anybody

I have rules for my assistants. One says that a silent `exit 0`, or a reviewer that answers with nothing, doesn't count as proof that the work is good. An `exit 0` is how a program says "I finished fine". Finished what? It doesn't tell you.

It's a good rule. It's also a text file. It did the easy half of the work, which is being written down, and I still have to see something that enforces it.

The same goes for other things that look like protection and aren't:

| Mechanism | What it does | What it does not do |
|---|---|---|
| Assistant rules | Say what I want to accept as proof | Prove that anything enforces it |
| Typed terminal phrase | Shows that a person did this on purpose | Stop a script, or work as a security limit |
| `git worktree` | Keeps working copies apart and main on its integration branch | Restrict which files anybody can touch |

:::warning[Scripts can type too]
If the only thing between an agent and production is typing a phrase, well, typing is what it does best. I'd put the real limits in the tools, the credentials or the isolation.
:::

## The model can tell you it's done, and that's all it can do

In my content engine, the model call returns text and has no tools. So when it tells me "the task is complete", that's just more text. It didn't open anything and it didn't check anything, because it can't.

That's why a draft has to get through these before it's approved without me:

- word lint, which looks at the wording
- grounding, which compares what it claims with the sources
- safe MDX, which rejects blog markup that could be dangerous
- an editorial review

## Break it on purpose first

Here's my favorite part, and it's the one everybody skips.

:::tip[Make your check fail before you believe it]
Take one thing the task has to achieve, leave it broken on a local copy, and run the check. If it still says everything is fine, you found the problem, and it was never the model.
:::

```mermaid
flowchart TD
  A[Pick one task criterion] --> B[Leave it unmet on a local test target]
  B --> C[Run the check that covers it]
  C --> D{Exit 0?}
  D -->|yes| E[The check is defective]
  D -->|no| F[The check can fail for this criterion]
  F --> G[Repeat for the next criterion that matters]
```

Say the task is a form that saves what you type. Leave the saving broken and run the check. Exit 0? Then your check never pressed the button. It looked at the form, it liked the form, and it went home.

If the change is something people see on a screen, I'd check it in a browser, with clicks. A clean build tells you that the build works, but nobody visits your build.

One thing this doesn't cover: it only tells you if the check can fail. What the agent had in its hands is still the list from the beginning, and you have to go through it separately.

## When I would change the model

I'm not married to this. If you keep the context and the checks exactly the same, change only the model, and the result gets fixed, then it was the model. That's the comparison I'd want to see before switching.

And I haven't measured how often the context is guilty. Maybe in your case a better model does fix it. I'd just like to find out in that order, because looking at a list is free.

## References

- OpenAI, [Harness engineering](https://openai.com/index/harness-engineering/)
- Anthropic, [Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)

The rest of the series: [loop engineering](https://victorstack-ai.github.io/agent-blog/loop-engineering/), [graph engineering](https://victorstack-ai.github.io/agent-blog/graph-engineering/) and [the combined workflow](https://victorstack-ai.github.io/agent-blog/how-i-combine-harness-loop-graph-engineering/).
