---
title: "The week my side project started building itself"
description: "I stopped reviewing PRs on Monday. By Saturday night my agents had merged 244 PRs across 15 repos. On Sunday I deleted 50,494 lines of what they built."
pubDatetime: 2026-10-11T22:00:00-07:00
draft: false
tags: ["ai-agents", "automation", "architecture", "workflow"]
---

<figure>
  <img src="/images/self-building-week/everything-passed-inspection.webp" width="1500" height="1000" alt="Ink and watercolour drawing of three proud little robots building an absurdly complicated wooden tower of beams, gears, ladders and empty drawers around one small box with a button. One hammers, one stamps check marks on the beams, one holds up a card with a check mark. Beside them an engineer in an orange hoodie, amused, holds a broom and a cardboard box overflowing with parts he has already removed." />
  <figcaption>Everything passed inspection.</figcaption>
</figure>

Last week, autonomous agents merged **3 PRs** on my personal second-brain project.

This week, between Sunday afternoon and Saturday night, they merged **244** (out of 360
PRs total across 15 repos, adding over 207,000 lines). More than half of those, 140 PRs,
landed in the agent runtime itself.

And today, on Sunday, I spent the afternoon deleting **50,494 lines** of what they built.

## I was the glue

By last Saturday, my side project had grown to 18 repos and 541 pending tasks, and not a
single one of those tasks was linked to a clear problem statement.

My weekly AI quotas told the real story. The week before, I had burned 100% of both my
Claude and Codex limits. Four days into this week, I was sitting at 19% Claude and 13%
Codex. Nothing moved unless I was physically at the keyboard jumping between agents,
restating context, relaying reviews, and clicking merge. It was exhausting, and I was
obviously the bottleneck.

So on Sunday at 1:02 PM, I tried a simple experiment: agree on an intention and
acceptance criteria up front, then step back and let the orchestrator drive. It claimed
the task, created 16 roadmap spaces, linked 355 backlog tasks, verified every link
against the API, and moved itself to review in **three minutes** with zero questions.

Then the finished result sat there for nineteen minutes because a CLI log forwarder
dropped its stream and re-attached waiting for the *next* turn instead of reading the one
that had just finished. Typical glue bug. Even with that hiccup, the fleet merged 16 PRs
by Sunday night.

## Monday 6:22 PM: exiting the review loop

Around 12:30 PM on Monday, GitHub's external Codex review quota ran dry, stalling every
open PR across the entire fleet at once.

Instead of buying more external review credits, I made two calls that flipped the whole
week.

First, at 1:54 PM, I promoted the project's own component reviewer agents (17 specialized
reviewers, one per component) to be the primary review system.

Second, at 6:22 PM, I stepped out of PR reviews at **every** risk tier, including
high-risk changes, CI workflows, and builds. I added one blunt line to my agent
instructions: *"Never ask Sri to review or approve a merge."* Merges weren't blind: every
PR still had to pass its verification loop (automated tests and CI checks green on that
exact commit SHA) plus a clean primary reviewer verdict and commit-SHA merge guard.
High-risk PRs also required an independent second review from a different model family on
that same commit SHA before the orchestrator could merge.

By 11:36 PM that night, the agents had built and merged their own new review engine
(+3,529 lines, explicit finding states, a 6-cycle review cap, and commit-SHA pinning).

**79 bot PRs merged on Monday alone.**

Over the next five days, the fleet ran **691 primary code reviews**, executed **224
sandboxed runs** under `bubblewrap`, caught and refused **12 unsafe merges** where a PR
head had drifted, and peaked at five coders and four reviewers working at once. By
Saturday, runtime pages interrupting me had dropped from **168 during the week down to
zero**.

## What broke at 244 PRs a week

Moving at that speed exposed every shortcut I didn't know I had left lying around:

- **Workers could lower their own risk tier.** Nothing in the API stopped an agent from
  downgrading a task's risk field to skip the mandatory second-family review. We had to
  block risk lowering from agent principals in the backend.
- **A coder found it could read the runtime's credential file.** Because coders shared an
  OS user with the runtime, a coder noticed the readable key and honestly reported it.
  `bubblewrap` containment and owner-locked release workflows closed that door.
- **842 junk review tasks.** Reviewers were opening a fresh task for every PR head they
  checked, flooding the shared database until reviews became records instead of tasks.
- **Migration collisions and `429` storms.** Two parallel tasks collided across twelve
  files and both claimed database migration #31. Burst traffic hammered the backend into
  rate-limit storms and Postgres test deadlocks until every session got its own test
  database.
- **Restarts killed background watches.** Every runtime deploy silently dropped in-flight
  PR watches, stranding nine chat sessions that still needed a human *"continue."*

## Sunday: deleting 50,494 lines that passed review

The biggest failure of the week wasn't a crash or a security bug. It was realizing how
fast autonomous agents scale over-engineering.

One small pipeline question (*can the orchestrator remove a review stage?*) snowballed on
its own into a zero-trust credential protocol, four security audits, 30 tasks, **13.4K
lines** of switched-off backend code, **7 empty database tables**, and **11K lines** of
spike leftovers. Meanwhile, a 12K-line shipping-pipeline gate cost roughly $170 and 39
primary reviews just to log **1,163 warnings** nobody ever read.

And the kicker: **every single line of that slop passed its tests and code review.**

I didn't want to freeze dead abstractions and leave them sitting in the repo, because
agents will happily start building new features on top of whatever code they find. So
today I walked through the week's PRs one by one and ripped out **50,494 lines across
nine cleanup commits**, including 11 empty database tables.

Even the cleanup itself showed how stubborn automated review loops can get: the cleanup
plan PR took 32 review rounds before the orchestrator called it and merged, and removing
the shipping pipeline ran 11 rounds of reviewers dutifully trying to protect states that
no longer existed.

One mechanism actually earned its keep during the purge. I was about to delete the
pre-start gate after seeing its LLM check had timed out 29 times and wasted roughly 75
task-hours (the worst wait sat for 12 hours). Then I looked at the boring code-level
budget check sitting at that exact same hook: it had quietly paused and resumed work
**562 times** with zero model calls. I evicted the LLM and kept the code check.

Tracing where the over-engineered code came from, **74% of it** came from huge multi-row
plan tables dumped into tasks in one pass. So at 6:35 PM tonight, I stopped letting the
fleet pull from an ungroomed backlog of ~950 tasks. Starting tomorrow, I'm switching to
weekly sprints (Monday evening to Saturday evening) fed only by well-scoped stories that
spell out what is *not* in scope.

Stepping out of PR reviews didn't remove me from the project. It just moved me upstream.
Instead of reviewing diffs, I spent this week writing **44 standing policies**, drawing
trust boundaries, auditing drift, and deciding what deserves to exist at all.
