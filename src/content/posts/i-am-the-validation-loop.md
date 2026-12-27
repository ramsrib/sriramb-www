---
title: "I am the validation loop"
description: "I spent all of 2026 pushing coding agents as far as I could. Every time I automated one bottleneck, the next one landed one step closer to my own judgment."
pubDatetime: 2026-12-25T18:00:00-08:00
draft: false
tags: ["ai-agents", "reflection", "workflow", "2026"]
---

<figure>
  <img src="/images/validation-loop/already-has-a-check-mark.webp" width="1500" height="1000" alt="Ink and watercolour drawing of a wooden conveyor belt run by three cheerful little robots: one turns the crank, one sets down boxes, one stamps check marks on them. At the end of the belt an engineer in an orange hoodie sits on a low stool, examining a single box through a jeweller&rsquo;s loupe, while a tall pile of finished boxes waits behind it." />
  <figcaption>It already has a check mark.</figcaption>
</figure>

Two days ago, I looked at my usage dashboard and noticed something strange.

I had plenty of AI quota left. I also had hundreds of tasks sitting in my backlog.

And I couldn't release the agents to work on them.

Not because the models were down. Not because the tooling was broken. Because every task
in that queue still needed careful grooming before an agent touched it, and careful
validation afterward so it didn't quietly ship plausible slop.

On December 23, I replied to someone on X:

<figure class="quote sri">
<blockquote>building the validation loop is the hardest part for me. the more they run, the more they keep pulling me back in</blockquote>
<figcaption><a href="https://x.com/ramsrib/status/2135763680612770248">@ramsrib on X</a>, Dec 23, 2026</figcaption>
</figure>

Looking back across everything I built this year, that single sentence is the whole story
of 2026.

## Every bottleneck moved one layer up

Back in July, I put a question in my GitHub bio: *How far can you push AI agents before
they stop being useful? I build tools to find out.*

People occasionally wonder what all these agents are actually working on. Most of my
building outside work falls into two areas:

- **A personal second brain:** a structured system to offload my thinking, planning, and
  day-to-day mental stress so everything doesn't have to live in my head.
- **A software factory:** the tooling, harnesses, evals, and workflows around the agents
  themselves. If I want to really wield the power of coding agents, I have to master how
  they work, and building the factory is how I train that skill.

Watching the year play out in order, every quarter solved one real bottleneck and
immediately exposed the harder one hiding underneath it.

**Winter: Typing code stopped being the bottleneck.**
In late January, I spent a Sunday inside Claude Code. Four days later I wrapped the SDK
into a little Kubernetes terminal app ([*I put Claude next to my pods*](/posts/i-put-claude-next-to-my-pods/)).
By early February I caught myself typing `!cursor .` from inside the terminal, demoting
my editor from home base to a subprocess ([*I open Cursor from Claude Code*](/posts/i-open-cursor-from-claude-code/)).
Commits on my side project jumped from 27 in January to 372 in February and 705 in March.
By late February I was giving agents persistent markdown identity files ([*I asked Claude
to write its soul*](/posts/i-asked-claude-to-write-its-soul/)), and by March I was
catching myself before rewriting 29,000 lines of working Python just because agents made
rewrites feel cheap ([*I almost rewrote 29,000 lines of Python*](/posts/i-almost-rewrote-29000-lines-of-python/)).

**Spring and summer: Plumbing and babysitting stopped being the bottleneck.**
Once agents could write code fast, everything around them broke first. GitHub attributed
their commits to me ([*GitHub thought they were all me*](/posts/github-thought-they-were-all-me/)).
I built [`recall`](/posts/my-vector-index-is-a-for-loop/) so I could search past
sessions, forked Warp into [`tarp`](/posts/forking-warp-into-tarp/), built
[`temple`](/posts/the-tab-was-never-the-problem/) to manage parallel agent tabs, built
local dictation ([*I got throttled for talking too much*](/posts/i-got-throttled-for-talking-too-much/)),
and wrote [five tiny tools](/posts/i-was-running-errands-for-agents/) so I could stop
being a human clipboard between terminals.

In June, I realized getting a week's work out of my "autonomous" agents still took twenty
or thirty nudges from me: [*I was the control loop*](/posts/i-was-the-control-loop/). So
I moved guardrails outside the model, split roles cleanly, and added clocks for silence.

**Fall: Merging and token limits stopped being the bottleneck.**
In early October, I stepped out of the PR review loop completely
([*The week my side project started building itself*](/posts/the-week-my-side-project-started-building-itself/)).
Merged agent PRs on my side project jumped from **3 in a week to 244** (followed by a
Sunday afternoon deleting 50,494 lines of over-engineering that had passed every code
review), and then peaked at **422 PRs in a single week** in early November (73% of all
commits, including days where agents kept shipping with zero human commits). When I ran
out of Claude Max four weeks straight, I added Gemini alongside Claude and Codex so I had
[three subscription pools](/posts/i-ran-out-of-claude/) running in parallel.

## December's quiet inversion

And then, in December, every tool I built started pointing in the exact same direction.

I redesigned my split keyboard [for prompts instead of code](/posts/i-redesigned-my-keyboard-for-prompts-not-code/)
after discovering I'd pressed brackets fewer than ten times in five months. I turned
bloated `AGENTS.md` prose into [executable checks](/posts/rules-as-checks/) because prose
rules only work while an agent remembers them. I audited my private model-eval harness
and found [five ways it had been flattering the wrong model](/posts/five-ways-my-model-eval-lied-to-me/),
up to a 56 to 89 point own-family judge bias where only concrete mistake checks agreed on
the winner. I realized I had quietly drifted [back
to typing](/posts/i-went-back-to-typing/) for technical prompts. And last week,
twenty-seven hours after landing 53 commits on a TextKit 2 editor, I [deleted the entire
editor](/posts/i-deleted-my-markdown-editor/) out of Folio so I could just read, diff,
and cite the documents agents write.

Every single one of those changes is about the same shift.

In June, *"I was the control loop"* meant I was the person starting tasks, noticing
stalls, and clicking merge. By December, the agents can start tasks, run checks, review
diffs, open tabs for each other [inside Temple](/posts/temple-finally-knows-which-agent-is-working/),
and merge hundreds of PRs without me lifting a finger.

What didn't get automated is knowing whether I'm building the right thing, and noticing
when a plausible-looking result is quietly wrong.

I removed myself from typing. I removed myself from babysitting. I removed myself from
clicking merge.

And right at the bottom of the stack, I found myself again. **I am the validation loop.**

I don't have a neat fix for that yet. On December 23, Claude Code even offered a free
holiday usage reset, and I joked *"there goes my sleep lol."* Then I
[forgot to hit the reset button](https://x.com/ramsrib/status/2136378480640364930) before
midnight after burning through my weekly quota anyway.

Guess it's going to be a real holiday weekend. Next year's problem is already waiting in
the backlog.
