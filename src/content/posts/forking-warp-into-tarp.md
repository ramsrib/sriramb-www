---
title: "Forking Warp back into a terminal"
description: "Warp built a great terminal, then wrapped it in logins, cloud menus, and an AI IDE I didn't want. I forked it, turned off 138 features, then brought back the one typing trick I actually missed."
pubDatetime: 2026-06-17T10:00:00-07:00
draft: false
tags: ["tarp", "terminal", "ux", "workflow"]
---

Warp's own GitHub page calls it *"an agentic development environment, born out of the
terminal."*

That single sentence is the entire reason I forked it.

I already had my coding agents. Most days I have six or seven Claude Code and Codex
sessions running side by side in terminal tabs. What I didn't want was another AI product
wrapped around the one window I live in all day: an account login wall on first launch, a
model picker (`"auto (cost-efficient)"`) sitting inside my prompt, a sidebar for cloud
drives and code reviews, and telemetry leaving my machine.

What I wanted was the terminal Warp built before all of that: GPU rendering, clean command
blocks, good completions, fast search, and a prompt that behaves like a real text box.
People usually ask why I didn't just switch to Ghostty. Ghostty is fast and clean, and I
respect how minimal it is, yet next to Warp it still felt like a traditional terminal.
Warp simply felt more modern to live in all day.

In late April, the Warp team open-sourced the client under AGPLv3 and MIT. I'm genuinely
grateful they did. Opening a codebase that big is rare, and the only reason I could keep
the terminal I love instead of starting from scratch is because they put it in the open.
The thought sat in the back of my head for weeks. Near the end of May, I had already
switched my code reading over to Gram (an AI-free fork of Zed) just to have an editor
that stayed out of my way. Then I noticed Warp silently injecting a plugin hook into
Claude Code's session startup. Two Fridays ago, I forked it, peeled off the layers I
didn't want, and called the result **Tarp**. Plain, practical, waterproof, and stripped
back.

<figure>
  <img src="/images/tarp/tarp-banner.webp" width="1344" height="756" alt="Watercolour banner for Tarp, a plain, modern terminal. A green tarp pitched as a tent has the shape of a prompt's angle bracket, and an orange log beside it is the underscore. Inside, a small orange robot reads by lantern light." />
  <figcaption>Tarp: Warp's terminal engine with the AI product, cloud account, and telemetry peeled off.</figcaption>
</figure>

## I turned off 138 features instead of tearing out the repo

Going in, I assumed taking the AI out of Warp meant taking a chainsaw to the codebase.

One look at the folder cured that idea fast. The AI directory alone was 459 files and over
222,000 lines of code, tangled into 334 other files across auth, settings, and the UI.
Deleting all of it by hand would have turned a Friday itch into months of surgery and made
pulling upstream terminal fixes nearly impossible.

So I stopped trying to delete code and focused on everything that actually reaches my
screen or leaves my machine.

I cut the default feature flags from **187 down to 49**, ripped out the account wall and
AI chrome, silenced telemetry so nothing phones home, and dropped the macOS permissions
for camera, microphone, contacts, calendar, location, and photos. A plain terminal has no
business asking for my contacts. I also had to cut a startup check that made macOS pop up
an *"access data from other apps"* dialog on every single launch.

<figure>
  <picture>
    <source media="(max-width: 640px)" srcset="/images/tarp/warp-vs-tarp-window-phone.svg" />
    <img src="/images/tarp/warp-vs-tarp-window.svg" alt="Side-by-side window anatomy comparing Warp with 187 default features and cloud/AI chrome against Tarp with 49 features and a quiet shell" />
  </picture>
  <figcaption>Same terminal engine underneath; 138 default features, the account wall, and the cloud chrome turned off on top.</figcaption>
</figure>

The difference hits in the first two seconds. There is no welcome screen, no sign-up
modal, and no anonymous cloud account waiting when the app opens. Tarp drops straight into
my shell prompt. The input bar lost the Agent toggle, the model picker, the `@` context
button, the `/` AI menu, the file-attach button, the *"Use Agent"* footer on normal
commands, and the Warp agent bar that kept trying to hijack Claude Code and Codex.

The rest of the window got quiet too. The AI menu, Drive menu, Code Review button, Warp
Drive sidebar, *"Share session"* sign-up popups, and *"Ask Warp AI"* right-click items are
all gone. Even Settings shrank from 13 tabs (Account, Agents, Cloud, Teams, Referrals,
Privacy, and more) down to four: **Appearance, Features, Keyboard, About**.

