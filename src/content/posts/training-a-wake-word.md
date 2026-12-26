---
title: "Training a wake word for my voice assistant"
description: "I had never trained an ML model before. Teaching a 57 KB wake word to hear 'Hey Vapi' on a Home Assistant puck took three versions, the wrong microphone channel, and explained why 'Hey Google' is stuck forever."
pubDatetime: 2026-09-20T11:00:00-07:00
draft: false
tags: ["vapi", "esp32", "voice", "hardware", "ml"]
---

A few days after putting a [Vapi voice assistant into a $20 button](https://sriramb.com/posts/vapi-atoms3r-echo/),
I moved the same idea onto a Home Assistant Voice: Preview Edition. That puck has an XMOS
audio chip that cancels echo in hardware, so I could finally talk over the assistant
instead of hard-muting the microphone.

Flashing Vapi onto it was the whole plan. Training a machine learning model was not in the
plan at all.

Then I noticed the puck runs local wake words like `"Hey Nabu"` right on the chip. I
wondered if I could teach it `"Hey Vapi"` instead. I had never trained a model before, so I
asked an agent whether my Linux box had enough compute to try. It did. So I went for it.

By the end of the week, I had a working 57 KB wake word, a pile of humbling numbers, and a
completely different view of why Google Home never lets anyone rename `"Hey Google"`.

<figure>
  <img src="/images/vapi-ha-voice/ha-voice-pe.png" alt="Home Assistant Voice: Preview Edition hardware puck next to its box" />
  <figcaption>The Home Assistant Voice: Preview Edition puck. Photo: Home Assistant / Nabu Casa (<a href="https://github.com/home-assistant/home-assistant.io">home-assistant.io</a>), <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>.</figcaption>
</figure>

## The 96% model that barely heard me

ESPHome's wake-word engine is `microWakeWord`: a tiny 26,049-parameter streaming network
that listens in 10 ms slices and fits inside about 60 KB on an ESP32. Because a false wake
on my firmware places a real, billable Vapi call, the bar was strict: zero false wakes per
hour on background conversation.

The first surprise was compute. TensorFlow crashed on my RTX 3060 on a single op, so I fell
back to CPU. It didn't matter. At 26,049 parameters, the whole v1 model trained in
**8 minutes and 58 seconds**. The real bottleneck was disk space, not a GPU. Unpacking
negative speech datasets and spectrograms filled my system drive to zero bytes twice before
I moved the data to a bigger volume.

Even picking the phrase taught me something immediately. `"Vapi"` is a coined word, so
text-to-speech guesses it wrong unless I feed it raw IPA phonemes. Worse, when I ran 60
clean synthetic clips of `"Hey Vapi"` through Whisper, it only heard `"Hey Vapi"` half the
time. Most of the rest came back as **`"puppy"` (28%)**, **`"bobby"` (13%)**, and
`"happy"` (3%): the soft `/v/` barely carries energy even in clean audio, and disappears
completely in a noisy room. `"Okay Vapi"` scored 72% on the same test. Four syllables
survive noise far better than three.

<figure>
  <img src="/images/vapi-ha-voice/hey-puppy.webp" width="1500" height="1000" alt="Drawing of a person calling Hey Vapi to a small speaker that does nothing, while a delighted puppy comes running, thinking Hey puppy?" />
  <figcaption>What Whisper heard 28% of the time.</figcaption>
</figure>

Still, I trained v1 on 15,000 synthetic clips (across up to 900 voices) and 4,000 hard
negatives (`"hey puppy"`, `"hey bobby"`, `"hey happy"`). It hit **96.0% validation recall
at zero false accepts per hour**, and flashed straight onto the puck.

In my room, it barely worked. I had to repeat `"Hey Vapi"` over and over just to get it to
answer.

## Adding my own voice, and catching my benchmark lying

Synthetic voices don't sound like me in my room. So for v2 I opened Audacity on my laptop,
said `"Hey Vapi"` about two dozen times (22 clean takes kept), grabbed 84 slices of
ordinary conversation from past Vapi calls as real negatives, bumped synthetic positives to
40,000 clips, and retrained overnight.

The first offline test on those 22 recordings scored **0 out of 22**. For a minute I thought
I had broken the model completely. Then I ran the shipped v1 model through the exact same
script and it also scored **0 out of 22**.

My eval script had two bugs: it stepped the streaming model by 1 slice at a time instead of
3 (feeding every frame into its ring buffer three times), and it never reset internal state
between clips. Fixing the harness gave me numbers I could actually read. v1 caught **10 of
22 (45%)** on my laptop takes, and v2 hit **18 of 22 (82%)** on those same 22 takes (which
were now in its training set), alongside **94.3%** validation recall.

Back on the puck, v2 genuinely felt better.

Until I actually measured it.

## v2 had never heard the actual microphone

The moment that broke the v2 story was reading how the XMOS XU316 chip routes audio.

Its stereo stream isn't left and right ears. It is two different taps out of the same
four-stage audio pipeline:

- **Channel 0** runs through the full chain, ending in automatic gain control (AGC), and
  goes to **Vapi** during a call.
- **Channel 1** taps off *before* AGC (noise-suppressed audio plus a fixed 4x software
  gain) and goes to **`microWakeWord`**.

<figure>
  <picture>
    <source media="(max-width: 640px)" srcset="/images/vapi-ha-voice/xmos-two-tap-routing-phone.svg" />
    <img src="/images/vapi-ha-voice/xmos-two-tap-routing.svg" alt="Diagram of the two-tap XMOS XU316 audio routing showing why v2 never saw channel 1" />
  </picture>
  <figcaption>The XMOS chip feeds Vapi and microWakeWord from different points in its pipeline, so v2 never saw a single clip from channel 1.</figcaption>
</figure>

My 84 "real" negatives came from Vapi call recordings on channel 0. My 22 "real" positives
came from a laptop microphone in Audacity. **v2 had never seen a single clip from the
actual channel the wake word listens to.** Worse, Vapi call recordings never contain real
wake-word hits or misses anyway: a hit fires *before* a call opens, and a miss leaves no
log and no audio anywhere.

So I added a passive `mic_tap` component to the firmware that streams channel 1 over WiFi
alongside inline detection timestamps. Then I walked around my room saying `"Hey Vapi"`
**108 times** across two clean sessions (49 moving around at different distances and
angles, 59 seated right next to the puck).

The 94.3% model fired **13 times out of 108 (12%)**.

That number killed two obvious theories on the spot:

- **"Speak louder."** Hits and misses had almost identical peak loudness. Only 2 of the 10
  loudest tries fired; the second, third, and fourth loudest all missed.
- **"Stand closer."** Walking around the room fired **12.2% (6/49)**. Sitting right beside
  the puck fired **11.9% (7/59)**. Distance changed nothing.

Then I ran those exact same 59 near-field clips through v2 *offline*, with fresh state per
clip. Offline, v2 fired on **20 of 59 (34%)** instead of 7. Almost two-thirds of the
detections v2 could make in isolation vanished inside the live streaming pipeline (most
likely from the built-in voice-activity detector or continuous sliding-window state
decaying over time).

## Recording through the device itself

Now I finally had real channel-1 audio straight from the puck. Before training v3, I caught
one more quiet trap from v2: the stock feature-generation script ignored my train and
validation folders and randomly reshuffled clips across splits behind my back, leaking my
own takes between training and validation.

For v3, I locked the split with MD5 deduplication and strict zero-overlap checks: 66 real
device-path clips for training, 16 for validation, and **26 completely unseen device clips**
held out purely for testing, paired with room noise captured between attempts on channel 1.

Here is how v1, v2, and v3 landed:

| version | real audio in train | val recall (0 false/hr) | laptop eval (22) | unseen device ch1 (26) |
|-|-|-|-|-|
| v1 | none (synthetic only) | 96.0% | 45% (10/22) | n/a |
| v2 | 22 laptop + 84 ch0 negs | 94.3% | 82% *(in train)* | **27% (7/26)** |
| **v3** | **66 ch1 + room negs** | **90.3%** | n/a | **88% (23/26)** |

<figure>
  <picture>
    <source media="(max-width: 640px)" srcset="/images/vapi-ha-voice/val-vs-device-recall-phone.svg" />
    <img src="/images/vapi-ha-voice/val-vs-device-recall.svg" alt="Bar chart comparing synthetic validation recall against unseen device channel 1 recall across v1, v2, and v3" />
  </picture>
  <figcaption>Synthetic validation dipped slightly from v2 to v3, while unseen recall on the puck's own channel jumped from 27% to 88%.</figcaption>
</figure>

Validation recall actually *dropped* slightly from 94.3% to 90.3%, because the synthetic
benchmark was never measuring the real room. On genuinely unseen audio from the puck's own
microphone, recall jumped from **27% to 88%** inside a **57 KB** model, while holding
**0.000 false accepts per hour** on two hours of held-out dinner-party speech.

## Why "Hey Google" is stuck forever

That jump from 27% to 88% is what finally made Google Home click for me.

For years I assumed locking everyone into `"Hey Google"` or `"Okay Google"` was pure
branding. After spending a week chasing a 57 KB model around my room, I get it. Synthetic
speech only got me to a demo. Getting a tiny always-on model to fire reliably in a real
room takes real voices recorded through the exact microphone and audio chain the device
ships with.

A single fixed phrase is how a company collects millions of those real recordings across
every accent, mic, and living room, including mine. Custom wake words throw that entire
flywheel away.

What still feels wild to me is that the barrier moved anyway. Open hardware plus a frontier
model doing the plumbing let someone who had never trained a model before go from curiosity
to a custom on-device wake word in a few evenings.

## What this still doesn't prove

v3's **88% (23/26)** is offline recall with fresh streaming state on one voice in one room.
I haven't re-run the continuous live-room capture on v3 yet, and since v2 lost almost
two-thirds of its detections between offline evaluation and continuous on-device
listening, the live voice-activity detector and sliding-window side of the problem is still
open. It also won't generalize to another person's voice or a louder room without their
recordings, which is the exact point of the Google Home realization above.

And if I ever re-record from scratch, I'd switch to `"Okay Vapi"` in a heartbeat.

The standalone firmware, XMOS tuning notes, and the `mic_tap` capture component are at
[github.com/ramsrib/vapi-ha-voice](https://github.com/ramsrib/vapi-ha-voice).
