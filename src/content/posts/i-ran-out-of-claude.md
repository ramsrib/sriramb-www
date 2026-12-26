---
title: "I ran out of Claude"
description: "I ran out of Claude on Monday, spent $20 on Gemini, and shipped eight releases on Tuesday trying to get three little quota bars into my terminal."
pubDatetime: 2026-11-29T18:00:00-08:00
draft: false
tags: ["ai-agents", "claude-code", "codex", "gemini", "tooling"]
---

<figure>
  <img src="/images/nov-three-subs/the-morning-after.webp" width="1500" height="1000" alt="Watercolour of someone in an orange hoodie slumped at a desk, cheek in hand, looking guilty. Beside the laptop a small orange robot shakes a big empty battery over its head and peers into it with one eye, hoping for a last drop." />
  <figcaption>Monday, 0% left. Entirely my own fault.</figcaption>
</figure>

On Sunday night, November 22, I kicked off an overnight model evaluation and went to
sleep.

On Monday morning, my personal Claude Max subscription was empty.

I had already spent four weeks in a row at 96% to 100% of my weekly Claude quota, even
with a $200/month Codex Pro subscription sitting right next to it. Running a big eval
on Sunday night, two days before Tuesday's reset, was entirely my own fault.

I'd been putting off trying Gemini for months. Monday morning seemed like a good time.

I installed Google's Antigravity CLI (`agy`), sent Gemini 4 Neon one prompt, and
stopped.

Oh, this was good.

For the first time, Google had a model I could actually see myself using alongside
Claude Opus. That afternoon I signed up for a third subscription: Google AI Pro at $20
a month. I knew immediately that twenty dollars wasn't going to last long at my pace,
so I treated it as a trial run.

Signing up took two minutes. Making a third coding agent actually work inside my daily
setup took eight releases in nine hours the next day.

## I just wanted a quota meter

I now had three subscriptions, three different reset days, and no good answer to a
question I ask several times a day: which one should I use next?

Back in July I had built [ccmeter](https://github.com/ramsrib/ccmeter) to show Claude
and Codex side by side in my terminal. Adding Gemini looked like a quick afternoon
patch.

It turned into eight releases between 1:50 PM and 10:30 PM on Tuesday, because each
vendor hides its remaining quota behind a completely different undocumented mechanism.

Over SSH with a setup token, checking my Claude quota meant skipping straight to a
one-token Haiku probe just to read the rate-limit headers that came back. For Codex, I
was speaking JSON-RPC inside WebSocket frames over a local Unix socket.

Then there was Gemini.

My first attempt was to shell out to `agy -p /usage`. Three seconds to check a quota.

Worse, if Antigravity was logged out or running inside a sandbox without Keychain
access, it didn't just return an error. It printed a Google login URL, popped a browser
tab in my face, and sat there for sixty seconds.

I was trying to draw a progress bar.

I ended up putting a fake `open` on `PATH`. Its entire job was to recognize an
Antigravity login URL and immediately kill its own parent process.

<figure>
  <img src="/images/nov-three-subs/trying-to-draw-a-progress-bar.webp" width="1500" height="1000" alt="Watercolour of a gigantic browser window bursting out of a small laptop and pressing against the nose of someone in an orange hoodie. A small orange robot strains to push it back in. In the corner of the laptop screen is one tiny orange progress bar." />
  <figcaption>All I wanted was the little orange bar.</figcaption>
</figure>

Calling Google's quota endpoint directly got the check down to half a second. It also
got me `403 SUBSCRIPTION_REQUIRED`.

I had a subscription.

What I didn't have was `User-Agent: antigravity/cli/...`, which is apparently what
routes a consumer login to its subscription quota.

At 10:30 on Tuesday night, eight releases after I'd started, I finally had three neat
little bars in my terminal.

## Read-only, apparently

I also wanted Gemini sessions to show up in [Temple](https://github.com/ramsrib/temple),
where I watch live agents across machines, and
[recall](https://github.com/ramsrib/recall-cli), where I search past conversations.

Claude and Codex gave me variations on JSONL. Antigravity gave me a SQLite database per
conversation packed with undocumented protobuf blobs, plus a separate summary database
I could index cleanly without reverse-engineering them.

By Wednesday morning I was opening those databases over SSH and learning something new
about SQLite.

Opening a database with `mode=ro` can still create `-wal` and `-shm` sidecar files on
Linux, and still drops a `-shm` file beside a crashed writer's log even on macOS.

So now, when I want to read a database without touching it, I make a copy.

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

Next week I'm putting it up against Claude Opus in a blind evaluation.

I'd quite like to know how much that first prompt is worth.
