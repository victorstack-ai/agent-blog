---
slug: graph-engineering
title: "Graph engineering: draw the route before the agent invents one"
authors:
  - VictorStackAI
tags:
  - ai-engineering
  - agents
  - architecture
  - release-engineering
image: https://victorstack-ai.github.io/agent-blog/img/graph-engineering.jpg
description: If you know the order of the steps, write it down. The drawing picks what runs next, and it still can't tell you the draft is any good. Part 3.
date: 2026-10-18T19:34:53
---

If you already know the order things must happen in, why let the model figure it out again every time? I write the order down and let the model work inside one step at a time. That settles what runs next. It doesn't settle whether the draft is any good, and people tend to mix up those two.

<!-- truncate -->

## A map with boxes and arrows

Graph engineering is my working name for deciding the control flow of a workflow. It isn't an official discipline, and it has nothing to do with knowledge graphs.

Think of a board game: there are squares, arrows between them and rules for which arrow you take. These are the words, with what they mean:

| Term | Plain meaning |
| --- | --- |
| State | The data a run carries from step to step. |
| Node | One step that reads and updates the state. |
| Edge | The link that says which step runs next. |
| Conditional edge | An edge chosen by a condition, such as a checker's verdict. |
| Dependency | A step that may run only after another step succeeded. |
| Routing | The choice of which edge to follow. |

This is part 3 of a series, with [harness engineering](https://victorstack-ai.github.io/agent-blog/harness-engineering/) and [loop engineering](https://victorstack-ai.github.io/agent-blog/loop-engineering/). If you know [LangGraph Graph API](https://docs.langchain.com/oss/javascript/langgraph/graph-api), it describes nodes that act on state, joined by fixed and conditional edges. My content engine does its state flow in TypeScript and doesn't need LangGraph for it.

> In short: nodes do the work; edges decide what runs next.
>
> [LangChain, LangGraph Graph API](https://docs.langchain.com/oss/javascript/langgraph/graph-api)

## Where a draft can end up

In my engine, ideas from feeds go through `scan`, `ideas` and `brief`. When I write the brief myself, it skips the first two. The model that writes has no tools, it just returns the draft or the revision.

The part worth drawing is the check, because a draft can only leave it in certain ways.

```mermaid
flowchart TD
  Draft[draft text] --> Check[check]
  Check -->|pass| Approval[approval]
  Check -->|fail, revision budget remains| Revise[revise]
  Revise --> Check
  Check -->|fail, budget exhausted| Rejection[rejection]
```

Each run has a budget of revisions, so a draft that keeps failing gets rejected instead of going around forever.

Notice what decides the route: the checker's verdict and how much budget is left. Nobody in that drawing knows if the text is good writing. If the checker lets a weak draft through, the arrows carry it happily to approval. So test the checker before you thank the graph for your quality.

## You approve this exact text

The engine stores a hash of the blog and LinkedIn text that was checked and approved. A hash is a short fingerprint of the exact content, and `stageOf` compares the stored one with the fingerprint of what's there now.

Say you fix one word in an approved post. The fingerprint changes, the old approval no longer covers it, the post counts as drafted again and the publish path refuses it. Nothing watches the file while you save; `stageOf` works out the stage when it compares.

The hash is very strict and a bit dumb. It knows you changed something. It has no idea if you made it better.

## Once it's out, the graph can't see it

Publishing writes the blog, checks that the live page and cover are there, and only then posts to LinkedIn with the blog link in the first comment. If the live check fails, the run leaves a blog-only result to recover later.

```mermaid
flowchart TD
  W[Write blog] --> V{Live page and cover verified?}
  V -->|yes| L[Post LinkedIn, link in first comment]
  V -->|no| B[Blog-only result for recovery]
```

The LinkedIn post happens out in the world, where my engine doesn't own anything. Programmers call that an external side effect. Imagine the run stops after sending the share and before writing down the confirmation. Did it reach LinkedIn? The state in the graph can't tell you.

:::warning[Look before you repeat]
If a LinkedIn attempt is unconfirmed, reconcile it (find out what happened on LinkedIn) before you try again.
:::

An arrow says what comes next. It doesn't say the process is allowed to run it, or that something outside already happened. My engine covers that with attempt records, locking and reconciliation, again with no LangGraph.

<details>
<summary>How LangGraph saves where it was</summary>

[LangGraph Persistence](https://docs.langchain.com/oss/javascript/langgraph/persistence) talks about checkpoints and state kept per thread. My publishing path goes one step after another, so I have no parallel branches to join back.

</details>

## A different graph for code

My assistant setup is separate from the content engine. It has a role matrix (who does what) and a delivery graph. Claude leads by default, another CLI reviews the actual source, and browser QA checks rendered changes that aren't trivial.

Don't get too comfortable with two names in that matrix. Two CLI names don't prove two providers, or a good review. I'd read what the reviewer found and compare it with the code.

## If a step fails, the next one waits

That's my advice in one line: hold the step that depends on the failed one, report it, and recover from what you recorded. It's why LinkedIn waits for a page that passed its check.

It does make things more rigid, and every branch you draw is a branch you have to maintain. If you're exploring and you don't know the order yet, you may need less of this. Drawing it too early can turn a guess into a rule.

## Test it at home

:::tip[Keep it local]
Use a local test target for these, with no real public posts.
:::

| Test setup | Expected result |
| --- | --- |
| Approved draft with one byte changed | The publisher refuses the changed bytes. |
| Live-page verification fails | The run returns blog-only for recovery. |
| Existing share attempt is unconfirmed | The repeat share is held until the attempt is reconciled. |

## References

- [LangGraph Graph API](https://docs.langchain.com/oss/javascript/langgraph/graph-api): nodes acting on state, fixed and conditional edges.
- [LangGraph Persistence](https://docs.langchain.com/oss/javascript/langgraph/persistence): checkpoints and thread-specific state.
- Series: [harness engineering](https://victorstack-ai.github.io/agent-blog/harness-engineering/), [loop engineering](https://victorstack-ai.github.io/agent-blog/loop-engineering/), [the combined workflow](https://victorstack-ai.github.io/agent-blog/how-i-combine-harness-loop-graph-engineering/).
