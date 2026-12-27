---
title: "The camera was interrupting me"
description: "I built a camera-aware talking face on a SenseCAP Watcher in three days. A 100 Hz tick rate looked like a dead NPU, three TLS sockets blamed the screen, and the camera kept interrupting me."
pubDatetime: 2026-09-14T19:00:00-07:00
draft: false
tags: ["vapi", "esp32", "hardware", "voice", "c", "open-source"]
---

<figure>
  <img src="/images/watcher-face/a-little-closer.webp" width="1500" height="1000" alt="Ink and watercolour drawing of an engineer in an orange hoodie kneeling at a low wooden bench, chin on the table top. At arm’s length he holds a yellow tennis ball right against a small round-screened gadget. The simple face on its screen stares at the ball with big eyes, and an unplugged cable hangs over the edge." />
  <figcaption>Hold it up a little closer.</figcaption>
</figure>

Two days ago I put a [Vapi voice assistant into a $20 button](/posts/vapi-atoms3r-echo/).
Now I wanted to get rid of the button.

I had a Seeed SenseCAP Watcher sitting on my parts shelf: a little round 412x412
touchscreen with an ESP32-S3, a camera, a mic, a speaker, and a dedicated Himax WiseEye2
chip for on-device vision. I wanted to turn it into an animated talking face. Walk up to
it and it starts a conversation; hold something up and it knows what you're holding; walk
away and ten seconds later it hangs up.

Three days and ~3,000 lines of C later,
[vapi-watcher-face](https://github.com/ramsrib/vapi-watcher-face) works. (One warning if
you build it yourself: I deliberately left out `make erase`, because erasing `0x9000`
permanently wipes the board's factory identity partition.)

## So I wrote two flashers

I didn't even get past block zero at first. The Watcher's CH342 USB-serial chip silently
drops host writes larger than 256 bytes regardless of baud rate, so the first thing I
wrote was a custom flasher forcing 256-byte uncompressed writes.

Once the firmware booted, every command I sent to the Himax vision chip timed out, logging
over 112 "request not found" errors and 50 buffer overflows every thirty seconds. I
assumed the factory board had shipped without an AI model flashed on the NPU. So I wrote
a *second* flasher, extracted the CDN URL and chunk protocol from the factory image, and
streamed 1,258,000 bytes of TensorFlow Lite onto the Himax chip in 25 seconds.

I rebooted, and got the exact same errors.

The actual bug was one Kconfig line: ESP-IDF defaulted `CONFIG_FREERTOS_HZ` to `100`
instead of Seeed's `1000`. That stretched every tiny sync pause between 256-byte SPI
packets by 10x, pushing replies right past the two-second timeout. Adding one zero to
`CONFIG_FREERTOS_HZ` dropped timeouts from 112 to 1 and buffer overflows from 50 to 0.
The factory Person Detection model had been sitting there the whole time.

Then the camera started sending back perfectly valid, completely black 416x416 JPEGs. I
wrote a `make frame` viewer to inspect them before noticing the lens was physically
covered.

## The screen broke when I made a call

With vision working, I placed my first real call, and the animated face immediately
glitched while the serial log flooded with 100 failed SPI DMA transactions.

Nothing in the logs mentioned networking or RAM, and my single-session selftest reported
a comfortable 99,406 bytes of free internal heap. During an actual call, though, three
TLS connections are alive at once (`POST /call`, the audio WebSocket, and the vision
caption request), and mbedTLS pins roughly 20 KB of static buffers for each. Free
internal RAM was cratering down to **7,478 bytes**, starving the display's SPI DMA
transfers.

Turning on `CONFIG_MBEDTLS_DYNAMIC_BUFFER` and adding a 1.2-second settle delay lifted
minimum call heap from 7,478 bytes to 59,770 bytes, and the SPI failures dropped from 100
to 0.

## Hold it up a little closer

Getting the hardware stable turned out to be the easy half. Next came getting the voice
assistant to actually act like it could see.

My saved assistant insisted *"I'm not able to see you"* even when I handed it a live
description of the room, because a saved system prompt outranks injected context, so I
switched to an inline transient assistant in `POST /call`. Then startup timing bit me:
the person detector spotted me in 3.3 seconds while Wi-Fi took 9.6 seconds to get an IP
address. Switching from an edge trigger to a two-second presence poll fixed the missed
arrivals and immediately placed four billable Vapi calls in six seconds before I added a
call-pending lock.

At another point the assistant stopped describing anything it saw at all. I went back and
read my own system prompt: *"Never announce your senses. Do not say you can see or hear
someone."* The model had taken that literally as a ban on visual commentary. I rewrote it
to forbid announcing the *capability* while still remarking on what's in front of it, and
switched mid-call captions from `system` messages to `user` messages tagged `[device
context]`.

Then I held up a yellow tennis ball and asked, *"What am I holding?"*

The assistant replied, *"Hold it up a little closer."*

I checked the serial log. The vision model had already sent a 640x480 caption reading:
**"A yellow tennis ball with 'Wilson 4' printed on it."** It could literally read the
printing on the ball.

Turns out Vapi's `add-message` endpoint defaults `triggerResponseEnabled` to `true`.
Because I was sending a fresh camera caption every eight seconds, every eight seconds the
camera was taking a turn in the conversation and nudging the assistant to speak. Setting
`triggerResponseEnabled` to `false` fixed it immediately.

I'd spent half the morning trying to figure out why the assistant was giving me such a
weird answer, without realizing it wasn't answering me at all.
