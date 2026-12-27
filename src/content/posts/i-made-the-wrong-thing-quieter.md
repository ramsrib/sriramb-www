---
title: "I made the wrong thing quieter"
description: "I wanted full meeting transcripts without a bot joining the call, so I built my own Mac recorder. Then I got 412 appearances of Speaker 1 and made myself nearly inaudible."
pubDatetime: 2026-08-30T18:00:00-07:00
draft: false
tags: ["tape", "audio", "macos", "swift", "open-source"]
---

<figure>
  <img src="/images/aug-tape/the-wrong-thing-got-quieter.webp" width="1500" height="1000" alt="Watercolour of someone in an orange hoodie talking loudly into a desk microphone and waving. A small orange robot happily turns the microphone's giant volume knob almost all the way down. On a laptop, the other caller squints with a hand cupped behind one ear." />
  <figcaption>Technically, it did get quieter.</figcaption>
</figure>

For months I tried living with off-the-shelf meeting notetakers, and even built
integrations for both **Fathom** and **Granola**.

I liked Fathom's transcription quality, except I couldn't stand the bot. Nothing drains
the warmth out of a conversation faster than "Sri's Notetaker has joined the meeting"
sitting silently in the corner of a call. Worse, the bot often joined a few minutes late,
I didn't want to wait around for a bot just to start talking, and a calendar bot doesn't
work cleanly across everything I use (Google Meet, Zoom, Slack Huddles, ad-hoc calls).

So I tried Granola. No bot, which was great, except it doesn't give you the exact full
transcript. Relying on its summary meant throwing away the raw conversation data and
being at the mercy of its summary model to decide what mattered, and it still didn't fit
cleanly into my local workflow.

Meanwhile, plenty of the other bot-free Mac recorders I looked at use `ScreenCaptureKit`,
which asks for full Screen Recording permission just to capture system audio. I wanted to
record a conversation, not give a notetaker access to my screen. They were also rigid
about what happened next, whereas I wanted full control over how my meeting transcripts
get processed and wired into the rest of my workflow.

So last week I built [Tape](https://github.com/ramsrib/tape), a menu-bar meeting
recorder for macOS that works across whatever call app I'm using, keeps the raw audio and
full transcript locally, and lets me process my own notes however I want.

## Two channels, no Screen Recording

macOS 15 has a separate permission called "System Audio Recording Only." Using Core
Audio process taps (`AudioHardwareCreateProcessTap`), Tape captures whatever my Mac is
playing across Zoom, Meet, or a Slack Huddle without ever asking to see my screen.

I recorded my microphone separately. I called the two tracks `me` and `them`.

After [Abra](/posts/i-got-throttled-for-talking-too-much/), I'd had enough of keeping
local transcription servers awake. Tape records the audio locally, keeps it around for
seven days, and sends it off to Deepgram for transcription (with speaker diarization)
after I hang up. If that fails, the raw recording is still sitting safely on disk.

I figured capturing audio between macOS and a call app was a well-established, solved
problem by now. Writing the recorder took a weekend. Discovering all the ways macOS audio
and real meetings break it took the rest of the week.

## I hid the Dock icon and broke paste

I also managed to build a meeting recorder that couldn't detect meetings in Chrome. I'd
been watching Chrome for microphone activity, while one of its helper processes was
doing all the talking. Safari and Electron apps do the same thing.

The sillier bug showed up right after. I didn't want Tape taking up space in my Dock, so
I made it a menu-bar app.

Then I opened Settings to paste in my API key.

`⌘V` did nothing.

In the process of getting rid of the Dock icon, I'd also lost the Edit menu. Which, it
turns out, was doing quite a bit of work on behalf of my keyboard.

I ended up installing an invisible menu bar so I could paste into my own app.

## 412 appearances of Speaker 1

My first real Deepgram test was a 41-minute meeting.

I got the transcript back and counted.

**412 appearances of "Speaker 1."**

Eight of "Speaker 2."

<figure>
  <img src="/images/aug-tape/four-hundred-twelve-speakers.webp" width="1500" height="1000" alt="Watercolour of a small, very serious orange robot stamping the same green head-and-shoulders mark along an endless strip of paper. The strip runs from a printer across the desk and in folds over the floor. Someone in an orange hoodie watches wearily, chin in hand." />
  <figcaption>Speaker 1, meet Speaker 1.</figcaption>
</figure>

I'd been cutting the recording into little pieces whenever somebody spoke and sending
each piece to Deepgram separately. Every few seconds, I was introducing Deepgram to a
brand new Speaker 1. Worse, on a nearly hour-long call, a single HTTP `408` timeout blew
up the whole job.

Meanwhile, I'd already gone to the trouble of recording `me` and `them` separately.

I stitched the pieces back together by channel and turned roughly five hundred tiny
requests into two: one for my microphone, and one for everyone else on the call. It
doesn't magically separate every voice in a big group meeting, since `them` holds all the
remote audio together, but it immediately stopped my own voice from turning into four
hundred strangers.

## The other person could barely hear me

Everything worked fine with headphones.

Then I took a call on my Mac's built-in speakers.

The other person's voice went into `them`, came out of my laptop speakers, and walked
straight back into `me` through my microphone. Now my transcript had two copies of
everything they said.

Apple has a switch for this. I turned on macOS voice processing for hardware echo
cancellation.

The first thing I noticed was that my live call suddenly sounded thinner and quieter,
like old phone audio.

Three days later, I took another call on speakers. The person on the other end could
barely hear me.

I'd managed to break my own microphone in the middle of a meeting because I wanted
better meeting notes.

That was the end of that experiment.

There was something wonderfully stupid about the whole problem. I already had a clean
recording of the exact sound I was trying to get rid of.

I'd called it `them`.

And I didn't need to get rid of it until after I hung up.

I turned off Apple's voice processing and moved echo cancellation into the offline
transcription pipeline. Once the call ends, Tape lines up the two recordings, accounts
for the tiny delay between the laptop speakers and the microphone, and uses the clean
`them` track to subtract the echo out of `me`.

On my test recording, that knocked the echo down by nearly 40 dB. My own voice changed
by 0.05 dB.

Nothing has to touch my live microphone anymore.

I started building Tape so I could capture full transcripts without a bot getting in the
way, and nearly muted myself in the process. Now it sits quietly in my menu bar across
Zoom, Google Meet, and Slack Huddles, never asks for Screen Recording, lets the echo wait
until after I hang up, and drops clean local transcripts straight into my own workflow.

As an unexpected bonus, between Abra saving every voice-typing clip locally and Tape
capturing clean, separated recordings of my voice in real conversations, I'm quietly
building a local dataset of my own mixed accent. I already have a few ideas for what to
do with that.
