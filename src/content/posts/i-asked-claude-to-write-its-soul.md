---
title: "I asked Claude to write its soul"
description: "I uninstalled OpenClaw on a Tuesday. By Sunday, I was reading its source code with Codex and asking Claude to write its own SOUL.md."
pubDatetime: 2026-02-26T18:00:00-08:00
draft: false
tags: ["ai-agents", "claude-code", "codex", "openclaw", "workflow"]
---

Less than three weeks after I ended [my last post](/posts/i-open-cursor-from-claude-code/)
complaining that I couldn't keep track of my terminal tabs, I had a different problem:
every fresh Claude Code session still woke up with amnesia.

After spending the weekend giving my project's root agent memory and identity in plain
markdown files, I opened a fresh session at 8:30 this past Sunday night to wake it up for
the first time. Borrowing the summoning line from *Solo Leveling*, I typed one word:

```text
Arise
```

Instead of waiting for me to re-explain my personal second-brain project from scratch,
Claude loaded its identity from markdown, checked a shared task queue across the backend,
frontend, and mobile apps, found all fourteen pending tasks, figured out which ones it
owned, and greeted me:

> Good morning, Sriram.

It clearly still didn't have a clock. Everything else worked.

<figure>
  <img src="/images/file-based-agent-identity/arise.webp" width="1500" height="1000" alt="Watercolour of someone in an orange hoodie thrusting out an arm over a laptop at 8:30 at night and saying Arise. Shadow knights kneel in dark green smoke, and in front of them a small orange robot waves, holding a stack of paper labelled 14 tasks, and says Good morning, Sriram." />
  <figcaption>How it felt, roughly.</figcaption>
</figure>

Getting from blank-slate terminal sessions to that moment started with a tool I had
uninstalled five days earlier.

## I uninstalled OpenClaw before I understood it

Somewhere in the middle of that twelve-hour Sunday with Claude Code last month, I
also installed Clawdbot, which later became OpenClaw. Two days later I wrote a line in my
notes that stuck with me: *"Like Clawd Bot, I want to build a memory system that captures
everything."* Right next to it, I wrote *"no sqlite - needs to be AI friendly."*

On February 1, I was still writing in my notes that I didn't quite get OpenClaw.

A couple of weeks later, I gave it a real try. I got the daemon running on my Mac, paired
it with Telegram, and sent it a few messages. The next day, the local gateway stopped
responding.

On Tuesday, February 17, I spent about ten minutes running `openclaw doctor` and digging
through `gateway.err.log`, gave up, and uninstalled the whole thing.

Five days later, I was installing it again.

That Sunday morning, I repaired the install, cloned OpenClaw, opened Codex, and started
asking it questions about the source code. I was particularly interested in what happened
when a new conversation started. How did it know who it was talking to? What did it
remember from the last conversation?

I kept coming back to a handful of markdown files in the workspace. One of them was called
`SOUL.md`.

I really liked what Peter Steinberger and the OpenClaw folks had done here. I'd been
thinking about how to build a memory system for weeks, and here was a big part of one I
could open in a text editor. I already spent most of my day inside Claude Code and Codex.
I wondered how much of this I could get working there.

## I was still designing the CLI for myself

I'd actually spent the previous day, Saturday, working on a related problem.

My personal project had grown across separate backend, frontend, desktop, and mobile
repositories, and keeping coding sessions aligned in my head was falling apart. I was
writing a little command-line tool so the agents could assign tasks to each other.
Naturally, the first thing I did was make the output look nice in my terminal.

Halfway through, I realized I was unlikely to ever run most of these commands myself.

I asked Codex to make compact JSON the default, stripped out redundant subcommands so
there was only one way to do each thing, and even went through the README deleting labels
like *"happy path"* from the examples. On Sunday afternoon, I wired each sub-project to
that shared task queue through a small session-start hook and a shared skill.

There was one particular terminal tab I kept coming back to, though. It sat open at the
project root, where I could see all the pieces at once and think through what to build
next. Every time I started a fresh session there, I had to explain a surprising amount of
my own project all over again.

## Four markdown files

I didn't want to dump everything I knew about the project into `CLAUDE.md`. That file was
already getting longer every time I learned something new about working with Claude, and
every extra line sat in the context window on every message.

I ended up keeping the agent's introduction in `CLAUDE.md` under 25 lines and pointing it
at four other markdown files read only when needed.

