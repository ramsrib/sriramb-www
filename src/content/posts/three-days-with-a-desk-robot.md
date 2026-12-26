---
title: "Three days with a desk robot"
description: "I taught a two-inch robot to tell me when Claude Code had a question. Nineteen minutes into its new job, I had to turn its face black."
pubDatetime: 2026-10-27T22:30:00-07:00
draft: false
tags: ["esp32", "hardware", "claude-code", "ux"]
---

<figure>
  <img src="/images/oct-stackchan/a-very-small-colleague.webp" width="1500" height="1000" alt="Watercolour of someone in an orange hoodie at a desk, chin on hand, smiling down at a tiny grey cube-shaped robot. The robot looks straight back with two orange dots for eyes and a flat line for a mouth. A huge monitor towers behind it." />
  <figcaption>My newest colleague takes the job very seriously.</figcaption>
</figure>

On a Friday evening in October, I plugged a tiny two-servo desk robot into my Mac.

It's an [M5Stack Stack-chan](https://github.com/m5stack/StackChan), a two-inch
touchscreen head sitting on a motorized body. I bought it as a weekend toy.

By Saturday night it had a job. It sat under my monitor and let me know when Claude
Code had a question.

Getting it to talk was easy. Getting it to shut up took a little more thought.

## First, make it talk

Friday night went to putting a small HTTP API on the robot and a Python CLI on my Mac.
By Saturday morning I could make it nod, shake its head, and wiggle from the terminal.

Then I ran `stackchan say "hello sri"`.

A speech bubble popped up on the tiny screen.

Complete silence.

I saw the bubble, I told my coding agent, but can it actually speak?

Minutes later, my Mac was piping macOS `say` through `afconvert` as raw audio straight
into the robot's memory. Every 20 milliseconds, the firmware checked how loud the audio
was and moved the robot's mouth to match. Fast open, slower close, so it wouldn't
flicker between syllables.

That was fun for about ten minutes. Then I looked at the little thing sitting under my
monitor and realized what I actually wanted it to do.

## Who's waiting for whom?

When I'm coding, I usually have several Claude Code sessions open at once. One is
running tests, another is reading a codebase, a third stops halfway through and asks me
a question.

I can spend twenty minutes waiting for Claude to finish while Claude spends the same
twenty minutes waiting for me.

I wanted the robot to tap me on the shoulder when an agent actually needed a human, and
clear itself the moment I answered.

That sounds simple until you remember how many sessions are open. With five sessions
going, if a robot on my desk chimed every time one paused, I'd unplug the thing before
lunch.

## One bo-ip is enough

Most of the real work wasn't connecting Claude Code to the robot. It was teaching both
sides when to stay quiet.

On the Mac, I wired a tiny async hook into Claude Code so it would never slow down a
session, even if the robot was turned off. I ignored headless background runs (`claude
-p`) and generic idle notifications. For an ordinary reply, I looked at the last line
to see if it ended in a question mark.

I even had to teach it to ignore question marks inside fenced code blocks.

On the robot side, the rule was simple: **announce once, never nag.**

When a question came in, the robot lifted its head twelve degrees, put up a speech
bubble for ten seconds, and went *bo-ip* with a soft two-note chime I synthesized
directly into memory. Between 10 PM and 8 AM, it skipped the chime completely.

Once.

If another session needed me within twenty seconds, the robot didn't chime again. It
just rolled them together into `"2 sessions need you"`.

After ten seconds, the bubble disappeared, the head lowered back to neutral, and the
only sign anything was waiting was a faint amber light along its sides that slowly
brightened and faded.

I tapped the screen to cycle through the waiting questions without setting off the
chime again. I patted it on the head to acknowledge the lot.

It gave me a little floating heart.

And the moment I answered in my terminal, the hook cleared the robot automatically,
flashing a quick happy face if the bubble was still up.

## It looked great in screenshots

At 7:15 on Saturday night, it worked.

It looked great in screenshots.

Nineteen minutes later I was already asking to turn its entire face black.

I had originally painted the whole screen warm terracotta to match Claude's color. On a
real desk at night, two inches of glowing orange directly under a monitor is an
unreasonable amount of orange. Flipping the screen to pure black with terracotta eyes
and a tiny terracotta mouth made it instantly calmer.

Then I noticed the waiting indicator I'd put in the corner.

There was a little `1` sitting there.

I looked down at it.

Wait, which session is that?

I swapped the number for a small pill showing the project name (`temple`, or `temple
+1` when more than one session was waiting) so I knew which terminal to jump to at a
glance.

That fixed the number and immediately created problem three.

I'd put the project name across the top of the screen. It looked like someone had
slapped a sticker on the robot's forehead.

<figure>
  <img src="/images/oct-stackchan/the-forehead-sticker.webp" width="1500" height="1000" alt="Close-up watercolour of the grey desk robot beside an orange coffee mug. On its black screen, an outlined orange label sits high above two round eyes and a perfectly straight mouth, like a sticker on a forehead." />
  <figcaption>Technically, a status indicator.</figcaption>
</figure>

I moved it below the mouth, six pixels from the bottom of the screen.

It had a face again.

None of those three flaws showed up in code. All three showed up within forty minutes
of actually sharing a desk with the thing.

## Three days later

On Tuesday night, a routine check of my dotfiles flagged seven unmanaged hooks in my
Claude settings. All seven pointed to a local experimental folder.

I looked at the robot sitting quietly on my desk, smiled, and told the check to clean
them out.
