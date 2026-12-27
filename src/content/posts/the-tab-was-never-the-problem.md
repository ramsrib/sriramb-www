---
title: "The tab was never the problem"
description: "I built Temple to run Claude Code and Codex in real terminals grouped by project. Two weeks in, I realized I spend my day staring at a tiny status dot."
pubDatetime: 2026-07-23T21:00:00-07:00
draft: false
tags: ["temple", "ai-agents", "macos", "swift", "workflow"]
---

<figure>
  <img src="/images/temple-part1/one-of-these-tabs.webp" width="1500" height="1000" alt="Ink and watercolour drawing of an engineer in an orange hoodie leaning toward a big screen on a small desk. The screen shows five tidy rows with status dots, but a silly, overflowing bunch of tabs sticks out of its top edge. He squints up at the tabs, his hand hovering unsure above the mouse." />
  <figcaption>The dashboard says it&rsquo;s one of these.</figcaption>
</figure>

Last month I forked Warp into [Tarp](/posts/forking-warp-into-tarp/) to get a clean,
private terminal back. Even while writing that post, I already suspected a flat row of
tabs wouldn't hold up once I was juggling ten or fifteen coding agents at once.

I tried patching around flat tabs first. On July 2, I wired up `tarp-rename`, a small
`launchd` script that checked what each Claude Code and Codex session was doing every
minute and renamed my Tarp tabs to match. The next day I wrote
[Raven](https://github.com/ramsrib/raven), a Go TUI dashboard that sorted my live sessions
into active, waiting, idle, and parked.

That gave me a dashboard tab telling me which of my other fourteen terminal tabs I needed
to go hunt down.

What I actually wanted was simple to picture and hard to find. Codex desktop had the one
layout idea I loved: a sidebar grouped by project. Other tools were either terminal-only
on top of `tmux` (meaning another set of shortcuts to memorize), still very early, or
single-vendor chat windows. I wanted a native Mac app with a project sidebar where every
tab was a real terminal running whichever CLI agent I felt like opening.

So on July 10, I started building [Temple](https://github.com/ramsrib/temple).

## I wanted a real terminal

My first thought was stripping Tarp down *again* and reshaping it into a project-grouped
agent manager. That felt backwards right away: ripping out half a terminal codebase just
to turn it into a different kind of app was way more work than starting clean.

So I decided to build from scratch, with one non-negotiable rule from commit one: Claude
Code and Codex had to draw their own terminal UIs instead of me painting a fake chat
window over parsed logs. Both CLIs change their interfaces constantly, and I had zero
interest in reimplementing half a terminal to keep up.

Looking at the options for an embeddable terminal core, `libghostty` stood out. It's
modern, well-maintained, and works across operating systems (rendering straight into a
native Metal `NSView` on macOS and a GTK widget on Linux).

Hosting that native `NSView` also pushed the shell toward Swift, AppKit, and SwiftUI
instead of a webview or Rust GPU toolkit, and honestly I was glad for the excuse. After
fighting Tauri's window management on other projects, native macOS window management felt
like a breeze.

A few Day 1 constraints kept the scope tight: opening a tab launches `claude` or `codex`
directly in that folder (so I don't type `claude` ten times a day), a "project" is just a
working directory with zero git or worktree machinery inside Temple, and Temple reads the
session files Claude and Codex already write to disk (`~/.claude/projects/` and
`~/.codex/sessions/`) strictly read-only.

## Day one wasn't the app

On paper, July 10 looks fast: first commit at 10:32 AM, `v0.1.0` tagged at 10:15 PM after
94 commits. When I tagged it that night, I hadn't even used it for real work yet.

The next morning I opened it from bed for my first real session and immediately spent
three hours fixing bugs. I had written code to restore my open tabs on launch, while also
wiring `⌘Q` to close every tab on the way out, erasing the exact list it was supposed to
save. `Shift+Return` submitted my prompt instead of inserting a newline, and `⌘K` typed
straight into the agent sitting behind the command palette.

That morning set the pattern for the last two weeks. Across nine releases (`v0.1.1`
through `v0.1.9`) and nearly two hundred commits, Temple only became livable by using it
all day and fixing whatever got in my way: moving tabs into the title bar, adding a `⌘P`
project switcher that feels like `⌘⇥`, adding `⌘⇧T` to reopen tabs I closed by accident,
and fixing a layout bug where the tab strip squished itself off the right edge of the
window after waking from sleep. I also had to give tabs a fixed width because agents
constantly rewrite their terminal titles, which kept making the tab I was trying to click
jump sideways right out from under my mouse.

Getting `v0.1.0` to launch took one day. Getting a version I can live in all day without
fighting it is the real work.

## My turn

On July 18, about a week in, I caught myself making the same loop through six or seven
tabs: read a question, make a call, hit Return, jump to the next tab.

Grouping sessions by project cleared the visual clutter, which helped. Still, the order I
visited tabs had nothing to do with which project they belonged to. It was entirely about
which agent was blocked waiting for a decision from me.

My day had shifted from writing code to routing decisions so the agents could keep moving,
and the single pixel I stared at most inside Temple was the tiny status dot next to each
tab.

Right now, that dot is still a polite guess. If the terminal title changes or I hit
Return, Temple assumes the agent is working. If the terminal rings its bell, it assumes
the agent stopped. Fifteen seconds of quiet marks it idle.

Two weeks in, I haven't gone back to flat tabs once. I know the terminal rang a bell; I'm
just the one who decided that meant it was my turn.
