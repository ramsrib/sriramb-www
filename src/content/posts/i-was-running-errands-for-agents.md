---
title: "I was running errands for agents"
description: "I could leave a coding agent alone with a hard problem and still spend my week carrying screenshots, checking quota, and chasing lost reminders. So in July I built five tiny tools."
pubDatetime: 2026-07-30T10:00:00-07:00
draft: false
tags: ["workflow", "ai-agents", "open-source", "go", "swift"]
---

<figure>
  <img src="/images/five-tiny-tools/the-human-clipboard.webp" width="1500" height="1000" alt="Watercolour of someone in an orange hoodie carrying a printed screenshot from one laptop to another as carefully as a waiter, tongue out in concentration. The printout shows a beetle circled in orange. A small orange robot leans out of the second laptop's screen with both hands open to receive it." />
  <figcaption>It can write the fix. It can't see the bug.</figcaption>
</figure>

I can leave a coding agent alone with a pretty complicated programming problem, and still
spend half my week running tiny errands for it.

Opening the Markdown plans and audits it writes to disk. Carrying a screenshot from my
laptop over to a remote SSH terminal. Checking whether I have enough quota or context
window left to kick off a new task. Remembering a follow-up three days after a session
closes. Waking up a local script that needs my Mac's Keychain.

So this month I built five small open-source tools to stop doing those errands by hand.
Every single one of them bit me in a weirdly specific way.

## Reading what they write

My relationship with Markdown has flipped backwards. My agents write most of it now
(plans, audits, design notes, investigation reports), and I mostly read it.

Every Markdown app I tried assumed I was there to write. So I built
[Folio](https://github.com/ramsrib/folio) as a read-first native Mac app where I can open
a plan, jump to the investigation that led to it, and search across files while an agent
might still be rewriting them on disk (skipping a persistent search index that could
quietly go stale and scanning in memory instead).

Naturally, native macOS still collected its tax: adding a SwiftUI double-tap gesture to
pin tabs made every single click hesitate for the system double-click interval until I
ripped it out and checked click timestamps myself.

## Pasting a screenshot over SSH

Getting text out of an agent is easy. Getting a picture into one took a detour through
SSH.

When I run a coding agent inside `tmux` on a remote box and take a screenshot of a bug on
my laptop, hitting paste reads the remote clipboard, which is empty. SSH does not forward
image clipboards. So I built [Clipwire](https://github.com/ramsrib/clipwire), a tiny tool
that forwards a Unix socket over SSH so my remote `tmux` session can ask my laptop for the
screenshot and drop the file path straight into my prompt.

It broke on its first real use. A killed SSH connection left a stale socket behind on the
remote box, the next connection silently failed to bind the forward, and SSH
`ControlMaster` happily reused that tunnel-less master across every new tab. Putting
`StreamLocalBindUnlink yes` in my client SSH config turned out to be a silent no-op; it
had to go on the server instead. I deliberately left `ExitOnForwardFailure` turned off. I
can live with a broken paste shortcut; getting locked out of my own shell by a clipboard
utility felt like a worse trade.

## Do I have room to start this?

Running Claude Code and Codex across long sessions made me ask the same question ten times
a day: do I have room to start this?

Two different ceilings answer it: subscription quota (five-hour and weekly windows) and
how close the active session is to running out of context. I built
[ccmeter](https://github.com/ramsrib/ccmeter) (paired with `ctxmeter`) in zero-build
TypeScript so it runs straight on Bun or stock Node without turning a one-off CLI command
into a daemon.

Then three real bugs landed in three days. On July 11, macOS Keychain handed back an empty
token stub left behind by Claude Code, so `ccmeter` insisted I was logged out right next
to a working session until I enumerated the whole keychain. The very next morning, OpenAI
temporarily suspended Codex's five-hour cap mid-session, shifting the weekly field into
the first slot so `ccmeter` calmly told me I had a five-hour window resetting in six days
and twelve hours. And the day after that, Anthropic's jittering reset clock kept flipping
between `11:29 PM` and `11:30 PM` on back-to-back runs until I rounded to the nearest
minute.

## Deleting a scheduler, then writing another one

Coding-agent sessions wake up with amnesia. An agent finishes a fix and knows something
worth checking three days later, and the moment the session closes, that thought vanishes.

My earlier setup used Python and Unix `at(1)` to fire reminders into per-project
mailboxes. On July 18 I audited it: I had scheduled four real reminders, and lost two.
Both overdue reminders sat stranded in staging folders because `atrun` had skipped them
while my laptop was asleep.

Then it hit me that `at` wasn't doing any useful work. Even if a reminder fired at 3 PM
Tuesday, nobody saw it until I typed a prompt on Thursday morning.

So I deleted the scheduler and built [later](https://github.com/ramsrib/later). It keeps a
single JSONL file of reminders and checks `now >= not_before` lazily whenever I submit a
prompt in that project, handing the agent a compact one-line pointer if something is due.
My laptop can sleep through Tuesday, and Thursday still works. Running `later migrate`
immediately resurrected both lost reminders.

<figure>
  <img src="/images/five-tiny-tools/sleeping-through-tuesday.webp" width="1500" height="1000" alt="Watercolour of a small orange robot sitting on a closed green laptop with its feet dangling, hugging a sealed envelope. Behind it, someone in an orange hoodie is fast asleep in an armchair." />
  <figcaption>It can wait until Thursday.</figcaption>
</figure>

## Running chores while I'm away

Having deleted one scheduler on July 18, I promptly found a use for another one four days
later.

`later` deliberately never runs anything. Yet living with agents left me with recurring
local chores, like refreshing an auth token or running a morning health check, that needed
my Mac's Keychain and browser session instead of a cloud sandbox. So I built
[routines](https://github.com/ramsrib/routines), a small runner that `launchd` wakes every
fifteen minutes to check a manifest of schedules, time windows, and shell guards.

At 5:02 one morning, right after a morning window opened at 5 AM, an auth command that
worked perfectly in my terminal died after one second under `launchd`. The command was
waiting for either a browser callback or input from `stdin`. Under `launchd`, `stdin` is
closed and immediately returned `EOF`, so the browser never stood a chance.

My fix was to pipe `sleep` into it: a process whose entire job is to sit there saying
nothing, holding `stdin` open until the browser finishes or the timer runs out.

Now the two tools split the job cleanly: `later` surfaces reminders and never runs
anything, while `routines` runs things and never reminds me. When a routine finds
something worth flagging, it calls `later add` and gets out of the way.

None of these five tools is glamorous on its own. Together, they're the glue that lets me
stop carrying paper between my agents and get back to the actual work.
