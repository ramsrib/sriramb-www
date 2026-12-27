---
title: "I timed Firecracker and kept libkrun"
description: "I went looking for Firecracker's 125 ms boot time on my home Linux box. I got 0.83 s cold, a 10 ms snapshot restore, and a solid reason to stick with libkrun."
pubDatetime: 2026-09-05T23:15:00-07:00
draft: false
tags: ["linux", "sandbox", "firecracker", "claude-code", "infrastructure"]
---

<figure>
  <img src="/images/firecracker-libkrun/the-small-one-wins.webp" width="1500" height="1000" alt="Ink and watercolour drawing of a race between two little machines on a wooden desk. A plain green wind-up toy is almost at the far end, while a big orange machine with a flywheel, gears and smoking exhaust pipes is still shaking at the starting line. Behind the desk an engineer in an orange hoodie holds up a stopwatch, one eyebrow raised." />
  <figcaption>The one with the exhaust pipes was supposed to win.</figcaption>
</figure>

The number stuck in my head was 125 milliseconds. That's the famous figure from AWS's
Firecracker paper (the microVM engine behind AWS Lambda): boot a microVM to application
code in under 125 ms.

Tonight I tried running Firecracker unprivileged on my home Linux box and timed it against
the rootless `Podman + libkrun` microVM pool I already use for coding agents.

Firecracker booted in **0.83 seconds**. `libkrun` booted in **0.37 seconds**. I went
looking for a faster boot and found one that took 2.2 times as long.

## Did I actually get my own kernel?

Before benchmarking anything, I wanted a clean test proving a sandbox isn't quietly
sharing the host kernel.

On macOS, `uname -r` returning Linux doesn't prove much because every container runs
inside *some* Linux VM. Instead, I ran each sandbox twice in a row and read
`/proc/sys/kernel/random/boot_id`:

- On **OrbStack** on my Mac, two consecutive runs printed the same `boot_id` (one shared
  Linux VM).
- On **`microsandbox`** (`libkrun` over Apple's Hypervisor.framework) and on my Linux
  `libkrun` pool, every run printed a fresh `boot_id` (a new microVM and guest kernel
  every time).

I wired this into `claude-sandbox` so untrusted coding tasks only see `/work`, with my
home directory, `~/.ssh`, and Claude credentials verified invisible, and subscription auth
piped over `stdin` into an ephemeral file that dies with the VM.

At **10:36 PM**, I wrote in my notes that running Claude headless in `libkrun` could never
work: `libkrun` ignores the requested user and always runs the guest as root, and Claude
Code refuses to bypass permission prompts as root.

At **10:45 PM**, I found `IS_SANDBOX=1`. Nine minutes was apparently all I got out of
"never." That environment variable tells Claude Code it's inside a real sandbox and lifts
the root guard. On the very next run, Claude fixed a bug I'd planted, wrote tests, ran
`python3`, and printed `Ran 6 tests, OK` without a single prompt.

## Where did the 125 milliseconds go?

With `libkrun` working, I still wanted to know if Firecracker v1.16.1 was worth switching
to for faster boots or cleaner networking.

Building an ext4 rootfs with zero `sudo` or loop mounts was actually painless: export a
Podman container directory and pass it straight to `mke2fs`.

The kernel was the catch. Firecracker's official CI kernel (`vmlinux-6.1.141`) spent half
a second just initializing devices, which is why wall-clock cold boot landed at 0.83
seconds. That famous 125-millisecond figure assumes a stripped custom kernel.

Networking didn't help either. Firecracker has no user-mode networking, so trying to spin
up a TAP device unprivileged immediately failed with `ioctl(TUNSETIFF): Operation not
permitted`, putting me right back at needing privileged bridge setup for egress.

## And then I got 10 milliseconds

Then I tested snapshot restore, and the folklore turned out to be completely real.

I had the guest count heartbeats. Right after it printed `HEARTBEAT 3`, I took a snapshot
(0.62 seconds, writing a 512 MB memory file and 28 KB of state). Then I restored it:

```text
HEARTBEAT 4
```

I restored the exact same snapshot twice more. `HEARTBEAT 4` every time, in **10
milliseconds** per restore. A freshly booted guest starts back at one; this one woke up
right where it left off.

## I'm keeping libkrun

Ten milliseconds made walking away harder than I expected.

Still, for the one-shot coding tasks I'm running right now, `libkrun` boots cold in 370
milliseconds, speaks standard OCI container images without converting ext4 filesystems,
and runs completely unprivileged. Switching to Firecracker means maintaining a second
runtime stack and managing 512 MB memory snapshots on disk.

I wrote down the exact point when I'll revisit this: the day I'm running dozens of short
agent tasks that all need a heavy toolchain already warm in memory, ten milliseconds wins
easily. Tonight, I'm keeping `libkrun`.
