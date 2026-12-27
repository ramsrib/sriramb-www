---
title: "I ran out of Claude"
description: "Google released Gemini 4 Neon on November 18, and I resisted a third subscription for five days until an overnight eval emptied Claude Max. Signing up took two minutes; wiring Gemini into my daily setup took the rest of the week."
pubDatetime: 2026-11-29T18:00:00-08:00
draft: false
tags: ["ai-agents", "claude-code", "codex", "gemini", "tooling"]
---

<figure>
  <img src="/images/nov-three-subs/the-morning-after.webp" width="1500" height="1000" alt="Watercolour of someone in an orange hoodie slumped at a desk, cheek in hand, looking guilty. Beside the laptop a small orange robot shakes a big empty battery over its head and peers into it with one eye, hoping for a last drop." />
  <figcaption>Monday, 0% left. Entirely my own fault.</figcaption>
</figure>

I had been ignoring Gemini all year. Earlier Gemini models just weren't good enough for
my coding workflow, so I wasn't even thinking about Google when I ran Claude Code and
Codex.

Then Google released **Gemini 4 Neon** on November 18. I kept hearing how good it was,
and for five days I tried to resist paying for yet another AI subscription on top of
Claude Max and Codex Pro.

On Sunday night, November 22, I kicked off an overnight model evaluation and went to
sleep. I woke up Monday morning, November 23, with my personal Claude Max subscription
sitting at 0%, after four weeks straight at 96% to 100% of my weekly limit. That broke
whatever resistance I had left.

So on Monday I installed Google's Antigravity CLI (`agy`), sent Gemini 4 Neon a prompt,
and stopped.

The first thing that hit me was how pleasant it felt to talk to and work with. Coming
off Claude Opus 5.5, which is a pure workhorse, you feel that difference right away.
Finally, Google had shipped a model that felt genuinely good to spend hours with, right
alongside Opus.

That afternoon I signed up for a third subscription: Google AI Pro at $20 a month. I
knew twenty dollars wasn't going to last long at my pace, so I treated it as a trial run.

Signing up took two minutes. Making a third coding agent a real part of my daily setup
(quota metering, live tabs, session search, and routing rules) took the rest of the week.

## I just wanted a quota meter

First problem: I now had three subscriptions, three different reset days, and no easy way
to answer a question I ask several times a day: which one should I use next?

Back in July I had built [ccmeter](https://github.com/ramsrib/ccmeter) to show Claude
and Codex side by side in my terminal (each already using its own quirky undocumented
path: a one-token Haiku probe over SSH for Claude, and JSON-RPC over a local socket for
Codex). Adding Gemini looked like a quick afternoon patch.

It turned into eight releases between 1:50 PM and 10:30 PM on Tuesday.

My first attempt was shelling out to `agy -p /usage`, which took three seconds per check.
Worse, if Antigravity was logged out or running inside a sandbox without Keychain access,
it didn't just return an error: it printed a Google login URL, popped a browser tab right
in my face, and hung for sixty seconds. All I wanted was a progress bar. I ended up
putting a fake `open` shim on `PATH` whose entire job was spotting an Antigravity login
URL and immediately killing its own parent process.

<figure>
  <img src="/images/nov-three-subs/trying-to-draw-a-progress-bar.webp" width="1500" height="1000" alt="Watercolour of a gigantic browser window bursting out of a small laptop and pressing against the nose of someone in an orange hoodie. A small orange robot strains to push it back in. In the corner of the laptop screen is one tiny orange progress bar." />
  <figcaption>All I wanted was the little orange bar.</figcaption>
</figure>

Calling Google's quota endpoint directly cut the check down to half a second, and
immediately returned `403 SUBSCRIPTION_REQUIRED` even though I had a paid subscription.
What I was missing was `User-Agent: antigravity/cli/...`, which is apparently what routes
a consumer login to its subscription quota. By 10:30 Tuesday night, eight releases later,
I finally had all three bars sitting cleanly in my terminal.

## Read-only, apparently

Next, I wanted Gemini sessions to show up alongside Claude and Codex inside
[Temple](https://github.com/ramsrib/temple) (where I watch live agents across machines)
and [recall](https://github.com/ramsrib/recall-cli) (where I search past conversations).

Claude and Codex gave me variations on JSONL. Antigravity gave me a SQLite database per
conversation packed with undocumented protobuf blobs, plus a separate summary database I
could index cleanly without reverse-engineering them. By Wednesday morning, opening those
databases over SSH taught me something unpleasant about SQLite: even opening a database
with `mode=ro` can still create `-wal` and `-shm` sidecar files on Linux, and drops a
`-shm` file beside a crashed writer's log on macOS. So whenever I want to read an
Antigravity database without touching it, I copy it to a temp directory first.

## Which one do I use?

With all three clocks visible in one place, I wrote down a few simple rules so neither
my agents nor I would drive another subscription into a wall.

Stop starting fresh work once any vendor hits 85% of a five-hour, weekly, or per-model
window, enforced with `ccmeter --check` (using `--claude`, `--codex`, or `--gemini` to
gate one provider at a time). If a meter can't be read, treat it as hot rather than
empty. Send routine work and reviews to whichever subscription has headroom instead of
pushing Claude past 100% into paid overage credits.

And save heavy evaluations for the last day or two before a reset, if there's actually
spare quota left to run them.

That last bit would have been useful on Sunday.

## Gemini is on probation

Having three separate model families (Claude, GPT, and Gemini) changes more than
capacity. My rule for code and design reviews is that a reviewer never comes from the
same family that wrote the work. With two families, I was always trading back and
forth. With three, one family can write, a second can review, and a third can judge.

Still, I wasn't ready to hand Gemini 4 Neon the keys after a single good impression.

I liked Neon enough to pay for it on Monday afternoon. On Tuesday I put it on
probation: never the only reviewer on my code, and not trusted with writing where taste
matters, until I measure it properly.

By Thursday I ran a three-model review on a Temple feature, putting Gemini 4 Neon
alongside GPT-6.2 Sol and GPT-6.2 Astra. By Saturday Neon was helping me audit my own
setup and spotting gaps I'd missed.

Next week I'm putting it up against Claude Opus in a blind evaluation. I want to see how
much that first impression is actually worth.
