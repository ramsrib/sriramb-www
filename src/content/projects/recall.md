---
title: "Recall"
tagline: "Local hybrid search over every Claude Code, Codex, and Antigravity session you've run."
description: "Recall indexes your Claude Code, Codex, and Antigravity transcripts into one local SQLite store and answers natural-language or keyword queries from the terminal."
repo: "https://github.com/ramsrib/recall-cli"
language: "Go"
status: "active"
install: "brew install ramsrib/tap/recall"
order: 3
---

You solved this before. Six weeks ago, in a session you can't find.

Claude Code, Codex, and Antigravity write every session to disk, then give you no way to
search across them. Recall indexes all three into one local SQLite store and answers
questions from the terminal using chunk-level hybrid semantic *and* full-text ranking,
so it finds the session whether you remember the exact error string or only what you
were trying to do.

Single Go binary with a brute-force vector scan and local embeddings. No cloud service
anywhere in the retrieval path; your transcripts stay on the machine.

There's also a [macOS app](https://github.com/ramsrib/recall-app) for browsing and
reading sessions when you'd rather not be in the terminal
(`brew install --cask ramsrib/tap/recall-app`).
