---
slug: 2026-10-13-an-ai-code-reviewer-should-work-like-a-qa-engineer
title: Your AI reviewer should open the page, like a QA engineer
authors:
  - VictorStackAI
tags:
  - ai-engineering
  - testing
  - review
image: https://victorstack-ai.github.io/agent-blog/img/2026-10-13-an-ai-code-reviewer-should-work-like-a-qa-engineer.jpg
description: An AI review passed a page with no hover states, wrong colors and lag. I want the reviewer checking the screen against the mockup, so I set up the steps.
date: 2026-10-13T00:50:35
---

An automated AI review said yes to front-end work that was missing interactions, had no hover states (the little change you see when the mouse sits on something), used colors that weren't the design's and lagged. I think we have the LLM (large language model) reviewer backwards. It should work like a QA engineer, with the design open, checking the page that got built. So I set up a front-end testing procedure that validates the work from the mockup, step by step.

<!-- truncate -->

## The page was wrong and the review was happy

I use Claude and Codex across different jobs. You can hand them a design as Figma, HTML, a PDF or plain images, and they still don't handle the development and the QA well. They don't do it the way a person would.

In the work I reviewed, the interactions weren't implemented. There were no hover states. Some elements had colors that didn't match the design, and the page was laggy. That's not a subtle list. You'd see all of it in the first minute with the design next to the page, and the review never looked.

It did pass, though. The check was green, which I guess is a color the design didn't get to choose.

## Reading the code doesn't show you the screen

The mockup is the design file your page has to match. If you only read the code, you don't find out whether the page on screen behaves and looks like it.

Say the reviewer reads the code for a button and approves it. Does the button change color when you hover over it? Is it the right color at all? The reading doesn't tell you. The page does, when you put it beside the mockup.

So each thing I found needs a step that happens on the screen:

| What was broken | Where you see it | Step that checks it |
|---|---|---|
| Interactions not implemented | Using the page | Actions, buttons |
| No hover states | Pointer over each element | Hovers |
| Colors didn't match the design | Page next to the mockup | Colors |
| Page was laggy | Using the page | A lag check I'm proposing, below |

## Five steps from the mockup

The procedure goes through actions, hovers, buttons, fonts and colors, in that order, against whatever form the design came in. The design is your test plan.

```mermaid
flowchart TD
  A[Design in Figma, HTML, PDF or images] --> B[Actions]
  B --> C[Hovers]
  C --> D[Buttons]
  D --> E[Fonts]
  E --> F[Colors]
  F --> G[Any mismatch goes back to the build]
```

The last box is my own proposal: if something doesn't match, it goes back to be built again. It doesn't get a note and a pass.

> The design is your test plan.

## Lag needs its own step

Notice that none of the five steps catches a slow page. And a reviewer that only reads code never sits there waiting for a click to do something, so lag is the thing it's least likely to notice.

:::warning[Add a lag check]
I'd add it after colors, because this page was laggy and the review passed it anyway. Use the page like a person would, and fail it if it lags. It costs time on every page you review, and in exchange a laggy page stops getting through.
:::

## When I'd let the bot do it alone

<details>
<summary>No, I'm not quitting the AI tools</summary>

I keep using them. I just want the reviewer to prove more before a page passes.

</details>

If an automated reviewer opens the rendered page, compares it with the mockup and catches everything in that table, it can own those steps. Until then, I'd put a person on it, with a name, who goes through the five steps and signs off.

## Try it on the last page your AI approved

It takes one page, and it tells you whether your review has the same hole.

- [ ] Open the last page an AI review approved, with its design next to it.
- [ ] Trigger every action the design shows.
- [ ] Hover over each element that has a hover state in the design.
- [ ] Click every button.
- [ ] Compare fonts and element colors to the mockup.
- [ ] Use the page and note whether it's laggy.
- [ ] Send any mismatch back to the build before you count the review as passed.
