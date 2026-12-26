---
title: "I was running errands for agents"
description: "I spent July teaching my terminal to paste screenshots, deleting a scheduler that lost half my reminders, and piping sleep into an auth command."
pubDatetime: 2026-07-30T10:00:00-07:00
draft: false
tags: ["workflow", "agents", "open-source", "go", "swift"]
---

<figure>
  <img src="/images/five-tiny-tools/the-human-clipboard.webp" width="1500" height="1000" alt="Watercolour of someone in an orange hoodie carrying a printed screenshot from one laptop to another as carefully as a waiter, tongue out in concentration. The printout shows a beetle circled in orange. A small orange robot leans out of the second laptop's screen with both hands open to receive it." />
  <figcaption>It can write the fix. It can't see the bug.</figcaption>
</figure>

In July I added double-clicking to my Markdown reader and broke single-clicking.

Every time I clicked a sidebar row or a tab, my Mac waited about a second to see if I
meant it.

I had written a Markdown reader in the first place because my relationship with Markdown
had gotten a little backwards. My agents wrote most of it: plans, audits, design notes,
investigation reports. I mostly read it.

A surprising amount of my July went into things like this. I could leave an agent alone
with a fairly complicated programming problem, and still find myself figuring out how to
paste it a screenshot.

I built [Folio](https://github.com/ramsrib/folio) because every Markdown app I tried
assumed I was there to write. I wanted to open a plan, jump to the investigation that led
to it, and search both while an agent might still be rewriting either file on disk. That
meant skipping a persistent search index that could quietly go stale and scanning files
in memory instead.

It also meant paying the usual native macOS tax. Adding SwiftUI's double-tap gesture to
pin tabs made every single click hesitate for the system double-click interval until I
ripped it out and checked click timestamps by hand.

I also managed to write a release script that warned me whenever I shipped a correctly
signed app. `grep -q` found the signature, exited early, and gave `codesign` a `SIGPIPE`
under `pipefail`. I had successfully detected the signature and interpreted that as
evidence it was missing.

Getting text out of an agent was relatively easy. Getting a picture into one took a small
detour through SSH.

When I run a coding agent inside `tmux` on a remote box and take a screenshot of a bug on
my laptop, hitting paste reads the remote clipboard, which is empty. SSH does not forward
image clipboards. [Clipwire](https://github.com/ramsrib/clipwire) forwards a little Unix
socket over SSH so my remote `tmux` session can ask my laptop for the screenshot and drop
the path straight into my prompt.

It broke on its first real use. A killed SSH connection left a stale socket behind on the
remote box, the next connection silently failed to bind the forward, and SSH
`ControlMaster` happily reused that tunnel-less master across every new tab. Putting
`StreamLocalBindUnlink yes` in my client SSH config turned out to be a silent no-op; it
had to go on the server instead. I deliberately left `ExitOnForwardFailure` turned off. I
decided I could live with a broken paste shortcut. Getting locked out of my own shell by
a clipboard utility felt like a worse trade.

## Do I have room to start this?

Running Claude Code and Codex across long sessions made me ask the same question ten times
a day: do I have room to start this?

Two different ceilings answer it: subscription quota (five-hour and weekly windows) and
how close the active session is to running out of context. I built
[ccmeter](https://github.com/ramsrib/ccmeter) (paired with `ctxmeter`) in zero-build
TypeScript so it runs straight on Bun or stock Node without turning a one-off CLI command
into a daemon.

Then three real bugs landed in three days. On July 11, macOS Keychain handed back an
empty token stub left behind by Claude Code, so `ccmeter` insisted I was logged out right
next to a working session until I enumerated the whole keychain. The very next morning,
OpenAI temporarily suspended Codex's five-hour cap mid-session, shifting the weekly field
into the first slot so `ccmeter` calmly told me I had a five-hour window resetting in six
days and twelve hours. And the day after that, Anthropic's jittering reset clock kept
flipping between `11:29 PM` and `11:30 PM` on back-to-back runs until I rounded to the
nearest minute.

## Deleting a scheduler, then writing another one

Coding-agent sessions wake up with amnesia. An agent finishes a fix and knows something
worth checking three days later, and the moment the session closes, that thought
vanishes.

My earlier setup used Python and Unix `at(1)` to fire reminders into per-project
mailboxes. On July 18 I audited it. I had scheduled four real reminders. I had lost two.

A 50% failure rate. Both overdue reminders sat stranded in staging folders because
`atrun` had skipped them while my laptop was asleep.

Then it hit me that `at` wasn't doing any useful work. Even if a reminder fired at 3 PM
Tuesday, nobody saw it until I typed a prompt on Thursday morning.

So I deleted the scheduler. [later](https://github.com/ramsrib/later) keeps a single
JSONL file of reminders and checks `now >= not_before` lazily whenever I submit a prompt
in that project. If something is due, the agent gets a compact one-line pointer instead
of a wall of text.

My laptop can sleep through Tuesday. Thursday still works. Running `later migrate`
immediately resurrected both lost reminders.

<figure>
  <img src="/images/five-tiny-tools/sleeping-through-tuesday.webp" width="1500" height="1000" alt="Watercolour of a small orange robot sitting on a closed green laptop with its feet dangling, hugging a sealed envelope. Behind it, someone in an orange hoodie is fast asleep in an armchair." />
  <figcaption>It can wait until Thursday.</figcaption>
</figure>

Having deleted one scheduler on July 18, I promptly found a use for another one four days
later.

`later` deliberately never runs anything. Yet living with agents left me with recurring
local chores, like refreshing an auth token or running a morning health check, that
needed my Mac's keychain and browser session instead of a cloud sandbox. So I wrote
[routines](https://github.com/ramsrib/routines), a small runner that `launchd` wakes
every fifteen minutes to check a manifest of schedules, time windows, and shell guards.

At 5:02 one morning, right after a morning window opened at 5 AM, an auth command that
worked perfectly in my terminal died after one second under `launchd`.

The command was waiting for either a browser callback or input from `stdin`. Under
`launchd`, `stdin` is closed and immediately returned `EOF`. The browser never stood a
chance.

My fix was to pipe `sleep` into it.

I needed a process whose entire job was to sit there and say nothing, holding `stdin`
open until the browser finished or the timer ran out.

`later` surfaces things and never runs them. `routines` runs things and never reminds me.

When a routine finds something worth mentioning, it calls `later add` and goes away.

I spent a surprisingly long time figuring out how to tell when I was back at my keyboard.

I had just typed something.
