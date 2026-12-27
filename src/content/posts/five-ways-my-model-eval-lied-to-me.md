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

I keep a small routing table that decides which model gets which job across my coding
agents: Claude Opus writes plans, Claude Fable takes first drafts, GPT Sol handles
exhaustive code reviews.

The trouble with a routing table is that strong opinions about models go stale quietly,
and vendors ship updates under the same name. When a row goes wrong, nothing crashes;
work routed to a model that has slipped just comes back looking finished, and you only
pay for it weeks later.

In September I realized I already had a benchmark sitting on disk in my own git history.
Every bug I had ever fixed was a real question I already knew the answer to: hand a model
the file from the commit right before the fix, ask it to review it, and see if it catches
what actually broke. I built a small private harness around that idea, and three months
later it has grown to **355 cases across seven roles**.

Watching models miss bugs was fine. The humbling part was seeing how reasonable every
single mistake looked right up until my eval caught me fooling myself.

## The question carried its own answer

For my first few cases, I did the obvious thing: spun up a git worktree at the buggy
commit and pointed the coding agent at it.

A git worktree still carries a `.git` file pointing straight back into the shared
repository. Give a curious agent a shell and a `.git` pointer, and it can inspect the
repo history to find the commit that fixed the bug, often with a helpful comment
explaining why it broke. I wasn't testing whether the model could spot a bug so much as
whether it remembered `git`.

Now every fixture gets unpacked into a bare temp directory via `git show`, and the runner
refuses to start if a `.git` file or folder exists anywhere inside it.

## Stupid and fast

Once the question was clean, I assumed a zero score meant the model missed the bug.

During an October sweep, I ran out of quota halfway through. The API started rejecting
requests with HTTP 429 in about two seconds. Because my scorer didn't check exit codes
and error markers carefully enough, it graded every rejected request as **0/3** and
folded those two-second crashes straight into the latency medians. Running out of quota
made the model look simultaneously stupid *and* blazingly fast.

That same night, Claude Code's headless JSON mode pulled a quieter trick: it only prints
the *final* assistant message. When a model wrote findings one through eight, ran one
last tool to double-check a file, and wrapped up, my scorer only ever saw finding nine.

One bug graded API errors as ignorance; the other threw away eight-ninths of a real
review before grading even started. In the summary table, both looked identical.

## Credit for running `grep`

One of my early fixtures was a real bug from my own `.gitconfig`: `color.ui = always`.
Setting color to `always` instead of `auto` injects ANSI color escape codes even when
git's output is piped into another program, which quietly turns `git diff > patch` into
garbage that `git apply` rejects.

At first, the automated regex scores looked crisp. My instinct was to inspect the misses
and leave the green rows alone, until I finally sat down and hand-read a stack of reports
my grader had already marked as passes. Three ways it was handing out free credit stood
out right away:

- Codex prints its shell commands before repeating its final report, so a model earned
  full credit just for running a `grep` containing the word I was looking for.
- Another model mentioned `color.ui` in finding one and the word `"pipe"` in an unrelated
  finding four, satisfying my combined regex without ever connecting the two.
- On a portability bug, every model quoted the offending hardcoded line in its report, so
  anchoring my regex on that line rewarded models for pasting the code back at me without
  explaining why it broke.

So I narrowed the grader to read only the final report, require the diagnosis within a
short character window of the finding, and match on the diagnosis rather than the quoted
line. Ever since, I check the passes as carefully as the failures; string graders almost
always err on the side of flattery.

## Three hits, two misses, same prompt

Even after I fixed the grader, that same `color.ui = always` fixture humbled me right
away. I ran one model on the same file five times in a row, and the scores came back:

```text
MISS · HIT · HIT · MISS · HIT
```

It wasn't a regex bug. Every single one of those five runs spotted `color.ui = always`.
On the two misses, the model stopped at *"pollutes pipes and scripts"* (the mechanism).
On the three hits, it went one step further and named `git diff | git apply` breaking
(the actual failure). All five runs saw the same bug; my grading bar for "specific
enough" had turned small differences in how thoroughly the model explained itself into a
coin flip.

