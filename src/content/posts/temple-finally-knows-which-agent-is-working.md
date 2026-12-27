---
title: "Temple finally knows which agent is working"
description: "Five months into Temple, I patched Ghostty for OSC 7501 so three harnesses could report their own state, then gave the agents a CLI to wait on each other."
pubDatetime: 2026-12-24T20:00:00-08:00
draft: false
tags: ["temple", "ghostty", "ai-agents", "macos", "cli"]
---

<figure>
  <img src="/images/temple-part3/which-one-is-working.webp" width="1500" height="1000" alt="Ink and watercolour drawing of an engineer in an orange hoodie leaning back in a wooden armchair with a cup of coffee, watching two robots in a window with two panes. The orange robot has handed over a long scroll and waits with its chin in its hands. The green robot is writing on it, with a bright orange light bulb glowing on top of its head." />
  <figcaption>For once, I know which one is working.</figcaption>
</figure>

Back in July, I ended my first post about [Temple](/posts/the-tab-was-never-the-problem/)
by admitting the tiny status dot next to each tab was still a polite guess. Title changed
or Return pressed meant working; terminal bell meant stopped; fifteen seconds of quiet
meant idle.

For five months, I lived with that guess while everything around it kept growing.

Last month I added a third harness, Antigravity (`agy`), alongside Claude Code and Codex.
Now Temple had three harnesses with three incompatible ideas of session identity: Claude
Code accepts a session ID up front, Codex mints its own rollout UUID on disk, and
Antigravity doesn't create a conversation at all until you send the first prompt. Around
the same time, I finally stopped macOS from nagging me with Keychain prompts by deleting
the code that read Claude's Keychain credentials and just asking each CLI for its own
usage instead, and wired clipboard screenshots over SSH so `⌘V` copies the image to the
remote host and pastes the path into the prompt.

All of that was nice. The dot was still guessing.

## I patched Ghostty for a status light

In early October, Mitchell Hashimoto published the Program Status Protocol (`OSC 7501`),
an escape sequence letting a terminal program tell the terminal directly when it's
working, blocked on permission or a question, done, or errored. By early December, all
three of my harnesses spoke `OSC 7501`.

I had been waiting on Ghostty's next stable release for months (`v1.3.1` shipped back in
March, and `v1.4.0` didn't land until late October). When I upgraded Temple to Ghostty
`v1.4.0` on December 4, I finally retired my old CPU patch from
[October](/posts/adding-ssh-to-temple-took-253-commits/) and all the old SDK build shims, and briefly
got back into compliance with my own rule against carrying custom Ghostty patches. The
very next day, I broke the rule again for one 356-line file.

Ghostty `v1.4.0` parsed `OSC 7501` inside `libghostty-vt`, yet the embedded app runtime
silently dropped `.program_status` reports and never answered the `OSC 7501 ; ?`
capability probe. Because the runtime never answered, Claude Code and Antigravity never
even sent a report for it to throw away.

My 356-line patch answers the probe and forwards program status straight up to Swift. For
the first time in five months, the dot on local tabs stopped guessing (remote tabs still
fall back to heuristics, since `tmux` strips `OSC 7501`). Each harness got its own moving
working mark, and Temple's Dock icon got a subtle copper shimmer whenever something is
running (pre-rendered bitmaps at 8 fps, because drawing it live burned 32% CPU).

Even that had one last gotcha: Claude Code disables `OSC 7501` if
`CLAUDE_CODE_DISABLE_TERMINAL_TITLE` is set to *any* non-empty string, including `"0"` or
`"false"`. I turned terminal titles back on, and on the next launch twelve of my sessions
were renamed to "Claude Code."

## Now they wait on each other

On December 17 (`v0.21.0`), I gave the agents themselves five uniform commands across
Claude Code, Codex, and Antigravity, local or remote: `new`, `send`, `wait`, `read`, and
`activity`.

This is the piece I'm most excited about right now. My daily workflow runs agents across
all three model families (Claude, GPT, and Gemini), and `temple sessions` turned Temple
into the bridge between them. Instead of copy-pasting across tools or writing one-off
glue scripts, one agent can orchestrate another model family directly through Temple over
multiple turns, and it has been working surprisingly well.

The interesting command is `wait`.

Claude Code can now open a tab for Codex or Antigravity, send it a prompt (refusing if
the tab is blocked), wait for it to finish, and read its answer. Under the hood, `wait`
watches each CLI's actual turn-end marker in its transcript alongside live `OSC 7501`
status. In July I was fine calling a tab idle after fifteen seconds of quiet; I'm a lot
less keen on handing Claude Code half an answer.

Because every run lives inside a real Temple tab, I can watch the handoff happen or click
straight into the conversation at any second if an agent needs a human call. I originally
built this window so I could tell which agent was waiting on me. Now it's the bridge
where my agents orchestrate and wait on each other across model families.

## The rent on three moving targets

Nothing stays finished when you wrap three fast-moving CLIs. Just this past week:

- Codex started delaying rollout creation until the first message, exposing a bug where
  Temple had been parsing Codex's local-time filename timestamps as UTC.
- Codex also began compressing seven-day-old rollouts into `.jsonl.zst`, the exact
  seven-day threshold of Temple's auto-archive sweep. Every Codex session Temple had ever
  archived as "missing" was still sitting right there on disk. I linked `zstd`.
- Pressing `⌃Z` in Claude Code or Antigravity stopped the agent and printed *"Run `fg` to
  bring it back"* inside a tab that has no shell. Temple now detects the stop and sends
  `SIGCONT`.

Five months in, Temple is still the one window I live in all day. As of tonight it's at
**950 commits**, **63 releases**, and **5 stars on GitHub**.
