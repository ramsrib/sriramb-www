---
title: "ccmeter"
tagline: "Two meters: what's left of your AI subscriptions, and how full the context window is."
description: "ccmeter watches your Claude, Codex, and Gemini subscription budgets side by side; ctxmeter watches the context window."
repo: "https://github.com/ramsrib/ccmeter"
language: "TypeScript"
status: "active"
install: "brew install ramsrib/tap/ccmeter"
order: 9
---

Two small meters for people living across Claude Code, Codex, and Antigravity, answering
two versions of the same question: *do I have room to start this?*

**`ccmeter`** tracks all three subscription pools side by side (5-hour windows, weekly
budgets, and credit spend once you're past them) so you know which model has headroom
before kicking off something long.

**`ctxmeter`** tracks the current session's context window, and therefore how close you
are to an auto-compact. Different budget, same question.
