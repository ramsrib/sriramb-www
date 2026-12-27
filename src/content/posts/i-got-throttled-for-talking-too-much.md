---
title: "I got throttled for talking too much"
description: "Wispr Flow told me I'd talked too much. Ten minutes later I had my own dictation script. Two days later I was feeding my Mac half a second of silence every minute."
pubDatetime: 2026-07-19T19:00:00-07:00
draft: false
tags: ["abra", "voice", "macos", "mlx", "open-source"]
---

I got throttled for talking too much.

I've been dictating most of my prompts to coding agents lately. Somewhere along the way I
apparently had enough to say that Wispr Flow sent me a message saying I'd crossed a limit
and it was going to slow me down.

I'd already been a little uncomfortable with things I dictate into a terminal leaving my
Mac. Getting rate limited on my own voice did it.

How hard could it be to build my own?

## Ten minutes, then two days

About ten minutes later, I had a little Python script running `parakeet-mlx` on my Mac
inside `Terminal.app`.

I held down a key, said something, and let go. A quarter of a second later the text was in
my clipboard, completely offline.

It worked so well on the first try that I couldn't just leave it as a throwaway script.
Now I actually had to turn it into a real Mac app.

I called it **Abra**. I'd come across the Aramaic phrase *avra kehdabra*, loosely
translated as *"I create as I speak,"* and it was too good to pass up.

The remaining ten minutes took me two days.

## I had disabled my own microphone

The first wall was the `Fn` key. It is the single best push-to-talk key on a MacBook, and
macOS special-cases it so Python's `pynput` simply cannot see it.

The second wall was funnier. I tried running the script from my usual terminal, held down
the key, and spoke.

Pure, crisp silence.

A month earlier I'd [forked Warp into Tarp](/posts/forking-warp-into-tarp/). One of the
things I'd very deliberately done was strip out its microphone entitlement. I had no
reason to let my terminal listen to me. The Python script was running inside Tarp, so it
inherited Tarp's permissions.

Apparently I'd done a pretty good job.

<figure>
  <img src="/images/abra-part1/the-terminal-that-couldnt-hear-me.webp" width="1500" height="1000" alt="Watercolour of someone in an orange hoodie speaking earnestly into a laptop with a hand on their chest. The laptop's dark green screen shows one flat line. Beside it a small orange robot sits contentedly in enormous green ear defenders." />
  <figcaption>My terminal, doing exactly what I'd asked.</figcaption>
</figure>

I ended up writing a little Swift app that lives in the menu bar. It gets its own
microphone permission, catches `Fn`, and talks to a Python process that keeps the model
loaded. I can still hold down `Fn` and use the arrow keys without accidentally dictating
something.

I also spent some of those two days writing a Python script to synthesize two tiny WAV
files out of sine waves for the *ding* when recording starts and the *dong* when it stops.

I generated them from sine waves. Of course I did.

## Come eat and push

I've still got the first thing I dictated on Thursday night. It took 228 milliseconds.

From the beginning I had Abra save the audio, the transcript, and how long it took, all
locally in SQLite on my Mac. Which means I also have a fairly comprehensive record of what
Abra thinks I sound like.

I said *"commit and push."*

Abra heard *"come in and push."*

Another time it heard *"come eat and push."*

My favorite was trying to run Abra itself.

```text
uv run a bra
```

I started putting the phrases I say a lot into a little `vocab.toml` file. The nice thing
about keeping the recordings locally is that I can change something and replay the exact
same clips through Abra again. I don't have to sit there trying to say *"commit and push"*
in the exact same way I said it last Thursday.

## Half a second of silence

On Saturday, the Python prototype stopped listening to me.

It also stopped listening to `Ctrl+C`.

I ran `sample` on the stuck process and found a deadlock in CoreAudio. I'd been opening the
microphone every time I pressed the key and closing it every time I let go. Eventually,
closing it got stuck. In the Python shell, I switched to opening the microphone once on
launch and only capturing audio while holding the key, playing chimes out-of-process with
`afplay`, and calling `os._exit()` to quit. The polite way of shutting down was the thing
that kept hanging. (In the Swift shell, `AVAudioEngine` paused cleanly between clips while
keeping `afplay` for the chimes.)

The other bug took me a little longer to notice.

If I dictated back to back, short clips finished in about 250 milliseconds, and clips
within thirty seconds of each other averaged around 790 milliseconds across all lengths.
If I stepped away for five minutes and came back, the first clip averaged 1.65 seconds.

One took **8.8 seconds**.

I had managed to build a dictation app that got slower when I stopped using it.

My best guess was that macOS had been paging out the model weights while I was quiet, and
the next time I spoke I had to wait for them to come back.

So now, once a minute, if I'm not talking, I feed the model half a second of silence.

That's enough to keep it warm.

<figure>
  <img src="/images/abra-part1/half-a-second-of-silence.webp" width="1500" height="1000" alt="Watercolour of an empty chair with an orange hoodie over its back. On the desk a small, very serious orange robot feeds a long strip of paper into a laptop. The strip and the laptop's screen both show one flat line, and a kitchen timer stands beside it." />
  <figcaption>Once a minute, if I'm not talking.</figcaption>
</figure>

By this evening I'd signed Abra, notarized it, and tested it on a second Mac. It's on
[GitHub](https://github.com/ramsrib/abra) and Homebrew (`brew install ramsrib/tap/abra` on
Apple Silicon).

I can talk to my coding agents as much as I like now. Nothing I say leaves my Mac.

I spent Thursday trying to figure out why my terminal was recording silence.

By tonight I'm feeding the model silence on purpose, once a minute.
