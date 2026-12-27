---
title: "Rules as checks"
description: "Switching my daily coding agent to Gemini 4 Neon slammed a year of bloated AGENTS.md prose into hard harness limits. If code can check a convention, delete the lecture and write the check."
pubDatetime: 2026-12-05T18:00:00-08:00
draft: false
tags: ["ai-agents", "claude-code", "codex", "gemini", "testing", "workflow"]
---

<figure>
  <img src="/images/rules-as-checks/never-read-the-manual.webp" width="1500" height="1000" alt="Ink and watercolour drawing of an engineer in an orange hoodie pushing a tall, toppling stack of thick manuals and scrolls off a small desk into a metal bin. Next to him a small green robot holds a sturdy wooden gauge with one narrow slot and a check mark on top. A small orange robot is stuck trying to push a crumpled, ink-stained page through it." />
  <figcaption>The slot has never read the manual.</figcaption>
</figure>

Six days ago, I added Gemini 4 Neon as a [third AI subscription](/posts/i-ran-out-of-claude/)
and put it on probation until I could test it blind against Claude Opus.

On Monday, I ran that blind head-to-head eval across planning, story writing, and design
reads, using two third-family GPT judges so neither side graded itself.

Neon tied Opus **9 to 9** on plan writing, edged preference **7 to 6** on story writing
(while Opus avoided more recorded story mistakes, 10 versus 3, and ran about 40% faster),
and beat Opus on both harder cases built specifically from places Opus had failed before.

More importantly, using it on real work felt good enough that yesterday my interactive
sessions flipped overnight: from zero to three Antigravity (`agy`) sessions a day to
**19 Gemini sessions versus 2 Claude sessions** (2,251 messages). I upgraded Google AI
from the $20 plan to $200 a month. For the first time since switching off Cursor in
January, Claude wasn't my daily driver.

And switching to a third coding harness immediately broke a year of sloppy habits.

## The third harness broke my prose pile

Until this week, whenever an agent did something annoying, my reflex was the same as
everyone else's: add another paragraph to `AGENTS.md`.

Across Claude Code, Codex, and now Antigravity, those paragraphs had quietly turned into
novels.

Antigravity enforces a hard **24,000-byte per-file rule cap**. Meanwhile, an independent
audit of my Claude Code setup caught that Claude silently truncates any single hook's
injected context at **10,000 characters** (quietly slicing off half of my ~18.9 KB of
scoped project rules).

When I measured my actual instruction files on Wednesday and Thursday, the bloat was
embarrassing:

- Global config (`AGENTS.md` + `CLAUDE.md`): **28.7 KB**
- Multi-repo orchestrator `AGENTS.md`: **21.8 KB** (with a **169.2 KB** policies file
  behind it)
- Encrypted personal-ops `AGENTS.md`: **23.4 KB**
- Component repos: **102.1 KB**, **39.8 KB**, **33.3 KB**, **31.0 KB**, and **23.0 KB**

One component repo had over a hundred kilobytes of markdown instructions sitting at its
root. Rules were silently truncating, contradicting each other across repos, and getting
copied three ways across three harnesses.

Worse: a prose rule only works while the agent happens to remember it.

## The linter that blocked its own commit

The funny thing is I had already stumbled onto the real answer five months ago, on July
13.

Twice in one day, a `README.md` had kept documenting two commands (`user-notify install`
and `claude-hook`) for hours after both had been deleted. A wrong doc fails silently: it
doesn't crash, it just teaches the next reader, human or agent, a system that isn't there.

So I wrote a 120-line Python script (`doc-check`) wired into `.githooks/pre-commit` that
verifies backticked paths exist and backticked CLI subcommands match live help output.

When I tried to commit it, `doc-check` **blocked its own introducing commit**.

Line 50 of the README explained *why* `doc-check` existed by mentioning the two deleted
commands as an example. That one annoyance taught me two useful things: give a linter an
explicit per-line opt-out when you're documenting history, and separate what code *can*
check (dead references) from what requires structure (stale rationale).

By November, that hook had grown into `tests/check` running syntax checks, linters,
`doc-check`, and path-triggered test suites on every commit. Turning it on immediately
caught two shellcheck bugs, five unused imports, and a UTC clock test that broke every
morning before noon UTC.

## Cutting 60 to 92% of the prose

Over the last forty-eight hours, I applied that exact lesson across every repo and all
three harnesses.

- Global config dropped from **28.7 KB to 6.9 KB** (-76%).
- The orchestrator `AGENTS.md` dropped from **21.8 KB to 9.2 KB** (-58%), and its
  policies registry compacted from **169.2 KB to 64.6 KB**.
- Those five bloated component repos dropped down to **8 to 10.7 KB each** (the 102 KB
  monster fell 92% to 8.1 KB).

In place of prose lectures, I pushed rules down into real code:

- **Types and schemas first:** CLI flags now reject naive timestamps without timezone
  offsets at runtime instead of asking agents to remember offsets in markdown.
- **Tests and check scripts:** `test_repo_contracts.py` enforces the 24 KB Antigravity
  cap and skill parity across harnesses; `lint-docs.py` caps every `AGENTS.md` size and
  checks symlinks; `lint-sri-voice` catches em-dashes in my drafts while ignoring code
  blocks and CLI flags.
- **Bookkeeping in code, judgment in the model:** Multi-hundred-line markdown runbooks
  asking an LLM to simulate locks, pagination, counters, and budgets became real Python
  scripts (`drift-check.py`, `design-review`) that collect the facts and hand the model a
  clean JSON bundle strictly for judgment.
- **Git hooks over harness hooks:** A machine-wide `commit-msg` hook blocks AI
  attribution trailers across every repo for every agent *and* for me (with a brief detour
  last night when setting a global hooks path made git skip hooks on local bare repos).
  Harness hooks stay a last resort, because every harness hook has to be maintained three
  ways across Claude, Codex, and Antigravity.

## The rule I wrote down today

This afternoon I distilled the whole week into one invariant in my global `AGENTS.md` and
codified it in my project policies:

**Rules as checks.** A prose rule only works while the agent remembers it. A test, type,
lint, schema, or git hook works for every agent and for me. When a convention can be
checked by code, write the check, keep one prose line naming it and why, and put the
teaching inside the failure message: *what's wrong, why, and how to fix it.*

That last detail is the real trick. Agents rarely re-read a 20 KB policy doc, but they
*always* read a failing check's error output and fix it on the very next tool call.

Just as important were the four traps I deliberately refused to build:

1. **No meta-lint scanning markdown for prose rules** (that only teaches agents to reword
   rules to dodge the linter).
2. **No bulk conversion sweeps** (convert a rule when it breaks or gets touched, not in
   the abstract).
3. **No harness hooks for judgment calls** (they drift into noisy false alarms).
4. **Keep the "why" right next to the check** so nobody games the letter of a lint while
   breaking its intent.

Prose still has a job. It's for the things code can't judge: taste, trade-offs, and when
to act. Everything else belongs in a test that speaks up the second someone gets it
wrong.
