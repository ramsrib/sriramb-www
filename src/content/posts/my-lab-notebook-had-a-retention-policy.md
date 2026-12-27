---
title: "My lab notebook had a retention policy"
description: "Back in May I built a tool to search my coding sessions. Yesterday I discovered Claude Code had silently deleted seven months of them."
pubDatetime: 2026-09-27T18:00:00-07:00
draft: false
tags: ["claude-code", "ai-agents", "memory", "workflow"]
---

<figure>
  <img src="/images/claude-retention-policy/the-covers-are-fine.webp" width="1500" height="1000" alt="Ink and watercolour drawing of an engineer in an orange hoodie on a wooden chair, holding up an open green lab notebook. The covers are intact but there are no pages between them: they pour out of the bottom of the spine as shredded strips and form a big heap on his lap. He looks at the empty covers, puzzled, a pencil ready in his other hand." />
  <figcaption>The covers are in excellent condition.</figcaption>
</figure>

Back in May, I built myself a little tool to [search through my coding sessions](/posts/my-vector-index-is-a-for-loop/).

Yesterday I went looking for an old conversation from earlier this year. The project
directory under `~/.claude/projects/` where I originally built that search tool was still
sitting right there on disk, completely empty.

I checked the oldest Claude Code transcript left on my personal Mac: **August 29**. On my
work Mac: **August 28**. Seven months of conversations, architecture debates, and dead
ends were just gone. A few directories over, in `~/.codex/sessions/`, every single Codex
session was still intact.

## A 30-day shredder I never turned on

It took about five minutes to find the setting responsible: `cleanupPeriodDays`, which
defaults to **30**. Every time you start a Claude Code session, it quietly deletes
transcripts older than thirty days off disk. No warning, no prompt, no trip to the Trash.

My first instinct was to set it to zero, which Claude Code rejects. So today I put this in
my shared `settings.json`:

```json
"cleanupPeriodDays": 36500
```

Asking a CLI tool to please leave my own files alone for the next hundred years feels
ridiculous, yet here we are.

A git log shows what I ended up building, whereas my coding transcripts are where all the
things I decided *against* building live: why I rejected an approach, what broke the first
time I tried it, and whether I already talked myself out of the clever idea I'm about to
have again. I'd been treating those conversations like a lab notebook, without realizing
my lab notebook had a 30-day retention policy.

## Where my memory lives now

The ironic part is that I had already written a rule into my personal repo yesterday,
right before finding the empty folders: **memory lives in git.**

I had been thinking about switching machines and running different harnesses on the same
repo, wanting my decisions, preferences, working context, and postmortems in plain
versioned markdown instead of tool-private directories. It hadn't occurred to me that my
memory would also need to survive the same agent on the same machine.

Writing durable notes to git doesn't bring back all the incidental reasoning buried in
months of raw transcripts, which is why losing those seven months still stings. At least
now anything worth keeping lives in version control instead of a directory owned by a
barebones harness.

In May I spent an evening figuring out how to search my old conversations. I probably
should have started with how to keep them.