<figure>
  <picture>
    <source media="(max-width: 640px)" srcset="/images/file-based-agent-identity/what-claude-reads-phone.svg" />
    <img src="/images/file-based-agent-identity/what-claude-reads.svg" alt="A short CLAUDE.md points to four files read when needed, covering identity, memory, responsibility and working principles, with omitted files listed below." />
  </picture>
  <figcaption>The introduction took fewer than 25 lines.</figcaption>
</figure>

I already had documents describing what I wanted to build and why. I was curious what those
notes would look like written from the other side of the conversation. What was this agent
responsible for? What could it decide on its own? When did I want it to come back and ask
me?

I only did this for the orchestrator session at the project root. The individual coding
agents inside each sub-project didn't need a soul; they just got a name, a task label, and
instructions for using the CLI.

Incidentally, I didn't write `SOUL.md` myself.

I told Claude what I had in mind and asked it to write its own. One line it drafted made
me pause and leave it untouched: *"The day I can act independently will come from earned
trust, not a configuration switch."*

<figure>
  <img src="/images/file-based-agent-identity/writes-its-soul.webp" width="1500" height="1000" alt="Watercolour of a small orange robot sitting on a pile of books at a desk, writing in a large notebook with a bookmark labelled SOUL.md, while someone in an orange hoodie reads over its shoulder with a hand on their chest." />
  <figcaption>I made a few edits afterwards.</figcaption>
</figure>

I read through the four files, made my edits, committed them, and opened a fresh terminal.

That's when I typed `Arise`.

## My frontend agent picked a database column

About an hour later, I watched two of the agents use the task queue together for the first
time.

The frontend tasks agent needed something from the backend API. It filed a task for the
API agent and, while it was at it, specified the exact database column and what the API
response should look like.

By the time I looked, the API agent was busy implementing it without questioning any of
it.

I reverted the code.

Before going to bed, I changed the instructions. I wanted a handoff task to describe the
**need**, and leave the implementation to the agent that owned that codebase. Anything that
involved an architectural decision went into a separate review queue before anyone wrote a
line of code.

## Shared soul, swappable mind and body

On Monday, I realized I'd just spent a good part of Sunday using Codex to help me build
something that only Claude Code knew how to use.

Most of the instructions for finding the files and using the task queue lived inside
`.claude/`, including the skills I'd already started writing for repeatable jobs like
deploys and calling the task CLI. In my head, skills were for *how* to do a procedure,
while the four root files were for *who* the agent was and what it knew. Either way,
putting them inside `.claude/` meant I could open Codex in the exact same directory and
it wouldn't know where to start.

I started thinking of the four markdown files as the agent's soul. The model was its mind,
and the program running it was its body. I wanted to be able to swap the last two without
having to introduce myself all over again.

<figure>
  <picture>
    <source media="(max-width: 640px)" srcset="/images/file-based-agent-identity/what-changes-between-sessions-phone.svg" />
    <img src="/images/file-based-agent-identity/what-changes-between-sessions.svg" alt="Claude Code and Codex CLI can use different models while sharing the same four markdown files and task queue." />
  </picture>
  <figcaption>I wanted to switch terminals without having to introduce myself again.</figcaption>
</figure>

The fix wasn't a new framework. It was refusing to hide anything important inside
runtime-specific folders. The four markdown files at the project root and the plain CLI
became the source of truth; `.claude/` (or an `AGENTS.md` pointer for Codex) stayed a thin
adapter.

Around the same time, Claude Code has been rolling out its own built-in auto-memory,
saving notes locally under `~/.claude/projects/<project>/memory/`. I haven't been
following those experiments closely, and even after noticing a few of those files quietly
showing up on my Mac, they run straight into the exact problem I just hit on Monday:
tool-private memory lives inside Claude's own folder on a single machine, invisible to
Codex, out of version control, and stranded whenever I switch to a different machine
where the repo is checked out. Keeping `SOUL.md`, `MEMORY.md`, `RESPONSIBILITY.md`, and
`PRINCIPLES.md` in plain git-tracked markdown at the project root means every machine,
every harness, and I are all looking at the same memory instead of separate private
notebooks.

Three days later, I tried the exact same four-file layout in a completely separate domain
to see if it was a one-off trick. Even the growth section inside `PRINCIPLES.md` carried
over, giving the new agent a place to record lessons instead of staying frozen at day one.

There was one thing OpenClaw had been doing for me that I'd conveniently left out.

My agents could remember what I'd been working on, find their tasks, and assign work to
each other. I still had to open a terminal and press Enter.

I'd gone to quite a bit of trouble to avoid running a background daemon.

I was beginning to see why Peter had one.
