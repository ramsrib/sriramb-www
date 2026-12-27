---
title: "I muted my own doorbell twice"
description: "I spent an afternoon wiring a Vapi voice assistant to my Ring doorbell. It took a call while offline, Node's timer ran 8% slow, and I accidentally stopped my doorbell from ringing twice."
pubDatetime: 2026-07-24T18:00:00-07:00
draft: false
tags: ["vapi", "hardware", "voice", "typescript", "open-source"]
---

<figure>
  <img src="/images/ring-doorman/polite-doorman.webp" width="1500" height="1000" alt="Ink and watercolour drawing of a small orange robot leaning out of a laptop screen, politely lifting its green doorman cap to a video doorbell that lies dead on the desk. Behind the desk an engineer in an orange hoodie rests his chin on his hand and watches with one eyebrow raised." />
  <figcaption>The doorbell is not plugged in.</figcaption>
</figure>

A doorbell is already a voice interface sitting right outside your front door: a mic, a
speaker, and a button.

I'd been resisting the idea of putting a Vapi voice assistant on a doorbell for a while,
and this afternoon I finally gave in. Ninety percent of doorbell rings are a delivery
driver dropping off a package or a visitor showing up while you aren't at the door.
Instead of ringing into an empty house, I wanted to see what happened if an assistant
picked up through the doorbell's own speaker, handled the delivery, and hung up when the
conversation was over.

I had a spare Ring Battery Doorbell sitting on my desk from an older setup (long
unplugged, Ring subscription cancelled months ago). Ring doesn't publish an official API,
so the only way in is the community `ring-client-api` package speaking WebRTC Opus. On
the other side, Vapi exposes a raw 16 kHz PCM WebSocket transport. Two `ffmpeg` pipes
running locally on my Mac looked like enough to bridge the two halves, and I wanted to
feel what the latency was actually like.

I figured getting clean two-way audio across that bridge would be the hard part. Instead,
my Ring doorbell answered its first phone call while it was still sitting offline on my
desk.

## The doorbell was offline

With the doorbell unplugged on my desk, I called `startLiveCall()` anyway. Ring's cloud
happily accepted the call, negotiated an Opus WebRTC session, connected my Vapi assistant,
and let the assistant deliver its entire friendly greeting into the void. Twenty-two
seconds later, Ring quietly tore down the idle call.

Even `camera.hasBattery` returned `false`. On a Ring Battery Doorbell.

I ended up writing a small `rtp-probe` script just to answer a basic question: am I
actually getting any RTP packets from this thing? A live doorbell sends about 50 audio
packets a second; an offline doorbell completes an entire WebRTC handshake and sends zero.

## Where did the other twenty frames go?

Once I plugged in a real live doorbell, the assistant sounded choppy.

I needed to feed `ffmpeg`'s Opus encoder one 20-millisecond audio frame at a time, so I
reached for Node's `setInterval(..., 20)`. Measuring it over five seconds showed it firing
**230 times instead of 250**, running at roughly 92% of real time and continuously
starving the encoder.

Switching to a wall-clock loop anchored on `performance.now()` brought pacing up to 99.7%
of real time, and the choppiness disappeared.

Vapi's WebSocket audio had its own rhythm too: frames arrived in bursts with 50 ms gaps in
between, so dropping a 150 ms jitter buffer (with faint comfort noise so Opus wouldn't
clip the first syllable after silence) smoothed out playback. I also tried 48 kHz audio,
measured the spectrum, and found everything above 8 kHz was 36 dB down. Tripling the
bandwidth bought nothing, so I went right back to 16 kHz.

## What if someone presses it again?

With two-way audio working, I wanted to know what happens if an impatient visitor presses
the doorbell button a second time while the assistant is already talking to them.

I ran a probe script watching all five Ring event and push channels, started a live call,
walked over to the doorbell, and pressed the button again. Every single API channel stayed
dead silent, while the physical chime blasted right over the assistant's voice.

For about five minutes I considered detecting the chime acoustically in the mic feed,
before realizing that meant leaving the chime blasting during conversations, which was the
exact thing I wanted to stop.

So I muted `doorbell_volume` to zero during active calls and restored it on hangup. That
worked great right up until my dev process crashed twice mid-call and left my house
doorbell silently muted.

Now the bridge writes the original volume to `.chime-state.json` before muting (and has a
standalone `restore-chime` command just in case). While debugging it, I also hid my own
fix from myself by calling `process.exit()` before stdout finished flushing the
chime-restore log line.

Two and a half hours and fourteen commits later,
[vapi-ring-doorman](https://github.com/ramsrib/vapi-ring-doorman) is running locally on
my Mac. I put it in fallback mode so I get twenty-five seconds to answer the door myself
(watching Ring's `timed_out` versus `completed` ding state); if I don't pick up, Vapi
answers, handles the visitor, and hangs up via an `endCall` tool half a second after
saying goodbye.

And I double-checked that the doorbell actually rings again. That part was working when I
started.
