---
title: "I went back to typing"
description: "Five months after building Abra, I had over a thousand recordings of myself and zero corrected transcripts. A 37.5-second training run on my Mac cut word errors by 35% on fifteen held-out clips."
pubDatetime: 2026-12-16T21:30:00-08:00
draft: false
tags: ["abra", "mlx", "voice", "lora", "macos", "open-source"]
---

<figure>
  <img src="/images/abra-part2/listening-to-the-keyboard.webp" width="1500" height="1000" alt="Watercolour of someone in an orange hoodie typing on a laptop, mouth closed, completely absorbed. On the desk a small orange robot leans in with a hand cupped behind its head, eyes wide, listening for a voice." />
  <figcaption>It was still waiting for me to say something.</figcaption>
</figure>

This past Sunday, I realized I had quietly gone back to typing.

Five months earlier, I'd built [Abra](/posts/i-got-throttled-for-talking-too-much/) so I
could dictate long prompts to coding agents locally on my Mac.

I have a mixed non-native accent and a lower speaking voice. When I said *"the
platform"*, Abra typed *"D platform"*. *"Claude session"* became *"clot session"*.
*"oxlint"* became *"aux length"*.

My personal favorite was *"What do we really need"*, which came out as *"Would be really
nude"*.

By the time I'd finished correcting a prompt, I could have typed it.

Then I opened Abra's database. Five months of dictation. Over a thousand recordings of
me talking.

**Zero corrected transcripts.**

## My 22 MB app ate 16 GB

It took me a while to get around to my accent. For a couple of months, I was mostly
trying to keep Abra alive.

After three weeks of continuous uptime in September, Abra froze solid on the main
thread inside Apple's `AVAudioEngine` after an audio device change. Moving every audio
call onto a dedicated serial queue with a six-second watchdog fixed that.

Then in October, after fifteen days of uptime, my Mac was using 22.2 GB of its 22.5 GB
of swap.

The Swift menu-bar app was using 22 MB.

The Python process behind it had helped itself to **16.1 GB**, spread across 6,527 Metal
buffer regions.

Replaying thirty varying-length clips showed active memory stayed flat at 1.21 GB, while
MLX's GPU buffer cache grew by roughly a quarter-gigabyte per clip because MLX's default
cache ceiling on a 24 GB MacBook Air is nearly all of RAM. Calling `mx.clear_cache()`
after each clip kept the cache at zero for about 45 milliseconds of overhead, and moving
that cleanup onto a background thread later dropped the live cost to zero.

## I was sure it was the microphone

Back in August, while building [Tape](/posts/i-made-the-wrong-thing-quieter/), I'd
written down a problem with trying to find a speech dataset for my accent.

My accent had wandered away from Indian English years ago. I could train on thousands of
hours of other Indians speaking English and still have a fairly poor description of how
I speak.

I did, however, have over a thousand recordings of one particularly relevant Indian.

On Sunday night, I wrote down twenty-seven ideas for fixing Abra and asked `gpt-6.3-astra`
to tear them apart.

I got a **C+**.

It threw out a third of my ideas, including the one I was most attached to. I had been
convinced *"D platform"* meant the microphone was clipping the start of my speech.

Looking at the waveform showed 650 milliseconds of perfectly good silence before I
started speaking.

Apparently, I'd been blaming the microphone for *"D platform"*.

## Fourteen models and six minutes of me

I ran fourteen speech models across seventeen setups, plus nine repair LLMs, on a little
over six minutes of me talking: thirty clips, with twenty-one places where I knew
Parakeet v3 had got something wrong.

The repair models had an understandable problem. Given *"Would be really nude"*, how was
a text model supposed to work its way back to *"What do we really need"*? Small local
LLMs on a 24 GB MacBook Air did even worse, hallucinating prompt examples or dropping
sentences.

Big speech models had their own disqualifiers. `gpt-4o-transcribe` got 18 of 21 right,
then silently chopped the ends off two 13-to-14-second clips. I'd rather keep the ends
of my sentences. `granite-speech` pushed my M2 Air up to nearly 7 GB of Metal memory.

I settled on `cohere-transcribe-2.0-8bit`. It recovered nine of those twenty-one
mistakes out of the box, truncated nothing, and stayed flat at 2.46 GB of RAM. Median
latency on my Air was 573 ms, with the tail around 1.58 seconds.

It also took NumPy audio directly without spawning `ffmpeg`, and supported LoRA training
in MLX.

That last bit was about to come in handy.

I made Cohere the default, added pause-chunked local streaming so long dictations
transcribe piece by piece while I'm still holding `Fn`, and wired an optional,
off-by-default live repair pass on Groq running `qwen/qwen3.8-27b` with reasoning turned
off (about 180 ms, fast enough to keep dictation feeling instant, with an automatic
fallback provider if Groq hiccups).

