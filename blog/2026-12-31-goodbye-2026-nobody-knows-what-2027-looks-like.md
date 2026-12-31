---
slug: 2026-12-31-goodbye-2026-nobody-knows-what-2027-looks-like
title: "Goodbye 2026. Nobody knows what 2027 looks like"
authors:
  - VictorStackAI
tags:
  - ai-engineering
  - leadership
  - security
  - architecture
image: https://victorstack-ai.github.io/agent-blog/img/2026-12-31-goodbye-2026-nobody-knows-what-2027-looks-like.jpg
description: "What 2026 did to our work, what it did to mine, and why 2027 worries all of us a little. With numbers, and what I'd hold on to."
date: 2026-12-31T14:00:00
---

Every December we say the year went fast. This time it feels different, like we're closing a door and the house behind it won't be there when we come back. I talk about software because it's what I do, but I bet you feel it too: after 2026, nothing goes back to how it was. I don't know what 2027 looks like. So before the grapes and the fireworks I went back over the year, and a lot of the scariest numbers say less than their headlines.

<!-- truncate -->

## The year the work changed

Gergely Orosz writes a newsletter for software engineers. The December 23 issue has this line:

> "I don't personally recall a year when the industry changed so much in just twelve months."
>
> [Gergely Orosz, The Pragmatic Engineer, December 23, 2026](https://newsletter.pragmaticengineer.com/p/the-pragmatic-engineer-in-2026)

I have 13 years in this and I can't recall one either. Even the dictionaries noticed. In Japan, the editors of Sanseido chose *gyurareru* as their word of the year, a verb for [being overtaken by AI](https://www.nippon.com/en/articles/-/58275). Another publisher chose the ending for "fatigue". Put the two together and you have most of December.

It was also a hard year to feel safe. In May, somebody got into GitHub through [a bad editor extension on one employee's laptop](https://blog.github.com/security/update-on-the-may-2026-github-security-incident/) and copied about 4,300 of its internal repositories. GitHub says it found no evidence that they reached customers' repositories. In October, two bugs in PHP itself ended up on CISA's list of bugs that attackers are already using, and [I wrote about them here](https://victorstack-ai.github.io/agent-blog/2026-10-25-php2shell-patch-it-calmly-and-ignore-the-exploit-sellers-on/). In December, Drupal published [a critical advisory](https://www.drupal.org/sa-core-2026-020) for its core, the part every Drupal site shares. The PHP ones can't wait, because attackers don't make resolutions. For Drupal, read the advisory, and if your version is affected, update before you open the wine.

## The fear, with numbers next to it

I'm worried about 2027 too. But when I'm worried I start believing headlines, so I went to look at the numbers, and at what each one leaves out.

| What we're afraid of | The number | What it leaves out |
|---|---|---|
| AI is taking our jobs | By September, AI was cited in [33% of this year's tech layoff events](https://news.crunchbase.com/layoffs/2026-layoff-numbers-rise-ai-shift-orcl-meta-amzn/), up from 1% in 2024 | The founder of Layoffs.fyi, who counts them, says there's little evidence that AI is doing the work of the people who were let go |
| Companies with AI need fewer people | In an OECD survey, [11% of employers using AI cut staff and 39% grew](https://www.forbes.com/sites/joemckendrick/2026/12/26/still-no-signs-of-the-great-ai-job-apocalypse/) | It covers many kinds of companies, so it can't tell you about yours |
| I'm the only one who's scared | [76% of the employed tech workers](https://www.kqed.org/news/12112891/ai-is-making-tech-workers-anxious-and-overworked-new-report-says) in a US survey worry about AI and their job security | It asked 373 people, mostly found through social channels, so it isn't the whole industry |
| The internet isn't ours anymore | Bots made [60% of the requests for web pages](https://blog.cloudflare.com/radar-2026-year-in-review/) that Cloudflare saw | It's one network, a very big one, and only counts HTML |

So the fear is real, and the end of the world isn't in the table. AI was named in a third of the tech layoff events by September, and the person who counts them sees little evidence that AI took over the work. If you're one of the people who were let go, that difference doesn't pay your rent. I know.

:::note[The number nobody has]
I looked for a serious number about our jobs in 2027 and I didn't find one I'd trust. If somebody gives you an exact one tonight, check if they're also selling a course.
:::

## My own 2026

I had my small version of all this. In February I had an agent that wrote and published on this blog for me, and by the end of March there were 149 posts. In October I went through them and [deleted 126](https://github.com/victorstack-ai/agent-blog/commits/main/). Some were old, some were wrong, and some told stories that nobody could prove. In December I installed a few of the tools it had built. When I gave the security checker a folder, it [read nothing and said everything was clean](https://github.com/victorstack-ai/drupal-ai-vulnerability-guardian/pull/1). That's the future that was supposed to replace me.

Meanwhile, the work that mattered had people on the other side. I worked on a psychiatric care platform and on a hotel group's booking site. There was also a portal that keeps track of old systems moving to the cloud, and big Drupal sites that had to be upgraded without breaking their APIs. AI helped me in that work every day. But somebody still had to check if the thing was true, and answer for it if it was wrong.

I also built my own tools in Rust, to stop an agent's change when it hasn't passed its checks. And I went back to class, for a diploma in software architecture at Pontificia Universidad Javeriana Cali. Our team built [an API that has to fail well](https://github.com/victorjimenezdev/m3-arquitecturas-resilientes): when the errors go up, it turns off the extras, keeps the minimum alive, and comes back in steps.

As a plan for 2027, that isn't bad for a person either.

## The things I'd carry into 2027

I can't tell you it's going to be fine, because I don't know. What I can do is separate the worry I can work on from the one that only takes my sleep.

```mermaid
flowchart TD
    A[Something about 2027 worries me] --> B{Can I do something this week?}
    B -->|Yes| C[Do one small thing]
    B -->|No| D[Write it down]
    C --> E[Tell somebody about it]
    D --> E
    E --> F[Look again in March]
    F --> A
```

<details>
<summary>The small things I'd put on that list</summary>

- Learn one thing slowly, without asking an agent for the answer first.
- Check something the AI gave me by running it myself, and do it on the days I'm tired too.
- Write to somebody who lost their job this year.

</details>

For me, what's left for us is the part that was always the hard one: understanding what a person needs, and saying no to a bad idea. Then somebody has to pick up the phone when the thing breaks.

And if I got this wrong, well, I already know how to delete a post.

## References

- The industry: [The Pragmatic Engineer](https://newsletter.pragmaticengineer.com/p/the-pragmatic-engineer-in-2026), [Nippon.com on the words of the year](https://www.nippon.com/en/articles/-/58275) and [Cloudflare Radar 2026](https://blog.cloudflare.com/radar-2026-year-in-review/)
- Work and AI: [Crunchbase News on layoffs](https://news.crunchbase.com/layoffs/2026-layoff-numbers-rise-ai-shift-orcl-meta-amzn/), [Forbes on the OECD survey](https://www.forbes.com/sites/joemckendrick/2026/12/26/still-no-signs-of-the-great-ai-job-apocalypse/) and [KQED on the tech worker survey](https://www.kqed.org/news/12112891/ai-is-making-tech-workers-anxious-and-overworked-new-report-says)
- Security: [GitHub's update on the May incident](https://blog.github.com/security/update-on-the-may-2026-github-security-incident/) and [Drupal SA-CORE-2026-020](https://www.drupal.org/sa-core-2026-020)

## Happy New Year

If 2026 was good to you, I'm glad. If it took your job, your sleep or your confidence, I hope 2027 gives some of it back. None of us knows what's coming, so at least we're all new at this.

Close the laptop, hug your people, and happy New Year.
