---
slug: agentic-ai-without-vibe-coding
title: "Your AI agent works in the demo. Now write a test"
authors: [VictorStackAI]
description: "Change the prompt, run it, looks good, ship it. That's vibe coding, and it breaks in production. This is how I build an agent with tests first."
tags: [ai-engineering, agents, testing, python]
image: https://victorstack-ai.github.io/agent-blog/img/vs-social-card.png
date: 2026-02-21T10:00:00
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

You change the prompt, you run the agent, the answer looks good, you ship it. That's vibe coding, and the whole quality process is you, looking at a screen and nodding. I build agents like any other software: the code in separate pieces, a fake model that always gives the same answer for the tests, and the tests written before the logic. It's less exciting, and it still works when you're not there to nod.

<!-- truncate -->

<details>
<summary>The short version</summary>

- Keep the agent's logic, the call to the model and the configuration in separate modules.
- In unit tests, fake the model. They should never make a real API call.
- Version your prompts, keep model names and keys in config, and test what happens when something fails.
- Connect the real services only after the tests pass with the fake ones.

</details>

## The demo always works

It's very easy to fall into this. With a few lines of code and a large language model (LLM) behind, you already have something that looks impressive. You tweak it, run it, watch it, and tweak it again. It's addictive, I get it.

The problem is what you're building meanwhile. There's no clear structure, and the only check is your intuition plus whatever you happened to try.

:::info[You know how this movie goes]
The first prototype is fast and everybody loves it. Then it breaks in production, because nobody wrote tests, nobody versioned the prompts, and nobody knows what the agent does when a user writes something strange. If that sounds like your agent, start with one test for the strange input.
:::

You can recognize it by these:

| What you see | What it does to you |
|---|---|
| Everything in one script | The logic, the prompts and the API calls are tangled, so you can't touch one without the others |
| No tests | To check it, you run it and look at the output |
| Fragile prompts | They're magic strings, with no versions and nobody evaluating them |
| Hidden risks | No limits, and no idea what happens with unexpected input or when the model changes |

You tested the inputs you thought of. Users are very good at thinking of other ones. A test file runs all of them again on every change, the strange ones too, and it doesn't get bored. Without it the agent breaks easily, only its author can maintain it, and I wouldn't trust it in production.

## The boring order

First the tests and the fakes, then the logic. The real services come in when the tests already pass, and before you deploy you test the whole thing from end to end.

```mermaid
flowchart TD
    A[Define Requirements] --> B[Create Modular Structure]
    B --> C[Write Unit Tests]
    C --> D[Mock Dependencies]
    D --> E[Develop Core Logic]
    E --> F{Tests Pass?}
    F -->|Yes| G[Integrate Real Services]
    F -->|No| E
    G --> H[End-to-End Testing]
    H --> I[Deploy and Monitor]
```

The fake is called a mock. It takes the place of the real thing, gives the answer you told it to give, and remembers how your code called it. So the test can check both: what your agent asked, and what it did with the answer.

<Tabs>
<TabItem value="project" label="Project Structure">

Each thing lives in its own file. The agent's logic is in `agent.py`, a fake model is in `llm_service.py`, and the tests are in `tests/`. The repo also has `real_llm_service.py`, which calls a real model, and you change one import to use it:

```text title="structured-agent-example/" showLineNumbers
structured-agent-example/
├── pyproject.toml      # Project definition and dependencies
├── README.md
├── src/
│   └── structured_agent_example/
│       ├── __init__.py
│       ├── agent.py        # Core agent logic
│       └── llm_service.py  # Mocked external service
└── tests/
    └── test_agent.py     # Unit tests for the agent
```

</TabItem>
<TabItem value="test" label="A Sample Test">

This agent reads a text and says if the feeling in it is positive. The test uses Python's `unittest.mock`, so there's no real model involved. It's one method of the test class, and I left out the imports and the class around it:

```python title="tests/test_agent.py" showLineNumbers
@patch('structured_agent_example.llm_service.get_sentiment')
def test_run_positive_sentiment(self, mock_get_sentiment):
    """Tests the agent's run method with a mock."""
    # Configure the mock to return a specific value
    mock_get_sentiment.return_value = "positive"

    agent = SentimentAgent({"model_name": "test-model-v1"})
    text = "This is a great product, I love it!"
    # highlight-next-line
    result = agent.run(text)

    # Assert that our mock was called correctly
    mock_get_sentiment.assert_called_once_with(text, model="test-model-v1")

    # Assert that the agent processed the result correctly
    self.assertEqual(result["status"], "success")
    self.assertEqual(result["sentiment"], "positive")
```