<figure>
  <img src="/images/tarp/dry-under-the-tarp.webp" width="1500" height="1000" alt="Watercolour of someone in an orange hoodie typing at a desk under a big green tarp, with a small orange robot sipping from a mug beside the laptop. A grey cloud rains pop-up windows, padlocks, bells and sale tags, which bounce off the tarp and pile up outside." />
  <figcaption>Login walls, bells and pop-ups, all still out there somewhere.</figcaption>
</figure>

To make it feel like my own workspace instead of a hollowed-out copy of someone else's
app, I replaced Warp's default theme with **Rainfly**, named after the waterproof tarp
pitched over a tent: clean dark and light surfaces with an olive-green accent. I also
switched the default back to my native shell prompt instead of Warp's universal box and
dropped the per-block timer noise.

By Friday night I had a working build with its own icon and theme. By Sunday it was
signed, notarized, and installable through Homebrew.

## Ten days in, two things surprised me

Shipping on Friday was the easy part. Living in Tarp all day for the next ten days showed
me what actually mattered once the novelty wore off.

Along with dialing in my daily defaults (SF Mono at 16px and a non-blinking block cursor),
the first real snag showed up as soon as I had seven Claude Code tabs open across similar
repos. Warp's command palette searched the prompt text and the last command I ran, not my
custom tab title. Every row in the switcher looked identical, so I was clicking blind
dozens of times a day. I patched the palette so my custom tab titles come first in fuzzy
search and each row shows its tab color dot. That tiny fix paid for itself before lunch.

The second snag caught me completely off guard. After spending a weekend ripping every AI
button out of the prompt, I realized there was one piece of Warp's agent layer I genuinely
missed.

## The one feature I turned back on

When I write a long prompt for Claude Code or Codex, editing inside a single terminal line
gets old fast. Warp had a quiet ergonomic trick for that: press `Ctrl-G` and a clean
multi-line text box opens right in front of me.

I missed it almost immediately.

So in `v0.1.1`, I turned **one** feature flag back on, bringing the count from 49 to 50. I
bound `Ctrl-G` to open only when a CLI agent is running, and I stripped every button off
its toolbar: no brand icon, no file explorer, no attach button, no context chips, no
settings gear. Just a quiet multi-line box that closes on `Esc`.

<figure>
  <picture>
    <source media="(max-width: 640px)" srcset="/images/tarp/ctrl-g-composer-strip-phone.svg" />
    <img src="/images/tarp/ctrl-g-composer-strip.svg" alt="Comparison of Warp's crowded agent composer bar against Tarp v0.1.1's chrome-free Ctrl-G multi-line text box" />
  </picture>
  <figcaption>The one feature I turned back on: Ctrl-G opens a plain multi-line box while Claude Code or Codex is running, with every toolbar button stripped.</figcaption>
</figure>

That tiny reversal clarified what I was actually reacting against. **I'm not anti-AI; I
spend half my day inside coding agents.** I'm anti-product-wrapper. Keep the typing
ergonomics that respect my hands, and drop the upsells, accounts, and sidebars.

## Why maintaining a fork like this feels possible now

A few years ago, one person forking a codebase the size of Warp would have been a dead end.
Keeping up with upstream fixes, builds, signing, and regressions on more than a million
lines of Rust is too much upkeep for a single pair of hands.

My thesis is that maintenance has gotten dramatically cheaper. With today's AI models and
coding agents doing the heavy lifting, most of the routine work can be automated: pulling
upstream fixes, chasing down regressions, testing changes, and cutting releases. Once I
figure out that software lifecycle in one repo, I can reuse the exact same approach across
all of my projects to keep them shipping.

That is what makes a personal fork like Tarp possible. Keeping the patch surface small
(feature flags off, chrome hidden, core engine untouched) while letting the tools handle
the grind means fewer iterations to get stable, and a realistic path for Tarp to keep
evolving into a better terminal over time.

## What Tarp doesn't solve

Living in it also turned up real trade-offs I decided to keep rather than paper over.

Leaving the microphone permission off on purpose means any local voice tool I launch from
inside Tarp records dead silence. I keep Terminal.app around for those instead of giving
my main terminal mic access. And inside Claude Code's full-screen mode, Tarp still drops
`Cmd+Backspace` and `Option+Backspace`, so I fall back to `Ctrl+W` and `Ctrl+U` for now.
Hopefully that will be fixed in an upcoming release.

The bigger limit isn't a bug in Tarp at all. Even with searchable titles and colored dots,
once I'm juggling ten or fifteen agent sessions across different projects, a flat row of
terminal tabs starts to strain. A plain terminal shouldn't have to become a project
manager just because my workflow outgrew tabs. That's a different problem, for a different
tool.

The code is at [github.com/ramsrib/tarp](https://github.com/ramsrib/tarp) under AGPLv3 and
MIT (matching upstream Warp), or `brew install --cask ramsrib/tap/tarp` on Apple Silicon.
