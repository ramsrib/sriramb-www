---
title: "I redesigned my keyboard for prompts, not code"
description: "I pulled 61,104 keypresses out of my split keyboard's SQLite database and found brackets had been pressed fewer than ten times in five months. AI agents write the code now."
pubDatetime: 2026-12-03T18:00:00-08:00
draft: false
tags: ["hardware", "ergonomics", "ai-agents", "sqlite", "workflow"]
---

<figure>
  <img src="/images/keyboard-prompts/backspace-took-the-damage.webp" width="1500" height="1000" alt="Ink and watercolour drawing of an engineer in an orange hoodie leaning over a big split keyboard with a green trackball between the halves. The outer keys are covered in cobwebs, and the top right corner key is worn into a deep hollow. A small orange robot lowers a fresh green keycap into place while he points at the keyboard with an embarrassed smile." />
  <figcaption>Backspace had a rough five months.</figcaption>
</figure>

My right ring finger had been aching on and off from reaching up to Backspace, and my
right shoulder complained whenever I reached past my split keyboard to my trackball.

Before moving a single key on my ZSA Moonlander, I wanted real numbers instead of
guesses.

ZSA's Keymapp app draws a pretty colored heatmap, not counts. Digging around its macOS
container turned up a local SQLite database (`keymapp.sqlite3`) holding exact per-key,
per-layer, per-revision press counts alongside the full layout JSON. I wrote a 144-line
Python script to join the two tables and print the actual totals. (macOS app-container
protection blocked my coding agent from reading the file even though my terminal had
permission, so I had to run the script myself.)

On Tuesday afternoon, I dumped the last five months of typing: **61,104 keypresses**.

## My keyboard was still set up for 2024

The numbers made three things embarrassingly obvious right away.

**1. An eight-to-one finger imbalance.** On an even ten-finger split, each finger would
carry 10% of the load. My right ring finger (the one I reach up with for top-right
Backspace) was absorbing **11,558 presses (18.9%)**. My right thumb was absorbing **1,451
(2.4%)**. Backspace alone was **6,609 presses (10.8%)**, second only to Space (13.7%),
which works out to roughly one correction per word. Checking my previous layout from June
2025 confirmed it wasn't a fluke: 68,828 presses, 10.9% Backspace.

**2. The thumb Backspace I had already tried was dead.** Months ago I had put Backspace
on my middle right thumb key as tap-Backspace, hold-Right-Alt. In five months, I pressed
it **nine times**, compared to 6,609 on the awkward corner key. Putting a hold action on
Backspace kills key auto-repeat and adds tap-hold delay, and my fingers had quietly voted
no.

**3. Almost nobody was typing code syntax anymore.** My symbol layer (hold Space) had
been pressed **40 times in five months**. Brackets (`[]` and `{}`) had **fewer than ten
presses**. The equals sign on my bottom row had **four**.

My layout was still built for writing code by hand. AI agents write the code now. What my
hands actually type all day are English prompts, messages, backticks, `@` file mentions,
`#` channels, `/` slash commands, `Shift+Enter` newlines, and `Up`/`Down` through command
palettes and prompt history.

Even the navigation layer (1,021 presses, 98% arrows) hid a funny confession: six
accidental presses of keyboard RGB controls. Every single one of those six was me trying
to hit `Alt+arrow` or `Cmd+arrow` on a layer where the left thumb was still bound to
lighting effects instead of transparent modifiers. Meanwhile, switching tabs with
`Ctrl+Tab` meant holding `Z` and `Tab` at the same time with the same left pinky.

## Two layouts in two and a half hours

At 3:32 PM on Tuesday, I flashed a redesigned layout built for prompts and moved my
Logitech MX Ergo S thumb trackball into the gap between the two halves so my shoulder
stopped reaching outward:

- **Pure Backspace on my resting right thumb**, with zero hold action so auto-repeat and
  instant firing actually work. Top-right corner Backspace went completely blank for two
  weeks to break the old ring-finger habit cold turkey.
- **Prompt symbols on the right home row** when holding Space: backtick, `@`, `#`, `!`,
  `~`, and `+`, replacing the unused brackets and braces.
- **Home-row Vim arrows (`H/J/K/L`)**, transparent modifiers on the left thumb so
  `Alt+arrow` and `Cmd+arrow` finally pass through, and one-key `Ctrl+Tab` /
  `Ctrl+Shift+Tab` on `F` and `D`.
- **Shift moved to my left thumb** to take 865 presses off my pinkies.

Then I actually started typing on it, and reality took less than two hours to push back.

First, I caught a blind spot in my own numbers. The heatmap said my right thumb was
sitting idle at 2.4%, *because Keymapp can't see my thumb trackball*. Moving 11% of my
keystrokes onto the same thumb that already handles all my pointing and scrolling is a
real overuse risk I'll have to watch closely.

Second, putting Enter on the middle right thumb key felt like an uncomfortable stretch
every time I typed `Shift+Enter` for a multi-line prompt in Claude Code. And on the new
arrow layer, my fingers kept drifting up onto blank `U` and `O`, which fell straight
through to the base layer and sprinkled stray `u`s and `o`s into whatever I was typing.

So at 5:58 PM, two hours and twenty-six minutes after the first flash, I flashed Round
1b: Enter moved onto the right inner column (replacing an unused `Meh` key), the middle
thumb became a pure navigation-layer hold with zero tap delay, `Y/U/I/O` became explicit
no-ops so drifting fingers type nothing, and `Home`/`End` moved to `N`/`M` over
`PgUp`/`PgDn` (which had seven combined presses in five months).

I'm still skeptical whether inner-column Enter will survive my right thumb's muscle
memory. And the SQLite data has its own honest limits: holding Backspace down counts as
one press, `Cmd+Z` looks identical to `Z`, and every flash resets the counters to zero.

I'll give it two weeks of real typing and dump `keymapp.sqlite3` again. At least this time
my keyboard matches the job my hands are actually doing.