</TabItem>
</Tabs>

<details>
<summary>That test, line by line</summary>

`@patch` replaces `get_sentiment`, so this test can't reach the API even if it wants to. `assert_called_once_with` checks what the agent sent: the text and the name of the model. The two `assertEqual` lines check that the agent took the answer and built the right result with it.

</details>

You'll notice we told the model to say "positive", so of course it said "positive". That's on purpose. Here I want to know if my own code works, and if the model is any good at reading feelings is another test.

## The same agent, built both ways

| Part | Vibe coding | With some engineering |
|---|---|---|
| Structure | One script | Separate modules |
| Testing | You look at the output | Unit and integration tests that run by themselves |
| Dependencies | API calls all over the code | Services you can replace with a mock |
| Prompts | Magic strings in the code | Versioned, evaluated, configurable |
| Configuration | Env vars spread around the code | Versioned config files, with the keys coming from the environment |
| When it fails | Hope it works | Error paths that somebody wrote |
| Who can maintain it | The author | Any engineer |

"Hope it works" is very popular, and I understand why: you don't have to configure anything. But write down what happens when the API doesn't answer, and test it, even in a small script. In my example repo I left it as a promise in the README:

> Errors are caught and returned as structured responses, never as unhandled exceptions.

From the README of [`structured-agent-example`](https://github.com/victorstack-ai/structured-agent-example)

And there's a test that makes the mock fail with "API connection failed", to check that the promise is true.

And don't leave the tests for later. If you bolt them onto a vibe-coded script at the end, you spend more effort and you still get little reliability. This is how I picture it:

```mermaid
quadrantChart
    title Vibe Coding vs Engineering: Effort vs Reliability
    x-axis Low Effort --> High Effort
    y-axis Low Reliability --> High Reliability
    Vibe Coding Demo: [0.15, 0.3]
    Vibe Coding Production: [0.2, 0.1]
    Engineering Demo: [0.4, 0.6]
    Engineering Production: [0.6, 0.9]
    Vibe with Tests Bolted On: [0.5, 0.35]
```

I placed those points by hand to show the idea. They're not measured results.

:::caution[It looks like extra work until 2 AM]
Imagine you're debugging the agent in production at 2 AM. You discover that the prompt changed three times, nobody updated the mock, and the code that handles errors was never tested by anyone. Do the structure at the beginning and it pays for itself in the first incident.
:::

## Four habits, and none is about AI

You could do this with any program. In my example the whole agent is one file of 38 lines, and it still has its logic apart from the model and tests with a mock, so size is not an excuse.

1. **Separate the pieces.** The agent's logic goes in one place, the services that call an external API like the LLM in another, and the configuration in another. You should be able to test each one alone.

2. **Write the test first.** This is test-driven development, TDD for friends. When you write what the agent should do before the code, you have to decide what happens with the weird cases, and it's better to decide that now than during an incident.

3. **Fake what's outside.** Unit tests should never make real API calls. The mock always gives the same answer, so the tests are fast, they don't change their mind, and they're free.

4. **Take the settings out of the code.** Model names, keys and prompts written directly in the code are going to bite you. Put the model names and the prompts in versioned config files, like YAML. The API keys load from the environment, for example from a .env file that stays out of version control.

## Before you ship the agent

There's a nice trick for the third box: turn off the network and run the unit tests. If one passes with internet and fails without it, that test was calling a real service.

- [ ] The agent's logic, the LLM service and the configuration are in separate modules.
- [ ] The tests that say what it should do were written before the logic.
- [ ] No unit test makes a real API call.
- [ ] Prompts are versioned and evaluated.
- [ ] Model names and prompts are in versioned config files, and API keys load from the environment.
- [ ] There are tests for the errors and for unexpected input.
- [ ] Real services got connected after the tests passed, then came the end-to-end tests, and then the deploy, with monitoring.

## References

- [View Code: `structured-agent-example` on GitHub](https://github.com/victorstack-ai/structured-agent-example)
