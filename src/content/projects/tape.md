---
title: "Tape"
tagline: "Bot-free, local-first meeting recorder for macOS: audio in, Markdown notes out."
description: "Tape records your mic and system audio via macOS Core Audio process taps, transcribes on-device by default, and writes one plain Markdown file per meeting."
repo: "https://github.com/ramsrib/tape"
language: "Swift + Python"
status: "active"
install: "brew install --cask ramsrib/tap/tape"
order: 6
---

No bot joining your calls five minutes late. No Screen Recording permission just to
capture audio.

Tape taps your microphone (`me`) and system audio (`them`) separately using macOS Core
Audio process taps, starts automatically when a meeting app holds the mic, and stops
when you hang up. Splitting the two channels gives clean speaker separation for free,
and offline echo cancellation cleans up speaker bleed after the call without touching
your live audio.

Transcription runs locally on Apple Silicon by default (with pluggable cloud profiles
like Deepgram when you want them), and every meeting lands as one plain Markdown file
with YAML frontmatter that you own on disk.

The full story of why I built it (and how I accidentally made my own voice quieter first)
is in [I made the wrong thing quieter](/posts/i-made-the-wrong-thing-quieter/).
