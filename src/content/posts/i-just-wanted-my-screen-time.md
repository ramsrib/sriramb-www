---
title: "I just wanted my Screen Time"
description: "I wrote 314 lines of Go to read Apple's Biome files across my iPhone and Macs, then spent ninety minutes figuring out how to keep Full Disk Access after a rebuild."
pubDatetime: 2026-05-31T17:00:00-07:00
draft: false
tags: ["go", "macos", "reverse-engineering", "sqlite"]
---

<figure>
  <img src="/images/screen-time-biome/the-side-door.webp" width="1500" height="1000" alt="Ink and watercolour drawing of four tall wooden doors in a row, each shut with a comically big brass padlock. At the end of the wall an engineer in an orange hoodie, phone in hand, bends down with a curious smile to look at a tiny side door that stands open, with warm light spilling onto the floor." />
  <figcaption>Nobody locked the small one.</figcaption>
</figure>

I wanted to read my own Screen Time data across my iPhone and my Macs.

How hard could it be to query a database of apps I already used, on devices I already own?
Apple's answer was four consecutive locked doors.

I turned on Share Across Devices and found a 3.8 MB SQLite database called
`RMAdminStore-Cloud.sqlite` sitting right there on my Mac. I couldn't read it. It lives
inside a kernel data vault, so even with Full Disk Access, `ls`, `cp`, and `sqlite3` all
come back with `Operation not permitted`. `UsageTracking.sqlite` only stores limits and
budgets, not actual usage. Apple's official `DeviceActivity` framework wants a Family
Sharing child account. And `knowledgeC.db` only knows about the local Mac, not my phone
or my other Macs.

Digging around `~/Library`, I finally found the side door:

```text
~/Library/Biome/streams/restricted/App.InFocus/
```

Inside was a `local` folder, a `remote` folder with a directory per device, and a small
`sync.db` SQLite table mapping each device UUID to its platform. iCloud had already synced
my iPhone's focus events straight onto my Mac, and normal Full Disk Access opened the
folder right up.

The only catch was that none of the files inside are SQLite.

## Reading Apple's binary format backwards

Each roughly 512 KB segment file is Apple's undocumented **SEGB v2** binary format
wrapping flat protobuf payloads.

I could have bolted on a Python sidecar using `ccl-segb`, except my local activity daemon
is a single static Go binary and I wasn't about to ship a Python virtual environment just
to parse a binary header. So this afternoon I wrote the SEGB v2 reader and a minimal
protobuf wire walker straight in Go: **314 lines total**, zero external dependencies.

The format actually makes sense once you read it from the back. At the end of each file
sits a small trailer index listing where each entry ends, when it was written, and whether
it's been deleted. Sort those trailer rows by offset, walk the entries forward, and pull
just four fields out of each protobuf: timestamp, bundle ID, app version, and focus state.
Because each segment grows append-only, saving a single byte offset per file lets my
daemon's 60-second ticker skip unchanged files immediately.

I pointed the parser at my Biome folder and pulled **43,260 focus events** across my
iPhone and Macs.

## Deduplicating my own iPhone against itself

Five minutes after the parser worked, I noticed I had duplicate copies of my iPhone.

Every time I open an app on my phone, iCloud replicates that focus event to *every* Mac
signed into my account. Because I run my daemon across my Macs, each machine was happily
ingesting the exact same iPhone events.

Apple's payload doesn't include an event UUID, so I made one by hashing the device ID,
event type, millisecond timestamp, and bundle ID into a deterministic UUIDv5. Now every
Mac independently generates the exact same primary key for the same event, and SQLite's
`INSERT OR IGNORE` handles the rest (which also means I can reset a file cursor and
re-read everything safely).

To avoid getting charged for eight hours in an app just because I locked my phone and went
to sleep, I compute time-in-app at query time with a SQL `LEAD()` window partitioned by
device, capped at 60 seconds per gap.

## Ninety minutes fighting Full Disk Access

Writing the binary parser took less time than convincing macOS to let me keep reading the
folder after I recompiled.

Every single time I ran `go build`, Full Disk Access stopped working. Biome threw `EPERM`
and SQLite refused to open the database.

First I tried ad hoc signing with a fixed identifier, assuming same name meant same
permissions. Turns out without a real certificate chain, macOS TCC pins Full Disk Access
to the binary's exact hash (`cdhash`). Change one byte and TCC treats it like a brand-new
unknown program.

Next I gave Full Disk Access to an unchanging shell script that `exec`s the Go binary.
macOS Sequoia saw straight through `exec`, checked the Go binary's hash anyway, and
blocked it. I reverted that one nineteen minutes later.

Then I made my Go builds deterministic (`-trimpath` and no build ID). Same source, same
binary, same hash, so Full Disk Access survived a rebuild. That worked great right up
until I actually edited a line of code.

Ninety minutes in, the real fix was sitting in my Keychain the whole time: signing locally
with my existing `"Developer ID Application"` certificate. That switches TCC from hashing
the binary to trusting my Team ID and bundle identifier, with no notarization needed.

Four hours and seventeen commits into a Sunday afternoon, I ran `go build` one more time,
and Full Disk Access finally stayed green.