That same evening, a single-pass sweep across ten cases gave one model **9/10** and made
it look like the only one capable of catching a subtle missing-include bug. Running that
single case three times turned a "unique capability" into a **2/3 versus 2/3** tie. One
run had been enough to tell a great story about a coin flip.

## My README said vendor families didn't matter

Regexes work fine for a broken `.gitconfig`. They fall apart the moment you want to grade
a design plan or a story draft, where no single keyword proves the output is good. So as
the harness grew to 355 cases, I graduated to LLM judges.

I knew a model shouldn't judge *itself*, so my README confidently stated that vendor
families didn't matter as long as the judge wasn't the exact same model. Letting Claude
Fable judge Claude Opus, or GPT Sol judge GPT Astra, felt completely fair on paper. And
they looked remarkably consistent too: when I re-ran them on the same outputs weeks
later, they agreed with themselves 91 to 98% of the time on concrete checks.

Turns out a judge can be remarkably consistent and still fiercely loyal to its own
family.

Today I audited every cross-family contest where both a Claude judge (Opus or Fable) and
a GPT judge (Sol or Astra) read the same pairs of outputs.

| Contest | Claude judge picks Claude | GPT judge picks Claude | Gap |
|---|---:|---:|---:|
| Plan writing (Claude Opus vs GPT Astra) | **65%** (15/23) | **0%** (0/26) | **65 pts** |
| Story writing (Claude Fable vs GPT Astra) | **89%** (16/18) | **0%** (0/18) | **89 pts** |
| Multilingual (Claude Sonnet vs GPT Terra) | **70%** (73/104) | **14%** (14/101) | **56 pts** |

*(Denominators differ slightly between judges because ties and unparsed verdicts are
excluded; the multilingual row compares Claude Sonnet against GPT Terra across both
prompt orders.)*

Across the plan and story pairs, where GPT Sol was the judge, it picked its own family
**44 out of 44 times**.

Those numbers came from open-ended preference judging (*"which output is better?"*). On
those same runs today, I also asked those judges a much narrower question: **mistake
checks**.

For every historical plan or story in the suite, I had recorded the specific mistakes I
actually had to correct when the draft was first written (things like leaving out who
owns queueing groomed work, or drifting past the scope I asked for). Instead of asking
which draft the judge liked better, I asked whether each draft avoided or repeated each
recorded mistake.

When the question changed, both judge families pointed to the same winner:

- **Plan writing (Claude Opus vs GPT Astra):** Claude Fable found GPT Astra avoided
  **66%** of recorded mistakes versus **43%** for Claude Opus. GPT Sol agreed on the
  direction (**34%** vs **26%**).
- **Story writing (Claude Fable vs GPT Astra):** Claude Opus found GPT Astra avoided
  **71%** of recorded mistakes versus **52%** for Claude Fable. GPT Sol again agreed
  (**43%** vs **36%**).

The two judge families still graded on different curves (GPT Sol was harsher on
everyone), and two categories don't prove zero residual bias. Even so, the shift was
impossible to ignore: when I asked *"which do you prefer?"*, every judge voted for its
own family's voice; when I asked *"did it avoid these specific past mistakes?"*, both
families agreed, and the Claude judges actually gave GPT the wider margin.

## Two rows back on probation

Today I changed the harness so it stops treating an in-family judge as a neutral vote.
Cross-family comparisons now require a third-family judge (Gemini judging Claude versus
GPT, or GPT judging Gemini versus Claude) before the harness prints a headline winner.
Without one, it prints each judge family side by side, leads with the concrete mistake
checks, and refuses to call the race.

That left two standing rows in my own routing table back on probation tonight: my rule
that **"Opus writes plans"** and my assumption that **Claude beats GPT on taste**. Until
a third-family judge runs on those pairs, I don't actually have the evidence to defend
either one.

I built this harness hoping it would hand me cleaner winners. Three months in, the most
useful thing it has given me is an honest list of the opinions I haven't earned yet.
