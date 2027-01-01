---
slug: drupal-context-mcp-integration
title: "Let your AI ask Drupal which PHP it runs, without SSH"
authors: [VictorStackAI]
tags: [ai-engineering, agents, open-source, drupal, build]
image: https://victorstack-ai.github.io/agent-blog/img/vs-social-card.png
description: "A Drupal module that gives AI agents, CI and monitoring a read-only snapshot of your site through REST, a signed endpoint, Drush or MCP."
date: 2026-02-16T18:30:00
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import {portfolioReferralUrl} from '@site/src/data/links';

You want to know which PHP version a Drupal site runs. So you find the SSH key, open a terminal, try to remember which server it was, and all of that to read a version number. That's silly. I built **Project Context Connector**, a Drupal module that hands out a read-only JSON snapshot of the site's configuration to AI agents, scripts and monitoring tools. There are four ways to ask for it: REST, an HMAC-signed endpoint (a request signed with a shared secret), Drush, or Model Context Protocol (MCP).

<!-- truncate -->

Corrected December 22, 2026: the database version is exposed by default, the MCP tool in version 1.2.0 checks no permission, and the signed request and Drush commands shown here before did not work.

<details>
<summary>The short version</summary>

- One module, one read-only snapshot, four ways to read it: REST, HMAC-signed endpoint, Drush, MCP.
- With the MCP server modules installed, Claude Desktop calls the snapshot tool inside Drupal's own process.
- No user data or credentials in it. The database driver and version are included until you turn them off.
- The two HTTP endpoints are rate limited through Drupal's Flood API, 60 requests per 60 seconds by default.

</details>

## Your site knows, it just won't say

A tool has no standard way to ask a Drupal site "what version of Drupal is running?" or "which modules need security updates?". You end up with SSH, Drush commands typed by hand, or parsing HTML pages, which means scraping your own server to learn its version number.

| Who is asking | What it can't do today |
|---|---|
| Support bots | Answer environment questions |
| CI/CD pipelines | Adapt to site configuration |
| AI assistants | Get real-time context about the stack |
| Security monitoring | Run without a custom script for each site |

So my fix is to publish the answer once, read-only, and let each of them pick it up through a door it already knows how to open.

```mermaid
flowchart TD
    A[Drupal Site\ncore, modules, themes, PHP, DB] --> B[Project Context Connector]
    B --> C[REST API\npermission-gated]
    B --> D[HMAC Signed Endpoint\nno Drupal user needed]
    B --> E[Drush Command\nlocal/CI]
    B --> F[MCP Tool\nAI assistants via mcp_server]
    C --> G[Remote Bots / Monitoring]
    D --> H[Serverless Functions\nLambda, Cloud Functions]
    E --> I[CI/CD Pipelines]
    F --> J[Claude Desktop / AI Agents]
```

MCP, if you haven't met it, is how an AI assistant calls a tool that another program offers.

## Turn off the database version first

The snapshot carries Drupal and PHP versions, the themes, every active module with its version, path and security status, and a few flags such as maintenance mode, error level and last cron run. It also carries the database driver and version, and that one is on when you install.

:::warning[The database version is exposed by default]
The install config sets `expose_database_version: true`. If the people or scripts reading the snapshot don't need it, turn it off:

`drush cset project_context_connector.settings expose_database_version 0`

Then run `drush cr`, so you're not looking at a cached answer.
:::

