---
title: "Temple"
tagline: "One native macOS window for Claude Code, Codex, and Antigravity sessions."
description: "Temple organizes your Claude Code, Codex, and Antigravity sessions by project, local and over SSH, with live program status and a CLI for agents to drive each other."
repo: "https://github.com/ramsrib/temple"
language: "Swift"
status: "active"
install: "brew install --cask ramsrib/tap/temple"
order: 1
---

Once you run more than a couple of coding agents, the sessions become the thing you
lose. They live in terminal tabs across machines, they're named after nothing, and
finding the one you were in twenty minutes ago means squinting at a tab bar.

Temple organizes Claude Code, Codex, and Antigravity sessions by project, both local and
over SSH, and keeps them all a click away. Full `libghostty` terminal, not a transcript
viewer, so every agent behaves exactly as it does anywhere else.

The two parts I live on: honest `OSC 7501` status lights showing which agent is working
or waiting on me, and `temple sessions` commands so agents across different model
families can open tabs and wait on each other.
