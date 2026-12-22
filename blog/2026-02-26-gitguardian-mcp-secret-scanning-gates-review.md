---
slug: 2026-02-26-gitguardian-mcp-secret-scanning-gates-review
title: "GitGuardian MCP: if an agent opens the PR, the scan must block"
authors: [VictorStackAI]
tags: [devops, security, agents, ci-cd, review]
image: https://victorstack-ai.github.io/agent-blog/img/vs-social-card.png
description: "A secret scanner that only warns will watch your API key get merged. How I'd set up ggshield so it blocks, and what to do when it's wrong."
date: 2026-02-26T11:10:00
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

Your AI agent opens a pull request with an API key inside. The scanner sees it, reports it correctly, and the pull request gets merged anyway. Now you have a leaked key and excellent documentation of the moment it happened. I reviewed the GitGuardian MCP integration pattern (MCP, the Model Context Protocol, is a standard way for an agent to use external tools) and tested it against pull requests made by agents. If you're shipping code that AI helped to write, I'd put this in now, and I'd make it block the merge.

<!-- truncate -->

## The scanner that only gives opinions

You can have the scanner installed in advisory mode, which means it reports what it finds and never stops anything. It gives you the feeling of security, and what you really have is a log file.

With agents it gets worse, because they produce a lot of code and it often gets less review than the code a person wrote.

Say an agent commits a config file with a key in it. The local hook, the little check that runs on your machine at every commit, never ran. In CI, the server that checks each change, the scan is optional. So the scan can do its job perfectly, find the key, and the merge still goes through.

There are four ways for that key to get through:

| What goes wrong | Why |
|---|---|
| The scan only runs on your machine | The agent can skip local hooks |
| The CI job is optional | Nobody made it required for the merge |
| Exceptions get approved in the chat | There's no record and no policy behind it |
| The scanner reports and doesn't block | The key gets to the protected branch anyway |

:::info[Two changes cover all four]
Make the scan a required status check, which is a check that must pass before the branch accepts the merge. And take the exceptions out of the chat and into a written policy with a log, because "I think somebody said it was fine" is hard to audit.
:::

## Two places to run `ggshield`

`ggshield` is the scanner from GitGuardian. You run it in CI, and that's the one that protects you. You also run it on your machine, so you find out early and the CI turns red less often. GitGuardian's own documentation asks you for the part everybody forgets:

> Be sure to add GitGuardian scan to your required status checks in your repository settings to stop pull requests with security issues from being merged.