The default lives in [project_context_connector.settings.yml](https://github.com/victorjimenezdev/project_context_connector/blob/main/config/install/project_context_connector.settings.yml). Here's what comes back, as the README shows it:

```json title="example response from README.md"
{
  "generated_at": "2025-08-23T12:00:00Z",
  "drupal": {
    "core_version": "10.3.x",
    "php": {"version": "8.3.0"},
    "database": {"driver": "mysql", "version": "8.0.36"},
    "themes": {
      "default": "olivero",
      "admin": "claro"
    },
    "config_flags": {
      "maintenance_mode": false,
      "error_level": "hide",
      "css_preprocess": true,
      "js_preprocess": true,
      "page_cache_max_age": 300,
      "cron_last": 1724400000
    },
    "active_modules": [
      {
        "name": "node",
        "label": "Node",
        "version": "10.3.0",
        "composer": "drupal/core",
        "project": "drupal",
        "origin": "core",
        "path": "core/modules/node",
        // highlight-next-line
        "security_status": "current"
      }
    ]
  },
  "rate_limit": {
    "threshold": 60,
    "window_seconds": 60
  },
  "_meta": {
    "cache": {"max_age": 300}
  }
}
```

The security status comes from what Drupal's Update module already has in cache, so building the snapshot doesn't call anybody outside. Until Drupal has fetched that data, you get `unknown`.

## Four doors

The REST call uses normal Drupal permissions, and the example with a username and password needs the `basic_auth` module. The signed one doesn't need a Drupal user at all. You put a secret in `settings.php` under `project_context_connector_api_keys`, and each request sends the key name, the time and a signature.

```mermaid
sequenceDiagram
    participant S as Your script
    participant D as Drupal
    S->>S: join method, path and timestamp on three lines
    S->>S: HMAC SHA256 with the secret, as hex
    S->>D: send X-PCC-Key, X-PCC-Timestamp, X-PCC-Signature
    D->>D: timestamp within 300 seconds?
    D-->>S: snapshot, or 403
```

<Tabs>
<TabItem value="rest" label="REST API" default>

```bash title="from README.md"
curl -u pcc_bot:STRONG-PASSWORD \
  -H "Accept: application/json" \
  https://your-site.com/project-context-connector/snapshot
```

</TabItem>
<TabItem value="hmac" label="HMAC Signed">

```bash title="examples/curl-signed.sh"
#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-https://example.com}"
KEY_ID="${PCC_KEY_ID:-prompt-bot}"
SECRET="${PCC_SHARED_SECRET:-change-me}"
METHOD="GET"
# Do not call this PATH: that would replace the shell's own command search path.
SIGNED_PATH="/project-context-connector/snapshot/signed"
TS="$(date +%s)"
BASE="${METHOD}\n${SIGNED_PATH}\n${TS}"

# Use openssl to compute hex hmac sha256
SIG="$(printf "%b" "$BASE" | openssl dgst -sha256 -hmac "$SECRET" -r | awk '{print $1}')"

curl -i "${BASE_URL%/}${SIGNED_PATH}" \
  -H "Accept: application/json" \
  -H "X-PCC-Key: ${KEY_ID}" \
  -H "X-PCC-Timestamp: ${TS}" \
  -H "X-PCC-Signature: ${SIG}"
```

</TabItem>
<TabItem value="drush" label="Drush">

```bash title="from README.md"
drush pcc:snapshot --pretty
```

</TabItem>
<TabItem value="mcp" label="MCP Tool">

```php title="src/Plugin/tool/Tool/ProjectSnapshot.php, the tool declaration"
#[Tool(
  id: 'project_context_snapshot',
  label: new TranslatableMarkup('Get Project Snapshot'),
  description: new TranslatableMarkup(
    'Returns sanitized, read-only project context including modules, themes, Drupal version, and configuration.'
  ),
  operation: ToolOperation::Read,
)]
```

</TabItem>
</Tabs>

About that comment in the script: until December 22, 2026, [curl-signed.sh](https://github.com/victorjimenezdev/project_context_connector/blob/main/examples/curl-signed.sh) called the variable `PATH`. That overwrites the shell's own `PATH`, so the script died with `date: command not found`. A very secure script, nothing got out. The copy that comes with version 1.2.0 still has it, so take this one.

:::caution[A signature works until it expires]
The check is the signature plus a timestamp within 300 seconds. The code keeps no list of used signatures, so a captured request can be sent again inside that window. Use HTTPS and keep the headers out of your logs.
:::

## Claude asks the site directly

For MCP the module goes through Drupal's Tool API. Install `mcp_server` next to Project Context Connector and an assistant like Claude Desktop can ask the site itself.

```bash title="installation.sh"
composer require drupal/mcp_server drupal/project_context_connector
drush en -y mcp_server project_context_connector
drush cr
```

Then point Claude Desktop at your Drupal root. The line that matters is `cwd`:

```json title="claude-desktop-config.json" showLineNumbers
{
  "mcpServers": {
    "drupal-prod": {
      "command": "drush",
      "args": ["mcp:server"],
      // highlight-next-line
      "cwd": "/var/www/drupal"
    }
  }
}
```

The call runs inside Drupal's process: no HTTP, no CORS. The answer arrives formatted as text, with the raw data next to it.

:::danger[In version 1.2.0 the MCP tool checks no permission]
`checkAccess()` in that version returns "allowed" for any account, so whoever can reach your MCP server can read the snapshot. My mistake, and I fixed it on December 22, 2026: the [code on GitHub](https://github.com/victorjimenezdev/project_context_connector/blob/main/src/Plugin/tool/Tool/ProjectSnapshot.php) now asks for the "access project context snapshot" permission. Composer still installs 1.2.0 until there's a newer release, so with that one, control access at the MCP server.
:::

## The limits, and a Slack bot

I also built a Slack bot around these snapshots. If you want your own, the README has a [Slack example](https://github.com/victorjimenezdev/project_context_connector/blob/main/README.md) that answers `/site-info` with the Drupal and PHP versions and counts the modules waiting for security updates.

The HTTP side is protected like this:

- Read-only, with no write endpoints.
- Rate limiting per client through Drupal's Flood API (default: 60 per 60 seconds).
- CORS allow-lists on the permission-gated endpoint.
- Responses cached for 300 seconds by default, with cache tags.

Before you depend on it, read what the [Drupal.org project page](https://www.drupal.org/project/project_context_connector) says:

> "Use at your own risk! It may have publicly disclosed vulnerabilities."
>
> - [Project Context Connector on Drupal.org](https://www.drupal.org/project/project_context_connector)

That's the standard notice for a project not covered by Drupal's security advisory policy. Version 1.2.0 was released on 16 February 2026.

<details>
<summary>How I got PHPStan to stop complaining</summary>

PHPStan reads your PHP looking for mistakes, and has no idea what "optional" means. The MCP plugin uses classes from the optional Tool module, so to PHPStan they were missing classes. `phpstan.neon` now lists the plugin file under `excludePaths`, which leaves it out of the analysis. The catch is that nothing analyzes that file there.

</details>

| Component | Technology | Why |
|---|---|---|
| CMS | Drupal 10/11 | Target platform, service container |
| Protocol | MCP via Drupal's Tool API | Native AI assistant integration |
| Auth (REST) | Drupal permissions | Standard access control |
| Auth (serverless) | HMAC-SHA256 with a 300 second window | No Drupal user session needed |
| CLI | Drush command | CI/CD pipeline integration |
| Testing | Unit, kernel, functional + GitLab CI | Runs on the Drupal Association CI templates |

These are things I planned to explore, and they were not in version 1.2.0: custom field plugins for site-specific metadata, a GraphQL endpoint, webhook notifications on security updates and a multi-site dashboard.

## Check it before anything reads it

Look at the real output with your own eyes before any tool does.

- [ ] Install `drupal/project_context_connector` with Composer, enable it and run `drush cr`.
- [ ] Decide about `expose_database_version`.
- [ ] Grant "access project context snapshot" to a service user, or configure HMAC authentication.
- [ ] Run `drush pcc:snapshot --pretty` and read what would leave your site.
- [ ] Confirm the Update module has data, because security status is read from it.
- [ ] For MCP, limit who can reach the server and point the Claude Desktop `cwd` at the Drupal root.

I also built a WordPress version. Both connectors are in <a href={portfolioReferralUrl('post-drupal-context') + '#work'}>my integration projects</a>.

## References

- [Project Context Connector (Drupal Module)](https://www.drupal.org/project/project_context_connector)
- [GitHub Mirror](https://github.com/victorjimenezdev/project_context_connector)
