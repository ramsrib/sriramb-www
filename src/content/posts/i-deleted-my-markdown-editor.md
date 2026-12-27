---
title: "I deleted my Markdown editor"
description: "On Tuesday I landed 53 commits perfecting the TextKit 2 editor inside Folio. Twenty-seven hours later I deleted 10,611 lines and made the app read-only."
pubDatetime: 2026-12-17T10:00:00-08:00
draft: false
tags: ["folio", "macos", "swift", "ai-agents", "open-source"]
---

<figure>
  <img src="/images/folio-reader/fifty-three-commits-on-tuesday.webp" width="1500" height="1000" alt="Ink and watercolour drawing of an engineer in an orange hoodie, smiling with relief as he lets an absurdly complicated brass typewriter with quill arms, gears and loose springs drop into a big bin. In his other hand he holds a simple open book. Behind him a small orange robot sits at a desk, happily writing page after page." />
  <figcaption>It got 53 commits on Tuesday.</figcaption>
</figure>

Back in June, I started building [Folio](https://github.com/ramsrib/folio), a native
Swift Markdown app modeled loosely on Obsidian. Read-first, files on disk, macOS and iOS
from day one, with a full TextKit 2 Live Preview editor underneath.

This Tuesday afternoon, between 3:21 PM and 6:01 PM, I landed **53 commits** (`+6,310`
lines across 82 files) perfecting that editor.

Incremental TextKit 2 paragraph restyling so typing stayed silky smooth. Live Preview
syntax highlighting in place. Single-character delimiter edits across tilde fences and
CRLF frontmatter. Conflict-preserving saves that preserved symlinks and BOMs. Flush on
quit. Wikilink rename rewriting. Full Swift 6 concurrency, iOS 27 simulator support, and
a 493-line `SaveSafetyTests.swift`.

At 6:01 PM on Tuesday, I tagged `v0.6.0`.

Twenty-seven hours later, at 9:04 PM last night (`6a4bbe7`), I deleted the entire editor.

## 10,611 lines gone in one commit

Along with the editor, I deleted the entire custom TextKit 2 reading pipeline, the entire
iOS app, and all seven editor and save-safety test suites I had just finished polishing
the afternoon before:

- Entire `Editors/` directory: **-1,260 lines** (6 files).
- Custom TextKit 2 reading pipeline and hand-rolled Markdown parser: **-3,390 lines**
  (9 files).
- Entire iOS target and tests: **-948 lines** (8 files).
- Editor, rename, parser, and `SaveSafetyTests.swift`: **-1,665 lines** (7 files).
- Stripped write, autosave, and conflict recovery out of `VaultStore`: another **~3,000
  lines** trimmed across views and store code.

Total removed in one commit: **10,611 lines across 94 files**. Excluding the vendored
offline `mermaid.min.js` bundle, the replacement app is **2,726 authored lines smaller**
than what it replaced, and it does far more of what I actually need.

## Humans read what agents write

Standing back from Tuesday's 53 commits, the absurdity was hard to ignore.

I had just spent an entire afternoon fighting TextKit 2 caret geometry and autosave
conflict races for an editor I barely type in anymore.

Six months ago, I built Folio assuming *I* was writing Markdown notes in a personal vault.
Today, almost every Markdown file I open (specs, design docs, proposals, runbooks,
postmortems, and standalone HTML reports) was written, organized, and versioned by a
coding agent inside a git repository.

I don't open those files to edit paragraphs by hand. I open them outside the terminal to
**read them comfortably, see what the agent just changed, and send crisp feedback back
into the agent session**.

Once I admitted that, every painful part of V1 evaporated.

## Why I killed the iOS app too

Deleting the iOS target wasn't an afterthought. It was the end of a six-month wall I kept
running into.

When I started Folio in June, I wanted the classic setup: read and write my Markdown
notes on my Mac, and pull up the same files from my pocket on iOS. Every way I tried to
get past that mobile wall ran straight into the platform.

On macOS, Folio opens any git repository and its sibling agent worktrees straight off
disk, with `FSEvents` reloading the page the moment an agent writes to a file. On iOS,
the sandbox forces you through a cloud folder picker and security-scoped bookmarks
pointed at iCloud Drive, which never matched where my real Markdown actually lived. My
file watcher on iOS sat there as a no-op stub from day one. Even on Tuesday afternoon, I
was still writing stale-bookmark renewal and background-kill recovery code so edits
wouldn't disappear if iOS suspended the app, all for a target that hadn't even left the
simulator.

Other workarounds hit their own walls. Pushing Markdown one-way into a cloud database
just dumped flat, unorganized files disconnected from git. Trying to sync local and
encrypted git repositories onto a phone kept turning a simple reading problem into a
fragile sync problem.

Eventually I stopped trying to sync my files onto my phone at all, and my whole approach
flipped.

Instead of building yet another mobile interface for *me* to browse repositories from my
pocket, I focused on making my **agents** accessible from my pocket, and building clean
interfaces for the agents to search and read those local repos on my Mac. When I'm away
from my desk, asking an agent to pull up a note or summarize a spec beats fighting iCloud
folder pickers every time.

## What deleting both unlocked

Throwing away every write path meant zero autosave races against an agent editing the
same file on disk, zero conflict dialogs, and zero rename-rewriting bugs. On the rare
occasion I actually want to edit a file by hand, **`⌘E`** hands it straight to my
external editor (74 lines of code instead of 3,000).

Keeping all window chrome native SwiftUI and AppKit (tabs, sidebar, palettes, find bar,
gestures), I replaced my hand-rolled parser and TextKit 2 views with `apple/swift-markdown`
(`cmark-gfm`) rendering into a single persistent local `WKWebView` per window. Immediately,
everything TextKit 2 fought me on started working cleanly: wide comparison tables with
sticky first columns, theme-matched offline Mermaid diagrams, crisp ASCII diagrams, and
sandboxed local `.html` reports.

And because Folio now knows it lives inside agent git repositories rather than an iCloud
notes vault, I could build the things I actually missed:

- **Lock-free git status and worktrees.** Every `git` call runs with
  `GIT_OPTIONAL_LOCKS=0` so Folio never takes `.git/index.lock` and never collides with
  an agent committing in the background. A worktree switcher lets me hop between `main`
  and active agent branches, with `M`, `A`, and `?` badges in the sidebar.
- **Rendered inline diffs (`⌘D`).** Word-level diffs rendered straight inside the
  formatted Markdown against uncommitted changes, the previous commit, or **Since
  Opened** (everything the agent rewrote while I had the tab open).
- **The read-to-agent feedback loop.** Pressing **`⇧⌘C`** copies a selected quote along
  with its exact repo path, nearest heading, and line range (`docs/plan.md (§ Summary,
  L24-28)`) ready to paste back into Claude or Codex. Clicking any `file:line` reference
  in a doc opens a quick in-window code preview.
- **Headless visual layout tests.** Because agents maintain Folio too, `VisualLayoutTests`
  renders real pages in a headless `WKWebView` and checks layout invariants automatically.

A tiny 31-line `DocumentSource` protocol still leaves the door open if I ever want a
remote phone reader later, without carrying a half-working iOS app today.

It felt mildly ridiculous deleting a 493-line save-safety test suite twenty-seven hours
after writing it. It felt even better opening a spec an agent just updated, hitting `⌘D`
to read the diff in formatted prose, and knowing my reader can never fight the agent over
the file again.