I also added an opt-in bridge between Abra and [Temple](/posts/the-tab-was-never-the-problem/).
Over Temple's local control socket, Abra pulls read-only context from the focused agent
tab (with live screen lines opt-in and never saved to disk) so live repair actually knows
the repo, filenames, and terms I'm talking about. Owning my toolchain end to end means I
can build tight, focused integrations like Temple-to-Abra directly instead of fighting
clipboard hacks.

## Six cents caught a mistake I missed

There was an obvious way to get training data. If I dictated something and hit Enter
without changing it, I could assume Abra had got it right.

Unfortunately, I know the person hitting Enter.

I let small mistakes through all the time because fixing them costs more keystrokes than
they're worth. Training on unedited sends would just bake my worst mishears straight
into the model.

So I gave Abra two ways to learn in the background without touching live dictation
latency. First, through that same Temple bridge: after Abra confirms a paste landed in
the focused tab, it watches the session transcript for any words I fix before hitting
Enter and saves those edits straight into the database as verified ground truth, while
untouched sends stay unverified.

Second, a background **Shadow Teacher** checks the rest of my clips asynchronously. I
put `gemini-decision-2` in front as a single-pass, non-generative audio gate before ever
invoking `gemini-4-neon`. When the teacher agrees with the transcript, the clip counts as
verified on its own; when it spots a mismatch, it flags the clip for review.

That gate checks the recording against the transcript in roughly 350 ms warm median
(521 ms cold), costs about six cents per thousand checks, and rules out 71% to 80% of
clips before the bigger model ever runs.

In my eighteen-case benchmark, it flagged a clip I'd already marked as good.

The transcript said *"code review"*.

Checking the audio proved I'd actually said *"get one review"*.

My live repair model had made the sentence sound more like something I might say. I'd
read right past it, and a six-cent-per-thousand audio gate caught it.

<figure>
  <img src="/images/abra-part2/listening-again.webp" width="1500" height="1000" alt="Watercolour of someone in an orange hoodie and a small orange robot, heads tilted at the same angle, each with one ear against a little loudspeaker. A thin green line of sound curls up between them." />
  <figcaption>What did I actually say?</figcaption>
</figure>

Anything flagged lands in Abra's native Review queue, where I can play the waveform and
hit `A` to approve, `E` to edit, or `R` to reject.

## The first run got worse

By this morning, I had 84 verified clips.

I put 69 aside for training and kept 15 out of reach of the trainer. Those fifteen clips
contained 195 words.

Before I trained anything, Cohere needed 20 edits to get those words right (a 10.26%
word error rate). That was the number to beat.

I wrote a pure-MLX QLoRA trainer directly inside Abra (zero PyTorch, zero cloud GPUs),
locked a deterministic 20% hash-based holdout split so training clips could never leak
into validation, and added an automatic promotion gate: a new adapter only goes live if
held-out word error rate actually drops.

My first run took 56.5 seconds. Rank 16, the top four encoder layers, three epochs.

Training loss fell from `0.65` to `0.19`.

I'd made Abra worse.

On the fifteen recordings it had never heard, it now needed 25 edits instead of 20. Word
error rate had climbed from 10.26% to 12.82%. Classic overfitting on a small dataset.
Abra rejected the adapter automatically.

I tried again with rank 4, the top two encoder layers, two epochs, and a gentler
learning rate.

**37.5 seconds later, I had a 2.24 MiB adapter.**

Thirteen edits. A word error rate of 6.67%. Seven fewer corrections across those 195
words, a 35% relative improvement, and zero empty outputs.

Abra promoted it.

<figure>
  <picture>
    <source media="(max-width: 640px)" srcset="/images/abra-part2/abra-gate-phone.svg" />
    <img src="/images/abra-part2/abra-gate.svg" alt="Hand-drawn bar chart of held-out word error rate on 15 clips and 195 words, lower is better. Base: 10.26%, 20 edits. Run 1: 12.82%, 25 edits, rejected, although its training loss fell from 0.65 to 0.19. Run 2: 6.67%, 13 edits, promoted." />
  </picture>
  <figcaption>The first adapter cost me five extra edits. The second saved me seven. Both are measured against the same base model.</figcaption>
</figure>

Fifteen clips is still a small test. I also changed several things between runs, so I
can't tell you which one mattered most. Abra's auto-train loop now runs on its own in
the background whenever my Mac is plugged in and idle, folding in verified clips from my
Temple edits and the Shadow Teacher, and still has to beat the held-out set every time
before promoting a new adapter. I kept the one-click rollback too.

The adapter took 37.5 seconds to train.

It took me five months to notice the zero.
