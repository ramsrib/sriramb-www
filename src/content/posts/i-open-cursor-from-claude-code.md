---
title: "I open Cursor from Claude Code"
description: "In May 2025, I wrote that Claude Code could replace Cursor. It took me another eight months and a very long Sunday to find out."
pubDatetime: 2026-02-05T10:00:00-08:00
draft: false
tags: ["claude-code", "cursor", "workflow", "terminal", "agents"]
---

At the end of December, I wrote a strange note to myself.

With Cursor, almost anything felt possible, yet I wasn't enjoying my side projects anymore.
My theory was that I liked building things because it was hard. Now I was pointing Cursor
at files and telling it what to do, and it was doing most of the interesting work.

A month later, I spent twelve hours on a Sunday telling Claude what to do and had more fun
than I'd had in months.

## I was pretty happy in Cursor

I installed Cursor in May 2024, six weeks before Claude 3.5 Sonnet shipped in June. For
a long stretch after that, "Claude" and "Cursor" were basically the same word in my head.
The whole story is really about how fast the Claude models kept moving underneath the
editor.

On February 24, 2025, Anthropic released Claude 3.7 Sonnet alongside the Claude Code
research preview. I tried Claude Code a couple of weeks later, then went right back to
Cursor. Even inside Cursor, 3.7 felt like a jump. In March, I asked it to fill in one
function for an obscure library, and it figured out the proxy call and wired up the
neighboring function on its own. I'd only asked it to fill in one function. It had
figured out what I was going to do next.

Around that same month, I was complaining in my notes about having to remember long
filenames just to add them to Cursor's context. By May, I had a different problem. I'd
come back to an old chat and have to read through a bunch of code Claude had written to
remember how my own project worked.

On May 22, Anthropic launched Claude 4 (Sonnet 4 and Opus 4) and brought Claude Code to
general availability. I watched their demo of Claude Code spending 90 minutes building a
feature in Excalidraw from a single prompt. That night I wrote a line in my notes: *"my
take is claude code could replace need for cursor or devin."* Three days later I wrote
that I wanted to try spinning up multiple agents at once.

And then I stayed in Cursor for another eight months.

To be fair, I had very little incentive to leave. On November 24, Anthropic released Opus
4.5. Three days later, over Thanksgiving, I'd budgeted a week to migrate a project from
Next.js to React. Opus 4.5 finished it in a day. The biggest contribution I made was to
stop arguing with it about package versions.

Looking back, the models kept getting more autonomous while my habits stayed inside the
same editor window. Claude 3.5 Sonnet was built for inline edits and fast autocomplete.
Opus 4.5 could chew through an entire migration without much back-and-forth.

<figure>
  <img src="/images/cursor-to-claude-code/eight-months-later.svg" alt="Timeline tracking Claude model launches alongside my workflow: June 2024 Claude 3.5 Sonnet inside Cursor, February 24, 2025 Claude 3.7 Sonnet and Claude Code preview, May 22, 2025 Claude 4 and Claude Code GA when I predicted it could replace Cursor, November 24, 2025 Opus 4.5 finishing a week of migration in a day, and January 25, 2026 spending a full Sunday in Claude Code" />
  <figcaption>The models kept moving underneath Cursor until one Sunday in January finally flipped where I worked.</figcaption>
</figure>

## A Sunday with Claude Code

On Saturday, January 24, I installed Claude Code natively on my personal machine. The next
day, Sunday, I decided to spend the day using it on a side project I hadn't touched much in
months.

Over the next twelve hours, I sent more than a hundred prompts.

I spent the first couple of hours running `/init` in five places: the root of the project,
the backend, the frontend, the desktop app, and infra. Each got its own `CLAUDE.md`.

One of the things I asked Claude to do was check whether the links in emails sent by my
backend actually matched the routes in my frontend. Find the ones that didn't, fix them,
commit, and push. I hadn't told it which files to look at. Later that night, I didn't
even start in a file: I asked it to compare my retrieval setup against tool-based retrieval
and rewrite the whole thing after talking through the trade-offs.

Seven hours into that Sunday, my Mac ran out of disk space in the middle of a mobile
simulator build. Normally I'd have gone off on a little expedition through Finder and my
caches. Instead, I opened Claude Code in my home directory and typed: *"my disk is full,
can you help me to clean up files?"*

Fifteen minutes later, it had audited old `pyenv`, `uv`, `nvm`, and Homebrew installs,
cleared caches, and removed JetBrains tools I no longer used.

I'd been using Claude to fix email links a few hours earlier. Now it was uninstalling
JetBrains.

<figure>
  <img src="/images/cursor-to-claude-code/sunday-with-claude-code.svg" alt="Two-column record of Sunday January 25, 2026 showing five project directories, backend and frontend email link fixes, a highlighted home directory row for disk cleanup, and a retrieval pipeline rewrite" />
  <figcaption>Twelve hours in Claude Code on January 25. The highlighted row is the one that never belonged in a code editor.</figcaption>
</figure>

## What I liked about the terminal

I liked Cursor a lot when I was spending most of my time looking at code. Increasingly,
though, I wanted to have several conversations going at once, sometimes in completely
different parts of a project.

I found that awkward in Cursor. In the terminal, I could open another tab, `cd` into a
directory, and start another Claude session. I'd been doing some version of that with
shells for years. I'm sure I could have done a lot of this in Cursor. It just wouldn't
have occurred to me to use it that way.

Two days later, I was sketching out a rewrite of my notes and project tracker. One of the
requirements I wrote down was *"no sqlite - needs to be AI friendly."* I wanted Claude to
be able to poke around my notes the same way it poked around a codebase. A bunch of
markdown files in folders suddenly sounded like a pretty good database.

## Ten days later

Ten days after that Sunday, while weighing Go against Rust for a new project, I caught
myself thinking about which language Claude would have an easier time with. That was a new
consideration for me.

Three minutes later, still inside Claude Code, I wanted to glance at a few files. Without
thinking, I typed:

```text
!cursor .
```

For almost two years, I'd been opening a terminal inside Cursor.

Now I was opening Cursor from inside Claude Code.

I keep thinking back to that note I wrote in December. I sent Claude more than a hundred
prompts that Sunday. By my own theory, I should have been bored out of my mind.

What I actually missed was having an idea in the morning and seeing how far I could get
with it by dinner. I had plenty of those ideas sitting in my notes that I hadn't bothered
starting.

I have a different problem now. I keep losing track of which terminal tab is doing what.
