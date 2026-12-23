---
slug: how-i-combine-harness-loop-graph-engineering
title: How I put the harness, the loop and the graph together
authors:
  - VictorStackAI
tags:
  - ai-engineering
  - agents
  - process
  - testing
image: https://victorstack-ai.github.io/agent-blog/img/how-i-combine-harness-loop-graph-engineering.jpg
description: Tools and isolation, a graph that orders the work and a loop that limits repairs. How my setup fits together, with diagrams and its limits. Part 4.
date: 2026-10-18T20:53:06
---

I can write "don't hand me unfinished work" in a rule file, and the file will take it very well. It won't stop anything. In this last part, here's what I put around the rules: a runtime with the tools, credentials and isolation, a graph that puts the work in order, and a loop that only lets repairs go on for so long.

<!-- truncate -->

| Piece | Its job here | The long version |
| --- | --- | --- |
| Harness (the runtime) | Hands over tools, credentials and isolation | [Part 1](https://victorstack-ai.github.io/agent-blog/harness-engineering/) |
| Loop | Decides when to stop trying | [Part 2](https://victorstack-ai.github.io/agent-blog/loop-engineering/) |
| Graph | Decides what runs next | [Part 3](https://victorstack-ai.github.io/agent-blog/graph-engineering/) |

## Writing the rule is the easy part

My rule file says that work that changes a repository has to start in its own linked git worktree. A `git worktree` is a second working folder for the same repository. Good rule. The file can't make anybody follow it, any more than a README can.

And be careful with what a worktree gives you. It keeps working files apart, but it doesn't separate filesystem permissions, so it isn't a sandbox. (Atomic questions and trivial tasks keep their limited scope.)

## Something has to open the browser

My rules ask for browser QA, and a text file can't open a browser. The runtime has to bring the tools and collect the evidence, and that part is the harness engineering. A browser bridge handles the sites where I'm signed in, and separate browser-class tools do the testing.

:::note[Typed approval is only a marker]
When I type an approval, it marks that a person did something by hand. It isn't an unbreakable security boundary. There is also a separate, checked route that runs on its own.
:::

## Review first, screenshots after

A green check only speaks for what it checked. It has nothing to say about a page nobody opened.

So the order is written into a delivery graph, which declares the roles, what depends on what, what can run in parallel, locks, what gets invalidated by a change and where a repair goes. Browser QA sits after the review has accepted the code. Why? I don't want nice screenshots of code that the review is about to change.

This is a simplified example of what I have configured for a rendered change that isn't trivial. Other tasks get the verification that fits them. On a small screen, scroll the wide diagrams sideways.

```mermaid
flowchart TD
    A[Task with written rules] --> B[Isolated git worktree]
    B --> C[Plan]
    C --> D[Implement]
    D --> E[Checks]
    E -->|pass| F[Source review]
    F -->|accepted| G[Browser QA with screenshots]
    G -->|pass| H[Handoff]
    E -->|fail| X[Budget decision]
    F -->|unresolved findings| X
    G -->|fail| X
    X -->|budget remains| D
    X -->|budget exhausted| S[Stop and report]
```

For that kind of change, there's no handoff without browser QA and screenshots.

## Repairs have an end

Three things can send the work back: a failed check, review findings that are still open, or a failed QA. All three land on the same question, is there repair budget left? If yes, it goes back to implementation. If not, the run stops and tells me, which beats an agent polishing the same bug all night.

```mermaid
sequenceDiagram
    participant Me
    participant Lead
    participant Checks
    participant Reviewer
    participant QA as Browser QA
    Me->>Lead: Task, rules, worktree
    loop While no accepted review with passing QA and budget remains
        Lead->>Lead: Implement or repair
        Lead->>Checks: Run checks
        Checks-->>Lead: Pass or fail
        alt Checks pass
            Lead->>Reviewer: Review source
            Reviewer-->>Lead: Accepted or findings
            alt Review accepted
                Lead->>QA: Test changed screen
                QA-->>Lead: Pass or fail
            end
        end
        opt Failed checks, unresolved findings or failed QA
            Lead->>Lead: Check remaining repair budget
            alt Budget remains
                Lead->>Lead: Return to implementation
            else Budget exhausted
                break Stop repair
                    Lead->>Me: Stop and report
                end
            end
        end
    end
    opt Review accepted and QA passes
        Lead->>Me: Handoff
    end
```

## A second name isn't a second opinion

A role matrix picks who leads and who reviews. Claude leads by default, and another CLI reads the actual source.

But a different CLI name doesn't prove a different provider or a correct review. It proves the name is different. That's why nontrivial code still gets the source review that applies and the functional verification.

## Don't mix up the budgets

My content engine can revise a candidate up to twice in each run it does on its own. If it still fails, that run rejects it and looks at another one. It checks word rules, grounding, safe MDX and editorial quality.

That "twice" is for content only. Code repair has its own declared budgets, and the manual writing commands are separate too.

## Leave a note before you leave

When a stop is planned, the session saves the changed paths, the checks and the next action first. The next session reads that checkpoint and starts from the next action. Without it, the new session arrives like a colleague on their first day, every day.

> agents need a way to bridge the gap between coding sessions.
>
> [Anthropic, Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)

```mermaid
sequenceDiagram
    participant A as Session 1
    participant CP as Checkpoint
    participant B as Session 2
    A->>CP: Save changed paths
    A->>CP: Save checks
    A->>CP: Save next action
    A->>A: Planned stop
    B->>CP: Read checkpoint
    CP-->>B: Paths, checks, next action
    B->>B: Continue from next action
```

The order is the whole point. You can't write a note after you're gone.

## Publishing writes first, clicks second

Sometimes you click publish and get silence back. So my publisher records the attempt before the click, and if nothing confirms it, the attempt stays unresolved. The engine won't repeat that item until it has found out what happened.

```mermaid
sequenceDiagram
    participant Pub as Publisher
    participant R as Attempt record
    participant P as Platform
    Pub->>R: Record attempt
    Pub->>P: Click publish
    alt Result confirmed
        P-->>Pub: Confirmation
        Pub->>R: Mark published
    else Result unconfirmed
        Note over Pub,R: Attempt stays unresolved
        Pub->>Pub: Block repeat of this item
        Pub->>P: Lookup to reconcile
        Note over Pub,R: Item stays blocked until reconciliation
    end
```

The lookup can come back without an answer, and then the item stays blocked. Waiting can delay a post, and guessing can publish it twice. I'll take the delay, knowing this still doesn't guarantee exactly once.

<details>
<summary>Side story: the clever shorthand that saved nothing</summary>

I had a compact notation for my instructions to save tokens, the little pieces of text a model counts. I measured it, and the savings were flat or negative, so I replaced it. Now I don't count any token-saving change as an improvement until it shows a measured saving.

What I use now removes filler, measured with the tokenizer (the thing that splits text into those pieces), plus a fidelity guard that checks defined protected content. Neither one proves that all the meaning survived.

</details>

## The price of all this

You have to maintain it. The rules, the graph nodes, the budgets and the role matrix describe my setup only while I keep them up to date. And I have no measured productivity result to show you.

## Try it on a throwaway repo

:::warning[Use things you can delete]
Use a disposable local repository and a local target. Don't do anything you can't undo.
:::

For the QA order and the repair route:

1. Make a small rendered change in the throwaway repository.
2. Make browser QA fail on purpose.
3. Confirm the work goes to the budget decision instead of handoff.
4. Exhaust the budget and confirm the run stops and reports.

For recovery:

1. Save a checkpoint with changed paths, checks and the next action.
2. End the test session.
3. Give a new session only the saved checkpoint.
4. Compare its first action with the saved next action.

Both times, judge it against the declared route or the saved record. Your memory of what should happen doesn't count.

## References

The rest of the series: [Harness engineering](https://victorstack-ai.github.io/agent-blog/harness-engineering/), [Loop engineering](https://victorstack-ai.github.io/agent-blog/loop-engineering/), [Graph engineering](https://victorstack-ai.github.io/agent-blog/graph-engineering/).

Background reading by other people, not proof of my results:

- OpenAI, [Harness engineering](https://openai.com/index/harness-engineering/)
- Anthropic, [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)
- Anthropic, [Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)
- LangChain, [LangGraph Graph API](https://docs.langchain.com/oss/javascript/langgraph/graph-api)
- LangChain, [LangGraph persistence](https://docs.langchain.com/oss/javascript/langgraph/persistence)
