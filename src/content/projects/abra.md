---
title: "Abra"
tagline: "Hold Fn, speak, release. On-device dictation for macOS that learns your voice."
description: "Abra is local push-to-talk dictation for macOS with on-device MLX speech recognition and QLoRA fine-tuning that adapts to your voice."
repo: "https://github.com/ramsrib/abra"
language: "Swift + Python"
status: "active"
install: "brew install --cask ramsrib/tap/abra"
order: 5
---

*abracadabra*, from the Aramaic **avra kehdabra**: "I create as I speak."

Hold Fn, say the thing, release. Clean text appears wherever your cursor already is:
an editor, a terminal, an agent prompt, or a text field in some app that has never heard
of dictation.

Transcription runs locally on Apple Silicon with MLX, and Abra can fine-tune a small
QLoRA adapter on-device from your own corrections (including edits you make after
pasting into Temple) so it keeps getting better at your voice and accent.
