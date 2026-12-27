---
title: "Five ways my model eval lied to me"
description: "I built a private eval harness from my own git history to keep my agent routing table honest. Three months later, the hardest bug was catching every way the eval flattered the wrong model."
pubDatetime: 2026-12-15T18:00:00-08:00
draft: false
tags: ["ai-agents", "evals", "models", "benchmarking", "workflow"]
---

<figure>
  <img src="/images/model-eval-lies/no-conflict-of-interest.webp" width="1500" height="1000" alt="Ink and watercolour drawing of two small orange robots behind a judges&rsquo; bench, holding up check mark paddles. On one podium an identical orange robot waves with a messy bundle of papers. On the other a green robot with a perfectly neat stack looks baffled. An engineer in an orange hoodie kneels with a magnifying glass beside a cheat sheet peeking out from under the orange robot&rsquo;s podium." />
  <figcaption>The judges saw no conflict of interest.</figcaption>
</figure>

I keep a small routing table that assigns different coding-agent jobs to different models
(code review, planning, taste, implementation).

The trouble with a routing table is that vendors silently ship model updates under the
same name. A wrong row fails in the direction you don't notice: work routed to a model
that has quietly gotten worse comes back looking finished, and you only pay for it weeks
later.

So in September I built a private eval harness seeded from real bug-fix commits in my own
git history. Three months later, it has grown to **355 cases across seven roles**.

Running the models was the easy part. Almost every real bug I hit was the harness finding
a new, convincing way to lie to me.

## 1. The answer leaked through `.git`

My first fixtures handed each model a git worktree of the buggy commit.

A git worktree still carries `.git`. Any model curious enough to look at the log could
simply read the commit that fixed the bug, complete with the comment explaining it.

Now every fixture is materialized into a bare temp directory via `git show`, and the
runner aborts immediately if a `.git` folder exists anywhere inside it. A companion check
verifies a `bug_marker` regex is still present in the fixture before any model runs, so a
refactored file doesn't turn into a phantom capability cliff where every model "misses" a
bug that disappeared.

## 2. A dead session looks like a bad model

During an October sweep that ran out of quota halfway through, every HTTP 429 wrote a
short error string to the log. Without checking exit status and CLI error markers, the
harness scored those crashed runs as **0/3** and mixed two-second failures straight into
the latency medians.

The exact same night, I caught a subtler Claude Code CLI trap: running headless JSON mode
only outputs the *final* assistant message. When a model wrote findings one through eight,
ran one more tool, and wrapped up, my scorer only saw finding nine. Switching to
stream-JSON and joining every assistant turn fixed it.

A crashed or truncated session is an error, never a miss.

## 3. Regexes fail in the flattering direction

I caught this one by hand-reading reports my automated scorer had already marked as hits:

- **Scoring the tool trace.** Codex prints its commands before repeating its final report,
  so a model earned credit for strings that only appeared inside a `grep` it ran.
- **Cross-finding contamination.** Mentioning `color.ui` in finding one and the word
  `"pipe"` in an unrelated finding four satisfied a naive combined regex.
- **Anchoring on the quoted line.** Every report quotes the buggy line, so matching on a
  hardcoded path rewarded models that pasted the line without actually diagnosing a
  portability bug.

I had to restrict scoring to the final report only, require the diagnosis within a tight
character window of the finding, and anchor on the diagnosis rather than the evidence.

## 4. One run is a coin flip

This was the lie that almost rewrote my routing table on day one.

I ran the exact same model on the exact same `gitconfig` bug five times in a row. The
scores came back:

```text
MISS · HIT · HIT · MISS · HIT
```

It wasn't a regex bug. Every run noticed `color.ui = always`. Half the time the model
stopped at *"pollutes pipes and scripts"* (the mechanism). The other half it named `git
diff | git apply` breaking (the actual failure).

That same evening, a single-trial sweep scored one model **9/10** and made it look like
the only model capable of catching a subtle missing-include bug. Running three repeats
immediately collapsed that "unique capability" into a **2/3 versus 2/3** tie.

Even latency lied until I interleaved runners per trial. Running all trials of Model A
followed by Model B mistook transient API congestion for a slow model. Pairing trials
alternately across two sessions six hours apart cleanly separated morning load timeouts
from real model slowness (one model really was **2.5 to 3.4 times slower** at identical
scores).

And just today, auditing a real-repo coding suite turned up an even sillier confounder:
inside my sandbox, macOS's `/usr/bin` `xcrun` shims were firing `xcodebuild` on every
`git` and `cc` call (2 to 11 seconds each instead of 20 milliseconds), turning a
10-second Go test package into **497 seconds** and eating 55 to 69% of Claude's trial
clock versus 6 to 11% for Codex.

## 5. Today's biggest lie: judge family bias

By this week, regex markers had given way to LLM judges scoring real plans, stories, and
multilingual drafts across 355 cases.

I already knew about position noise (swapping A and B flips verdicts roughly **12%** of
the time) and verified that individual judges were consistent (91 to 98% test-retest
agreement on mistake entries). My README had even claimed that vendor families didn't
matter as long as a model didn't judge *itself*, so letting Claude Fable judge Claude
Opus, or GPT Sol judge GPT Astra, seemed safe enough.

Today I audited every cross-family pair where both a Claude judge and a GPT judge read
the exact same two outputs:

| Contest | Claude judge picks Claude | GPT judge picks Claude | Gap |
|---|---:|---:|---:|
| Plan writing (Opus vs Astra) | **65%** (15/23) | **0%** (0/26) | **65 pts** |
| Story writing (Fable vs Astra) | **89%** (16/18) | **0%** (0/18) | **89 pts** |
| Multilingual (Sonnet vs Terra) | **70%** (73/104) | **14%** (14/101) | **56 pts** |

Pooled across every cross-family pair, `sol-6.2` picked its own family **44 out of 44
times (100%)**. `astra-6` picked its own family **86%**. Opus picked Claude **73%**, and
Fable picked Claude **66%**.

And then came the twist.

On those exact same Dec 15 runs, when both judge families scored concrete, objective
**mistake checks** (did the output avoid specific recorded past mistakes?) instead of
open-ended "which do you prefer?", the own-family bias vanished completely:

- **Plans:** Fable scored Claude `0.43` vs GPT `0.66`. Sol scored Claude `0.26` vs GPT
  `0.34`.
- **Stories:** Opus scored Claude `0.52` vs GPT `0.71`. Sol scored Claude `0.36` vs GPT
  `0.43`.

Both judge families agreed on the winner, and the Claude judges actually gave GPT the
wider margin.

Today I baked the fix straight into `judge_family.py`: cross-family A/B comparisons now
require a third-family judge for a headline verdict. Without one, the harness refuses to
pool scores, prints judge families side by side, and leads with the objective mistake
checks.

Writing an eval turned out to be a lot like debugging any other piece of software. Every
time the numbers looked clean and decisive, I had to stop and ask which bug was doing
the flattering.
