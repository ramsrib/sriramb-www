---
title: "I put Claude next to my pods"
description: "Last night I embedded the Claude Code SDK inside a k9s-style Kubernetes terminal app. The agent loop took 153 lines of Python and four minutes; the UI took the rest of the morning."
pubDatetime: 2026-01-30T12:00:00-08:00
draft: false
tags: ["kpilot", "kubernetes", "claude-code", "python", "open-source"]
---

<figure>
  <img src="/images/kpilot/back-to-row-zero.webp" width="1500" height="1000" alt="Ink and watercolour drawing of a tired engineer in an orange hoodie at a small desk, chin on one hand, pressing the same key again and again. On the left of the big monitor is a list with the black selection bar stuck on the top row. On the right a small orange robot happily inspects a few cubes through a magnifying glass." />
  <figcaption>One of us is making progress.</figcaption>
</figure>

On Sunday I spent the whole day inside Claude Code. By Thursday night I wanted to see what
happened if I put Claude Code *inside* another terminal app.

I love `k9s` for how simple and intuitive its shortcuts feel (which says a lot about
Kubernetes's own design too, how coherently everything fits together). I spend plenty of
time in it flipping between pods, logs, and `describe` output trying to figure out why a
container keeps crash-looping. I wanted to be able to highlight a pod in that same live
table and just ask what's wrong with it.

At 10:56 PM last night I created a scratch folder called `k9s-with-llm`. Twenty-three
minutes later I renamed it [kpilot](https://github.com/ramsrib/kpilot) and pushed the
first working version to GitHub.

## Claude was the easy part

The `claude-code-sdk` Python package rides directly on top of the local `claude` CLI, so
it uses my existing Claude Code subscription with no separate API key to wire up.

The entire agent loop (`kpilot/agent/loop.py`) came out to **153 lines of Python**
wrapping `claude_code_sdk.query()`. I compiled it four minutes after creating the folder
and haven't touched it since.

The rest of the app is Textual and the official Python `kubernetes` client: 1,380 lines
total, zero tests, and fourteen `.pyc` files sitting in Git because I hadn't gotten around
to writing a `.gitignore` yet.

On the left is a live table of pods polling the cluster every five seconds, completely
independent of the LLM. Hit `c` on a pod and a Copilot panel opens on the right. Ask why
it's crash-looping, and Claude runs real `kubectl` commands, logs every tool call in a
strip along the bottom, and streams its explanation back into the panel.

Three minutes after pushing that first commit, I already hated the numbered `1` to `5`
tabs I'd built and rewrote the navigation into familiar `k9s` keybindings (`:` for
commands, `/` to filter, `d` to describe, `l` for logs).

This morning I fixed a funny Textual bug where the input box had a default border inside a
one-row height, leaving zero room for the actual text I was typing, and added ConfigMaps,
Secrets, PVCs, and Events.

## What a 12-hour prototype gets away with

It's lunchtime now, and looking at what I just pushed, you can definitely tell which half
of this app was built in four minutes and which half was thrown together between 11 PM and
noon.

Pressing `d` in `k9s` runs `kubectl describe` on the selected resource. In kpilot,
pressing `d` opens the Copilot panel and asks Claude to run `kubectl describe` for me.
Because I grab the resource name from column zero of the table, and column zero in the
Events view is the event type, pressing `d` on an event asks Claude to run:

```text
kubectl describe event Normal
```

Context switching has a similar quirk. Typing `:ctx` switches the Kubernetes client inside
my Python process without touching `~/.kube/config`, so the table on the left can be
showing one cluster while Claude's Bash tool keeps investigating the old one. And Claude
runs with `permission_mode="bypassPermissions"`, so my entire "read-only" guarantee is
just asking nicely in the system prompt.

I'm still not sure a custom TUI actually beats keeping `k9s` and `claude` open side by
side in two terminal panes. Every five seconds the resource table refreshes and yanks my
cursor right back to row zero.

Still, the part I expected to spend all night wrestling with turned out to be a 153-line
library call. The terminal UI is the part still fighting me.
