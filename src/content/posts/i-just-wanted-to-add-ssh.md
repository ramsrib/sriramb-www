---
title: "Adding SSH to Temple took 253 commits"
description: "Three months into using Temple, daily use surfaced 5,081 open file descriptors, a libghostty pointer-reuse bug, and a small SSH feature that turned into 253 commits."
pubDatetime: 2026-10-18T22:00:00-07:00
draft: false
tags: ["temple", "macos", "swift", "libghostty", "ssh"]
---

<figure>
  <img src="/images/temple-part2/all-this-for-one-sidebar.webp" width="1500" height="1000" alt="Ink and watercolour drawing of an engineer in an orange hoodie at a small wooden desk, one hand on the trackpad of an ordinary laptop that shows a few plain rows. Behind the laptop hundreds of paper file folders rise in a huge pile that curls over his head like a breaking wave. He looks up at it, tired and faintly amused." />
  <figcaption>All this for one sidebar.</figcaption>
</figure>

Back in July, [Temple](/posts/the-tab-was-never-the-problem/) felt pretty close to done:
native Swift, embedded `libghostty`, a project-grouped sidebar, and read-only scans of
Claude Code and Codex session files straight off disk.

For months I'd been running coding agents across multiple machines, and my setup kept
growing. Adding more compute to scale the agents was easy; managing them across machines
wasn't. My local sessions lived neatly inside Temple, while remote sessions on my Linux
box still lived inside `tmux` in plain terminal tabs, and jumping between the two felt
clunky.

I usually try to resist an idea like adding SSH for as long as I can, until one day it
wins and takes over. For a while I experimented with other ways to distribute load across
machines, even running local orchestration agents that talked to remote agents as proxies
for me. Eventually the idea won, and I asked a simple question: how hard would it be to
add SSH support so remote Claude and Codex sessions could live inside Temple too?

Before I could even get to SSH, though, three months of living inside Temple (37 open
tabs, nine days of uptime, and more than four thousand session transcripts on disk)
caught up with me first.

## Nine days in

First, my collapsed sidebar started popping open by itself whenever I dragged files or
tabs. I had told SwiftUI to disable spring-loading, except AppKit's underlying
`NSSplitViewItem` still ships with `isSpringLoaded = true`, so I had to walk the split
view delegate to clear it and re-apply the fix every time SwiftUI rebuilt the controller.

Second, a terminal tab in one project would occasionally grab the title of a terminal in
a completely different project. Tracing into `libghostty` turned up a pointer-reuse race
inside a single tick: Surface A queued a `set_title` message, exited, and got freed;
Surface B was allocated at A's exact memory address; when the queue drained, `libghostty`
checked whether that pointer belonged to a live surface, and it did. Fixing it meant three
strict lifecycle rules in Swift (never free inside a drain, drain after every free, defer
new surfaces while draining).

Third, with 37 open tabs, Temple was burning 25 to 55% CPU even while I was looking at a
different tab. Even when hidden tabs were marked occluded, stock `libghostty` v1.3.1
kept rebuilding hidden frames on every output line. Backporting a 14-line upstream
Ghostty commit dropped a 21-surface benchmark from **39% down to 5%** of a core.

## 5,081 open file descriptors

The bigger wall wasn't the terminal renderer at all. It was my Day 1 storage design.

With 4,116 session logs across 42 projects, Temple was holding **5,081 open file
descriptors** (over four thousand of them watching individual files) and rewriting a 2.2
MB JSON cache every five seconds just to render 337 rows in my sidebar. Automated subagent
runs were flooding the list too, including 42 Codex subagent rollouts showing up as
duplicates of their parents because my parser read the root session ID instead of the
thread ID.

In July I had decided the transcripts on disk were the database. When I tried to add SSH
support on October 3, that assumption fell apart immediately: because Temple built its
sidebar from local `.jsonl` files on disk, a remote session whose transcript wasn't on my
Mac could never even get a row. So I paused SSH to fix the foundation first.

SQLite became the source of truth for sessions (populated directly by the tab itself),
while Temple reads local transcripts on disk only as optional detail for titles, previews,
and message history. One FSEvents stream replaced four thousand per-file watches, and
full-disk browsing moved to the on-demand History view (`⌘Y`). I'd already worked through
a very similar FSEvents pattern while building
[Folio](/posts/i-was-running-errands-for-agents/); one of the unexpected upsides of
spreading myself wide across different side projects is how often the fundamentals
transfer across domains. On a clone of my real session store, the numbers dropped off a
cliff:

- **Open files:** 5,081 down to 47 (and 12 in the release build).
- **CPU:** 50 to 53% down to 2.8% under live writes (under 1% steady state).
- **Launch index:** 9.0 seconds down to 1.3 seconds warm.
- **Memory:** 326 to 505 MB down to 36 to 38 MB.

Along the way I also caught a funny Recents bug: quitting Temple made every open Claude
session write a little bookkeeping to disk on exit, so the next morning week-old sessions
were sitting at the top of my Recents list like I'd been working on all of them right
before bed.

## Back to SSH

With the local database plumbing solid, I came back to SSH on Friday to connect my remote
Linux box straight into Temple.

The SSH side went smoothly. Temple uses my existing `ssh` config, reuses a `ControlMaster`
connection for quick queries, and runs a hidden `tmux -L temple` server on the remote host
so agents survive laptop sleep, Wi-Fi drops, and quitting Temple.

What ate my whole weekend wasn't SSH. It was a single throwaway sentence from my July 10
design notes:

> Codex mints its own UUID; the launch layer just needs a small reconciliation watcher.

Open two new Codex tabs in the same folder on a remote Linux box, and two new rollout
files appear on disk. Because Codex's background server writes both files rather than the
pane process Temple spawned, matching which file belongs to which tab fell apart. Earlier
Temple had put the wrong title on a tab; now it risked attaching the wrong *session* to
one.

Friday turned into 166 commits. Saturday added 47 more across nine revisions of the remote
design doc.

## 1:05 AM

At 1:05 AM on Sunday morning, I stopped piling on point fixes and committed one line:

```text
Freeze region I (remote Codex identity lifecycle): no point fixes until the model test exists
```

Between 2:19 and 3:06 AM, I reverted four of my recent attempts in a row.

Today I shipped `v0.6.0`, **253 commits** into the weekend. Temple now checks whether the
pane process holds an open rollout file; if not, it auto-links only when a single new
Codex session appeared in that folder since the tab opened, I've typed into it, and no
other pending tab overlaps (showing a banner when it does). For anything ambiguous, I
stopped trying to be clever and just ask:

*Is this the session?*
