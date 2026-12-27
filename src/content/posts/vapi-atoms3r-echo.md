---
title: "$20 personal voice assistant"
description: "I put a Vapi voice assistant in a $20 M5Stack button. It worked, then it started interviewing itself, and the two knobs I reached for first could never have fixed that."
pubDatetime: 2026-09-12T17:00:00-07:00
modDatetime: 2026-12-25T12:00:00-08:00
draft: false
tags: ["vapi", "esp32", "voice", "hardware"]
---

[Vapi](https://vapi.ai) runs voice agents. I first built a WebRTC version of this ESP32
voice badge back in 2025 for a VapiCon hardware workshop, and this week I revisited it to
see how much cleaner it gets over WebSockets instead: press a physical button, talk, press
again to hang up. The hardware is a $20 M5Stack AtomS3R with a speaker-and-mic board
clipped underneath. That board is called the Atomic Echo Base. Hold that thought.

<figure>
  <picture>
    <source media="(max-width: 640px)" srcset="/images/vapi-atoms3r/atoms3r-hardware-stack-phone.svg" />
    <img src="/images/vapi-atoms3r/atoms3r-hardware-stack.svg" alt="Annotated hardware diagram of the M5Stack AtomS3R clipped onto the Atomic Echo Base" />
  </picture>
  <figcaption>The $20 two-piece stack: screen-button on top, ES8311 mic and speaker clipped 2 cm apart underneath.</figcaption>
</figure>

I figured the hard part would be the transport. Getting live audio off a microcontroller
and into a voice API is the bit with protocols in it, and protocols are where afternoons go.

The transport was fine. Then the assistant started talking to itself.

## Skipping WebRTC turned out to be good news

Everyone's mental model of a voice device is a WebRTC client, which is how I built the
2025 workshop badge. On a microcontroller, though, WebRTC drags in a lot of machinery,
and Vapi's default Daily WebRTC transport has no embedded C client anyway (the SDKs are JS,
Swift, Kotlin, Python and Rust, with a closed binary core).

So this time I went straight for the `vapi.websocket` transport. One HTTPS POST creates
the call and returns a websocket URL; after that, binary frames carry raw 16 kHz PCM in
both directions and text frames carry JSON. No ICE, no DTLS, no SDP, no peer connection.
Uncompressed PCM runs 256 kbit/s each way, about 16x what Opus would cost. On WiFi that's
nothing.

The whole transport is one file, and it worked on the first real call: `POST /call` came
back 201, the socket opened in 470 ms, the first audio landed at 570 ms, and every inbound
frame was exactly 640 bytes (20 ms of audio).

Press the button. Green screen. The assistant says hello.

## Then it interviewed itself

The firmware prints the transcripts Vapi sends back, `user:` and `assistant:` lines. This is
what the first conversation looked like:

```
assistant: Hello. Thank you for visiting. Could you please tell
user:      hello. Thank you for visiting. Could you please tell me your
assistant: Hello. Thank you for
user:      hello. Thank you for ringing
```

<figure>
  <img src="/images/vapi-atoms3r/interviews-itself.webp" width="1500" height="1000" alt="Drawing of a tiny voice gadget with a clipboard interviewing its own reflection in a mirror, both saying Hello. Thank you for visiting., while a person with a coffee sits ignored" />
  <figcaption>The first interview. I wasn't needed.</figcaption>
</figure>

Every `user:` line is the previous `assistant:` line, 860 ms later. The speaker is 2 cm
from the microphone, the mic hears everything the speaker says, Vapi transcribes it as the
caller, and the assistant politely answers itself. It kept this up for a minute and forty
seconds, then said goodbye and hung up on itself.

The Echo Base. I should have taken the hint.

There is an acoustic echo canceller in the audio pipeline, and I'd assumed it was doing its
job. The chip on the board even loops a copy of the speaker signal into the right channel of
the mic stream so the canceller has a reference to subtract.

I checked it. Register `0x44` read back `0x58` (reference enabled), and when I played a
test tone the reference channel was silent at rest and loud with the tone. The canceller was
configured, fed, and running. And cancelling nothing.

## I reached for the wrong knobs, twice, then the right one, which also failed

My first theory was that the mic was clipping. A saturated signal is nonlinear and a linear
canceller can't subtract it. I stated this confidently, then measured it: the peak was
25355 out of a possible 32767. Hot, not clipped. Theory one lasted about a minute.

Then I measured the thing that mattered. With the speaker at its default volume (85), the
echo arriving at the mic was **8.8 dB louder than the canceller's own reference signal.** A
canceller can't converge when the echo overpowers the reference it's trying to subtract.
That was real, and it pointed at a fix: the codec boots the mic at 30 dB of gain, which is
a lot for a mic 2 cm from a speaker. I cut it to 18 dB. The echo vanished.

So did I. Vapi got nothing. The assistant said "Are you still there?" three times and gave
up. Zero `user:` lines in the log. The speaker is 2 cm from the mic and I'm 40 cm away, so
cutting the mic by 12 dB buried my voice below what speech-to-text could hear.

Fine: put the level back *after* the canceller, where the echo has already been removed.
12 dB of digital makeup gain, applied downstream. My voice came back. So did the echo, now
with a clipping warning on top.

That was the moment the arithmetic finally landed. Sort the knobs by what they do to the
*ratio* of echo to my voice at the microphone, because that ratio is the only thing the
speech-to-text cares about:

| knob | echo | my voice | ratio |
|-|-|-|-|
| analog mic gain (down) | down | down | unchanged |
| digital makeup gain (up) | up | up | unchanged |
| speaker volume (down) | down | same | better |
| the canceller | down | same | better |

**Both gain knobs scale the echo and my voice by exactly the same amount.** They can never
separate the two. They only trade absolute level against whether the canceller converges,
and I'd spent two flashes and two billed calls turning them, with the table sitting right
there.

<figure>
  <picture>
    <source media="(max-width: 640px)" srcset="/images/vapi-atoms3r/echo-geometry-and-gain-phone.svg" />
    <img src="/images/vapi-atoms3r/echo-geometry-and-gain.svg" alt="Diagram showing the 2 cm speaker-to-mic loop and why analog mic gain and digital makeup gain leave the echo-to-voice ratio unchanged" />
  </picture>
  <figcaption>Both gain knobs sit after the mic combines echo and voice, so neither can ever change their ratio.</figcaption>
</figure>

So, the one knob left that I controlled: speaker volume, 85 down to 60. That's 12.5 dB less
echo reaching the mic and no change to how loudly I'm speaking. This one had to work.

The next call transcribed the assistant's own voice as the caller again. Just quieter.

Which settles it. If 12.5 dB of ratio isn't enough, the cancellation on this board is too
shallow for any setting to hide what's left, and the answer isn't to cancel the echo better.
It's to stop listening while the echo is happening.

## The API that always said zero

The plan: hard-mute the microphone whenever the assistant is audible. That's a real
technique, and the device has an advantage a canceller doesn't. I write every inbound
frame to the speaker myself. I know exactly what the far end is about to say. The only hard
part is *when*, because playback lags the websocket by a few hundred milliseconds of
buffering, and muting the mic at the moment the frame *arrives* covers the wrong window.

The audio library has a function that reports how much is buffered:
`av_render_get_audio_fifo_level()`. I built the gate on it and it made things worse. I
added telemetry, which I should have done two fixes earlier, and the telemetry said:

```
fifo 0 ms (max 0)
fifo 0 ms (max 0)
fifo 0 ms (max 0)
```

Every call. Zero. The gate had no idea when anything would play, so it muted the moment a
frame arrived, held for a fixed 400 ms tail, and opened again while the speaker was still
mid-sentence. Across a call it was shut anywhere between 12% and 99% of frames with no
relationship to whether the assistant was speaking. A correct design, aimed at the wrong
moment, looks exactly like a wrong design.

## I know when the speaker will speak, because I fed it

The fix needs no API at all. I'm the one feeding bytes to the speaker and I know the sample
rate (16 kHz, so each 640-byte frame is 20 ms), which is enough to keep my own playout
clock: the wall-clock time when everything queued so far will finish playing.

When a new frame arrives, it starts playing either right now (if the queue already drained)
or right after the previous frame finishes, and it pushes the clock forward by 20 ms. If the
frame carries speech, the mic stays muted until that new end time plus a 400 ms tail.

That clock reports a lead of 142 to 300 ms on this board. Which is the real number the
library function was reporting as zero.

<figure>
  <picture>
    <source media="(max-width: 640px)" srcset="/images/vapi-atoms3r/fifo-vs-playout-clock-phone.svg" />
    <img src="/images/vapi-atoms3r/fifo-vs-playout-clock.svg" alt="Timeline comparing the broken FIFO level API reporting 0 ms against the byte-counted playout clock with 142 to 300 ms lead" />
  </picture>
  <figcaption>Muting on arrival reopens mid-sentence; tracking queued bytes shifts the gate onto the actual playback window.</figcaption>
</figure>

```
gate: shut 101/101 | playout lead 177 ms | mic pk POST-gate 0     <- assistant speaking
gate: shut   0/101 | playout lead 187 ms | mic pk POST-gate 1773  <- my turn
```

One hundred and one frames out of one hundred and one muted while the assistant talks,
with a post-gate microphone peak of zero. Then it opens, and I'm the only voice in the
room. The next conversation went like this:

```
user:      Oh, I am free. I'm here to see a puppy.
assistant: your name is Free, and you're here to see a puppy. Is that correct?
user:      Yes.
```

It misheard my name. It did not mishear its own.

## What it can't do

I can't interrupt it. While the assistant is speaking the mic is dead, so talking over it
does nothing. I tap the button to cut it off. On hardware where the speaker sits 2 cm from
the mic and the canceller is this weak, echo-free and interruptible are not both on the
menu, and I'd rather have a device that hears me than one I can interrupt.

The mute is the fix. The gain work still matters at the edges, during the fraction of a
second while the gate is opening and the canceller is all that sits between the speaker
and the transcript. The final setup is 24 dB on the mic, 6 dB of makeup gain applied after
the canceller, and the speaker at 90. All of it measured, none of it guessed, and the boot
probe that produced the numbers is in the repo for the next enclosure.

The thing I actually learned isn't about echo. Three fixes in a row failed because I
reasoned from a model of what should be happening. The one that worked came from a log
line that said what was happening. I'll instrument first next time. I say that every time.

The firmware, the measurements, and the three wrong turns written up so nobody repeats
them are at
[github.com/ramsrib/vapi-atoms3r-voice](https://github.com/ramsrib/vapi-atoms3r-voice).
