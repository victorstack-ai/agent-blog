---
slug: build-drupal-cms-2-ai-agent-poc
title: "My Drupal agent could write a post but not fix its typo"
authors: [VictorStackAI]
tags: [agents, ai-engineering, drupal, build]
image: https://victorstack-ai.github.io/agent-blog/img/vs-social-card.png
description: "Five new actions for a Drupal JSON:API agent, retries in the HTTP client for 502 and 503 during deploys, and what 24 mocked tests do and don't prove."
date: 2026-02-06T18:07:00
---
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

The first version of this Drupal agent could list your content types and articles, create a node and create a taxonomy term. Lovely. Then you spot a typo in the thing it just created, and the agent can't touch it. A content assistant has to update and delete, see users and terms, upload files, and not fall over when the network hiccups. So I added those, and I put the retry logic in one place, the HTTP client.

<!-- truncate -->

The five new actions and the retries arrived in [commit 91129228](https://github.com/victorstack-ai/drupal-cms-2-ai-agent-poc/commit/91129228) on February 28, 2026, which is what the code below comes from.

The README says why this lives outside Drupal instead of being another module:

> "it solves a different problem: an outside agent that plans tasks and executes JSON:API actions from outside the Drupal runtime, treating Drupal purely as a headless content back-end."
>
> - [drupal-cms-2-ai-agent-poc README](https://github.com/victorstack-ai/drupal-cms-2-ai-agent-poc/blob/main/README.md)

## Four old actions, five new ones

All of them go through one client that talks JSON:API, which is Drupal's standard RESTful interface, the door other programs use to work with your content.

| New action | What it does |
|---|---|
| `updateNode` | Sends a PATCH request to change existing content |
| `deleteNode` | Sends a DELETE request to remove content |
| `listUsers` | Asks the JSON:API users endpoint |
| `listTaxonomyTerms` | Lists the terms of a vocabulary |
| `uploadMedia` | Posts a binary file to a file field on a content type |

The planner asks OpenAI for a list of steps, each one naming a tool (a function the model is allowed to use), and the agent runs them in order. With no API key, a small keyword matcher does the planning instead.

```mermaid
sequenceDiagram
    participant You
    participant Agent
    participant Planner
    participant Client as Drupal client
    participant Drupal as Drupal JSON API

    You->>Agent: create draft article
    Agent->>Planner: plan this goal
    Planner-->>Agent: list of steps
    Agent->>Client: createNode
    Client->>Drupal: POST /jsonapi/node/article
    Drupal-->>Client: response
    Client-->>Agent: parsed JSON
    Agent-->>You: goal and results printed as JSON
```

<Tabs>
<TabItem value="actions" label="All 9 Actions" default>

```javascript title="src/actions.js, complete"
export function createDrupalTools(client) {
  return {
    async listContentTypes() {
      const entry = await client.getEntryPoint();
      const links = entry?.links || {};
      return Object.keys(links)
        .filter((key) => key.startsWith('node--'))
        .map((key) => key.replace('node--', ''))
        .sort();
    },

    async listNodes(type) {
      return client.listNodes(type);
    },

    async createNode(type, attributes) {
      return client.createNode(type, attributes);
    },

    async updateNode(type, id, attributes) {
      return client.updateNode(type, id, attributes);
    },

    async deleteNode(type, id) {
      return client.deleteNode(type, id);
    },

    async listUsers() {
      return client.listUsers();
    },

    async listTaxonomyTerms(vocabulary) {
      return client.listTaxonomyTerms(vocabulary);
    },

    async createTaxonomyTerm(vocabulary, attributes) {
      return client.createTaxonomyTerm(vocabulary, attributes);
    },

    async uploadMedia(entityType, fieldName, fileData, fileName) {
      return client.uploadMedia(entityType, fieldName, fileData, fileName);
    }
  };
}
```

</TabItem>
<TabItem value="retry" label="Retry Logic">

```javascript title="src/drupalClient.js, the retry loop, comments removed"
for (let attempt = 0; attempt <= maxRetries; attempt++) {
  try {
    const response = await fetchImpl(url, fetchOptions);

    const text = await response.text();
    const data = text ? JSON.parse(text) : null;

    if (!response.ok) {
      const detail = data?.errors?.[0]?.detail || text || response.statusText;
      const err = new Error(`Drupal API ${response.status} ${response.statusText}: ${detail}`);
      err.statusCode = response.status;

      if (attempt < maxRetries && isRetryable(null, response)) {
        lastError = err;
        await sleep(retryDelayMs * Math.pow(2, attempt));
        continue;
      }

      throw err;
    }

    return data;
  } catch (error) {
    if (error.statusCode) {
      throw error;
    }

    lastError = error;

    if (attempt < maxRetries && isRetryable(error, null)) {
      await sleep(retryDelayMs * Math.pow(2, attempt));
      continue;
    }

    throw error;
  }
}
```

</TabItem>
</Tabs>

Sources: [actions.js](https://github.com/victorstack-ai/drupal-cms-2-ai-agent-poc/blob/main/src/actions.js) and [drupalClient.js](https://github.com/victorstack-ai/drupal-cms-2-ai-agent-poc/blob/main/src/drupalClient.js).

:::warning[The offline planner guesses]
Without an OpenAI key, "update article" with no `title:` in your sentence renames the article to "Draft from agent". With no `id:`, it sends `unknown`. Write both.
:::

## Drupal is deploying, try again in a second

A Drupal site behind a reverse proxy or a CDN returns 502 and 503 while it deploys or rebuilds cache. Those errors pass. An agent that gives up at the first one works great on a site that never deploys.

So the client waits and tries again, 3 times by default, after 500 ms, 1 s and 2 s (that's exponential backoff: the wait doubles). It does that for these:

| Trigger | What gets retried |
|---|---|
| HTTP status | 408, 429, 500, 502, 503, 504 |
| No HTTP status on the error | Any of them: DNS failure, connection reset, and also a response body that isn't JSON |

That last one is wider than it sounds. The body is parsed before the status is checked, so an HTML error page counts, whatever status came with it.

```mermaid
flowchart TD
    A[Action calls Drupal client] --> B[Send request]
    B --> C{Readable JSON and OK status?}
    C -->|Yes| D[Return the data]
    C -->|No| E{Listed status or no status at all?}
    E -->|No| F[Throw the error]
    E -->|Yes| G{Retries left?}
    G -->|No| F
    G -->|Yes| H[Wait, then double the delay]
    H --> B
```

:::caution[A retried POST can create the same node twice]
The client retries every method the same way, including the POST in `createNode`, `createTaxonomyTerm` and `uploadMedia`. If a 504 or a connection reset arrives after Drupal already saved, the retry can create a second copy. I wouldn't trust retries on writes without a duplicate check.
:::

:::tip[Keep the retry in one place]
Every action uses the same client, so you define the error handling once. Keep it there, and check each write for duplicate risk.
:::

## 24 tests, zero real Drupal sites

There are 24 tests in 4 files, run with Mocha, Chai and nock. All of them work against fake responses, so what they prove is that the agent gets along with its mocks. That's fine for wiring. It tells you nothing about a real proxy during a real deploy, which is the reason the retry exists. My next step would be one run against a real Drupal site while it rebuilds cache.

| Test file | What it checks |
|---|---|
| `drupalClient.test.js` | Create, update, delete, users, terms, errors and retries |
| `actions.test.js` | Content types, update, delete, users, terms |
| `agent.test.js` | Running planned steps with fake tools |
| `openAiPlanner.test.js` | Fallback without a key, accepted and rejected tool names |

Notice what's missing: `uploadMedia` only shows up as a name the planner accepts. No test uploads anything.

<details>
<summary>What else is in the repo</summary>

- `.env.example` with `DRUPAL_BASE_URL`, `DRUPAL_TOKEN`, `OPENAI_API_KEY` and `OPENAI_MODEL`.
- An MIT `LICENSE`.
- A README with an ASCII diagram of the flow and command line examples for listing, creating, updating and deleting.

</details>

## Before you add action number ten

- [ ] The new action calls the shared Drupal client and makes no HTTP calls of its own.
- [ ] Its name is in `ALLOWED_TOOLS` and in the planner prompt in `openAiPlanner.js`.
- [ ] The retryable statuses still match the list in `drupalClient.js`.
- [ ] It has its own assertions, and if it writes, you thought about duplicates.
- [ ] `.env.example` lists every variable the agent reads.

## References

- [View Code](https://github.com/victorstack-ai/drupal-cms-2-ai-agent-poc)
