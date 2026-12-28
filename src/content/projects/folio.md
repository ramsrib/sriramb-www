---
title: "Folio"
tagline: "A read-only, git-aware Markdown and HTML reader for macOS."
description: "Folio is a calm, read-only Markdown reader for macOS with lock-free git worktrees, inline diffs, and quote citations built for reviewing docs your agents write."
repo: "https://github.com/ramsrib/folio"
language: "Swift"
status: "active"
install: "brew install --cask ramsrib/tap/folio"
order: 2
---

Agents now write most of the documents in my repositories. I mostly read them. Every
Markdown app I tried was built the other way around: authoring first, reading as an
afterthought.

Folio started with an editor too, until I [deleted it](/posts/i-deleted-my-markdown-editor/).
Now it is 100% read-only, so it can never fight an agent over autosaves or file locks.
It opens git repositories and agent worktrees in place, renders wide tables, Mermaid
diagrams, and local HTML reports cleanly, shows inline diffs (`⌘D`) against what the
agent just rewrote, and copies selected quotes with exact `file:line` references
(`⇧⌘C`) straight back into an agent prompt.

If I actually want to edit a file by hand, `⌘E` hands it to my external editor.