GitGuardian, [GitHub Actions integration](https://docs.gitguardian.com/ggshield-docs/integrations/cicd-integrations/github-actions)

:::warning[Did you copy the old workflow from here?]
Corrected on December 22, 2026. The first version didn't have `fetch-depth: 0` or the `GITHUB_` variables that the GitGuardian template uses, so it could miss commits. Replace it with the one below.
:::

<Tabs>
<TabItem value="ci" label="CI Gate (GitHub Actions)">

```yaml title=".github/workflows/secret-scan.yml" showLineNumbers
name: secret-scan

on:
  pull_request:
  push:
    branches: [main]

jobs:
  gitguardian:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          # highlight-next-line
          fetch-depth: 0 # fetch all history so multiple commits can be scanned
      - name: GitGuardian scan
        uses: GitGuardian/ggshield/actions/secret@v1.57.0
        env:
          GITHUB_PUSH_BEFORE_SHA: ${{ github.event.before }}
          GITHUB_PUSH_BASE_SHA: ${{ github.event.base }}
          GITHUB_PULL_BASE_SHA: ${{ github.event.pull_request.base.sha }}
          GITHUB_DEFAULT_BRANCH: ${{ github.event.repository.default_branch }}
          GITGUARDIAN_API_KEY: ${{ secrets.GITGUARDIAN_API_KEY }}
```

`fetch-depth: 0` brings the whole history, and the `GITHUB_` variables tell the scanner where your changes start. I'd still open a disposable pull request with a fake key in an early commit, to see which commits it really checks. If the scan never looks at the commit with the key, it can be as required as you want and it won't block anything.

Then go to branch protection and mark this workflow as a required status check. Now when it fails, the merge is blocked. If you skip this step, the workflow is there to decorate the pull request.

</TabItem>
<TabItem value="local" label="Local Pre-Commit">

```bash title="Pre-commit hook setup"
# Install ggshield
pip install ggshield

# Configure pre-commit
# highlight-next-line
ggshield install --mode local --hook-type pre-commit
```

`--mode local` puts the hook in the current repository, and `--hook-type pre-commit` makes it run at each commit. You, or the agent, get the answer before the code goes to CI.

But don't stop here, because agents can bypass local hooks. A pre-commit hook is you asking nicely.

</TabItem>
</Tabs>

## Treat the agent like a stranger

Everything an agent contributes through MCP tools is untrusted for me until it passes all of this. Nothing personal.

```mermaid
flowchart TD
    A[Agent or Developer commits code] --> B[Pre-commit: ggshield scan]
    B -->|Secrets found| C[Block commit locally]
    B -->|Clean| D[Push to remote]
    D --> E[CI: GitGuardian required check]
    E -->|Secrets found| F[Block merge]
    E -->|Clean| G{Ownership review needed?}
    G -->|Security-sensitive files| H[Require security team approval]
    G -->|Standard files| I[Merge allowed]
```

| Check | What it stops |
|---|---|
| Secret scan | Leaked credentials |
| Unit and integration tests | Things that worked yesterday and broke today |
| Review by the owner, for security-sensitive files | Access changes nobody authorized |

:::caution[Installing it is the easy part]
If the secret-scanning job isn't required, you don't have a control. The minimum policy I'd accept: no direct pushes to protected branches, and nobody bypasses a required check outside a documented process that expires.
:::

## The day it blocks you for nothing

It will happen. The scanner finds something that looks like a secret and isn't one, that's a false positive, and it blocks a release somebody is waiting for. At that moment nobody wants to hear about governance. So decide before that day who can open the door, for how long, and where it gets written. People call it break-glass, like the little box with the fire alarm.

I'd do it in this order:

| Step | What to do | When |
|---|---|---|
| 1 | Add the `ggshield` scan in CI and make it required | Week 1 |
| 2 | Add the local pre-commit scan, so people fix things faster | Week 1 |
| 3 | Keep track of the false positives and write the rules for ignoring one | Week 2-3 |
| 4 | Look at the exceptions every month and push them toward zero | Ongoing |

<details>
<summary>A break-glass process you can copy</summary>

When a real false positive blocks a critical merge:

1. The person who needs it files a break-glass request and says why
2. The security team reviews it within the response time they agreed (SLA), for example 1 hour for a SEV-1, the highest-severity incident
3. They grant an exception with a time limit (e.g., 24 hours)
4. The exception is logged with the full audit trail
5. Somebody fixes the cause: the false positive rule, or the code
6. The exception is revoked when the time is up

Once a month, review every break-glass use and reduce the exceptions toward zero.

</details>

Do the same in any repo that feeds a build or a deployment, and that includes the ones that receive AI patches or automated dependency updates. If a key gets into the repo, it gets deployed with everything else.

## Go and check yours

- [ ] `ggshield` runs in CI on pull requests and on pushes to `main`
- [ ] The scan is a required status check in branch protection
- [ ] Nobody can push directly to protected branches
- [ ] `ggshield install --mode local --hook-type pre-commit` is part of the local setup
- [ ] Security-sensitive files need a review from their owner
- [ ] Break-glass exceptions have a time limit, get logged and are revoked when they expire
- [ ] Somebody tracks the false positives and owns the ignore rules
- [ ] Somebody reviews the exceptions every month

## References

- [ggshield Getting Started](https://docs.gitguardian.com/ggshield-docs/getting-started)
- [ggshield GitHub Actions Integration](https://docs.gitguardian.com/ggshield-docs/integrations/cicd-integrations/github-actions)
- [ggshield Repository](https://github.com/GitGuardian/ggshield)
- [ggshield Secret Action](https://github.com/GitGuardian/ggshield/tree/main/actions/secret)
- [GitGuardian MCP](https://github.com/GitGuardian/ggmcp)
