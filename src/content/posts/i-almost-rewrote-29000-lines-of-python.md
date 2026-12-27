---
title: "I almost rewrote 29,000 lines of Python"
description: "I spent a Friday night trying to get my phone to say hello. A week later, I was ready to rewrite my entire backend to save about a millisecond."
pubDatetime: 2026-03-28T18:00:00-07:00
draft: false
tags: ["voice", "go", "python", "webrtc", "architecture"]
---

<figure>
  <img src="/images/voice-pipeline/waiting-for-hello.webp" width="1500" height="1000" alt="Watercolour of a tired person in an orange hoodie at a desk late at night, chin in hand, nose almost touching a phone with a dark, blank screen. A flip clock says 9:52 PM." />
  <figcaption>Ninety minutes into a conversation with myself.</figcaption>
</figure>

Last Friday morning, I woke up convinced I should rewrite 29,000 lines of Python in Go.

I'd built a voice service in Go the week before, and I liked working in it a little too
much.

I also had a fairly short memory. The Friday before that, I'd spent ninety minutes trying
to get that same Go service to say hello.

Then I added up the milliseconds. Out of roughly 800, Python was accounting for less than
two.

## I wanted to talk, not type

Last month, I wanted to be able to ramble at my personal second-brain project. Half a
thought, three tangents, a bunch of ums, and somewhere in there an idea worth keeping.

I particularly wanted this in the shower.

To get something working fast, I built the first version on Pipecat. It got me from an
empty directory to a working live voice call in about fourteen hours.

It worked beautifully on my home Wi-Fi. On a corporate network, I could sit there for a
full minute listening to absolutely nothing. Debugging Pipecat's WebRTC integration turned
out to be harder than just implementing the spec myself.

On my iPhone, the assistant could hear its own voice coming out of the speaker and would
interrupt itself.

Then on March 12, non-fatal text-to-speech errors started leaking to the client and
triggering reconnect loops that spawned duplicate pipelines. Four minutes after chasing
that loop, I was writing a design doc for a new voice service in Go. Apparently that was
how long I was willing to be reasonable.

## Ninety minutes of silence on a Friday night

By Friday morning, March 13, the first version of the Go service was nine files and 1,125
lines of code. That afternoon I added a minimal native iOS app so I could hand echo
cancellation to Apple's hardware instead of fighting a WebView.

That night I paired them together and got ninety minutes of complete silence.

One of the problems was that I was sending mono audio. To send mono audio over WebRTC, I
apparently had to announce that I was sending two channels. I also had to keep sending
audio while I was silent so the receiver's decoder wouldn't go to sleep.

I fixed both of those on the server, and my phone was still completely quiet. No greeting
from the speaker. No little orange microphone indicator on the Dynamic Island.

At 9:52 PM, I handed both repositories to Codex and typed: *"i lost hope, still nothing
works. and go and take over both the projects and fix it."*

The last bug was on the phone: my code was configuring `AVAudioSession` directly and
fighting WebRTC's own audio session for control of the microphone. Forty-nine minutes
later, at 10:41 PM, the little orange microphone indicator finally came on, and my phone
said hello.

## Am I done talking?

My phone could finally hear me. It had terrible timing.

Once duplex audio worked, I discovered I pause a lot in the middle of sentences. Sometimes
I'm done talking. Sometimes I'm trying to remember a word. Both sound remarkably similar
to a microphone.

I tried two ways of figuring this out inside Go. One was an audio-based C++ model that
listened to how I sounded. The other was LiveKit's text-based ONNX model, which read what
I'd said so far and predicted whether the sentence was finished.

I spent a while wondering why LiveKit's model was giving me such strange answers. The
end-of-turn token I was looking for was `151645` in the original Qwen vocabulary. In
LiveKit's custom vocabulary, it was `2`. I'd been reading the wrong probability out of the
table the whole time.

At 3 AM on March 19, I benchmarked both models side by side on a small server with 4 GB of
RAM. The audio model used roughly a third of the idle memory (181 MiB against 533 MiB) and
about three times the CPU during an active call. I had CPU to spare and was running tight
on memory.

That settled it.

## The other 798 milliseconds

By the following Friday, March 20, I was enjoying Go enough to start looking suspiciously
at the rest of my codebase.

All 29,000 lines of it.

The Go voice pipeline was still bolted onto my Python backend through a generic text-chat
endpoint, and transcripts kept going missing. Rewriting the backend in Go felt tempting. I
asked both Claude and Codex to audit the idea before I touched anything. Both came back
with roughly the same estimate.

<figure>
  <picture>
    <source media="(max-width: 640px)" srcset="/images/voice-pipeline/where-800-ms-went-phone.svg" />
    <img src="/images/voice-pipeline/where-800-ms-went.svg" alt="Hand-drawn timeline of one voice reply of about 800 milliseconds: about 300 waiting for me to finish, 200 to 400 for the first bit of text, 150 to 200 for the first bit of audio. A magnifying glass shows a thin orange sliver, the Python overhead, at under 2 milliseconds." />
  </picture>
  <figcaption>The part I wanted to rewrite is under the magnifying glass.</figcaption>
</figure>

A typical voice reply took roughly 800 milliseconds from the moment I stopped speaking.
Waiting to decide I was done took around 300. Waiting on the language model for the first
bit of text took roughly 200 to 400 milliseconds, and turning it into the first chunk of
audio took another 150 to 200.

The Python framework overhead I was worried about? Less than two milliseconds.

I was about to spend weeks getting my phone to answer me a millisecond sooner.

I ended up keeping both. Go handled the call: WebRTC, audio frames, turn-taking, and
barge-in. Python remembered who I was, what I'd talked about, and what tools it could run.
They kept a persistent WebSocket open between them instead of pretending a voice call was
a text chat.

One of the first things I built on top of that protocol was a listen-only mode for the
shower, where I could ramble for as long as I liked and the assistant would never say a
word back.

I'd spent a week getting it to speak.

## "Did you finish the story?"

Walking away from Pipecat and keeping Go on the audio gave me full control. A pre-built
framework gets you running in fourteen hours, right up until you have to bend your
project around someone else's abstractions. I prefer breaking things down from first
principles and tailoring the solution to my own problem instead of fitting into a generic
one.

The catch is that building from scratch opens Pandora's box: you immediately start
running into all the subtle edge cases the framework had already solved for you.

A week later, I asked my assistant to tell me a story.

Halfway through, I interrupted it.

"Did you finish the story?"

It said yes. It told me it had completed the whole thing.

I was sitting there with half a story.

<figure>
  <img src="/images/voice-pipeline/half-a-story.webp" width="1500" height="1000" alt="Watercolour of a bewildered person in an orange hoodie holding a strip of a painted sailboat story, torn off in the middle of a big wave. Across from them a beaming orange robot holds a book showing the whole journey, with the boat safely on an island." />
  <figcaption>I was still waiting for the ending.</figcaption>
</figure>

When I interrupted, Go threw away the audio still waiting to play on my phone, while the
conversation history had already saved the entire generated reply. As far as my
assistant's memory was concerned, I'd heard every word.

None of the real problems in a voice assistant were hiding inside Python's two
milliseconds. They were sitting in the phone's audio session, the turn detector, and the
gap between what a model generates and what actually comes out of a speaker.

Getting my phone to say hello wasn't the finish line. It was just the beginning of a new
journey. And I still have all 29,000 lines of Python.
