---
title: "I was the control loop"
description: "Getting a week's worth of work out of my autonomous coding agents took twenty or thirty manual nudges. On Saturday it clicked why, and by Wednesday I rebuilt my runtime around it."
pubDatetime: 2026-06-10T21:00:00-07:00
draft: false
tags: ["agents", "architecture", "workflow", "ai-agents"]
---

<figure>
  <img src="/images/control-loop/five-autonomous-robots.webp" width="1500" height="1000" alt="Ink and watercolour drawing of a tired engineer in an orange hoodie behind a small desk, surrounded by five very pleased little robots. He takes a sheet of paper from one robot and hands a sheet to another at the same time, while the others hold up a finished page, an empty tray and a raised hand, all waiting for him." />
  <figcaption>All five are fully autonomous.</figcaption>
</figure>

Last week, getting a week's worth of work out of my "autonomous" coding agents took twenty
or thirty manual nudges from me.

I'd triage the queue, start the first task, notice when it finished, kick off the next
dependent task, spot when something went sideways, and merge every PR by hand.

On Saturday it finally clicked why it felt like babysitting. I was acting as both the
**sensor** (my eyes spotting when an agent drifted) and the **actuator** (my fingers
typing the correction and queueing the next step). As long as both jobs lived inside my
head, adding more agents just gave me more screens to watch.

I wasn't missing a control loop. I *was* the control loop.

## Drift is how the system asks a question

My first instinct had been to treat drift as a bug to stamp out. On Saturday I wrote down
a line in my notebook that changed how I looked at it:

**Drift discovers unspecified intent.**

Agents make plenty of ordinary mistakes, of course. The interesting ones were the cases
where I knew *exactly* what I wanted the second I saw what the agent had done, and then
had to admit I had never actually told it that. The agent had pulled a decision out of me
just by doing the work.

That also cleared up a tension I'd been going in circles on: how do I let agents explore
freely on low-stakes tasks while keeping high-stakes changes tight?

It wasn't two different systems. It was one knob: a **tolerance band**, sized by risk. If
I can throw the work away cheaply, let the agent wander pretty far and correct it
afterward. If undoing a mistake is painful, tighten the band and ask for a tap on the
shoulder early.

Once you separate noticing a problem from fixing it, the fixes sort themselves by cost.
Sometimes I can turn a correction into a static check. Sometimes I just need to write down
a decision record so future runs follow my taste. Sometimes another agent can review it.
And sometimes I really do want the system to stop and ask me.

I also noticed I had blended two very different jobs together: helping an agent get
unstuck *inside* one task, and remembering to start the *next* task once the first one
finishes.

## The orchestrator was a coder in disguise

On Monday I opened up my actual agent runtime with that model in mind, and what I found
was pretty embarrassing.

There wasn't an orchestrator role at all. Every agent in my runtime was hardcoded as a
coder.

In one place, the runtime prompt told the orchestrator it wasn't allowed to touch the task
queue beyond blocking itself. In another, a markdown skill explained how to open a shell,
create ten child tasks, wire up their dependencies, and kick off five agents on a week of
work. Guess which instruction came with an actual shell.

That meant the highest-leverage action in the whole fleet, spawning a week's worth of work
across five agents, had zero gates and zero policy checks around it.

Worse, as far as my backend was concerned, every approval in the system came from me. Even
when I wanted an orchestrator to approve a low-risk worker PR, there was no way to record
who had actually said yes. And adding a read-only reviewer meant either forking the
runtime or begging a coder in the prompt to please not edit any files.

## What I didn't want the model deciding

By Tuesday, my read-only reviewer was read-only for a much simpler reason: I didn't give
it a shell, an editor, or git. It can think whatever it wants about my code; it physically
can't change a line of it. (And if a role's allowed tools and its config ever disagree and
produce an empty set, the runtime refuses to start the agent instead of silently falling
back to unrestricted tools.)

That became the dividing line across the whole runtime: **deterministic outside,
non-deterministic inside.** The model reasons about what to do; the code around it decides
what it's allowed to do. Hard guardrails run before anything else, so a safety rule still
blocks even in full-auto mode.

Take those same ten tasks from Monday. The orchestrator can still design the plan and
figure out which tasks depend on which, except now it hands that plan to the runtime. The
runtime validates the graph, runs it through a single gate, and creates the tasks itself.
For the first time, I actually have a place to say no before a week of work spins up.

The backend now stamps every approval with who issued it (human or agent) and enforces two
simple lines: no agent can ever approve its own work, and anything high-risk still comes
straight to me. For now, steering runs in dry-run mode so agents just log which decisions
they *would* have made. I want to read a week of those logs before handing over live
authority.

## Silence takes a clock

This morning I realized I'd forgotten about the quietest failure mode of all: silence.

Under my event-driven design, when a child task finished, its parent woke up. Great. What
woke the parent up if the child failed, got cancelled, or just sat there hung forever?
Me, apparently.

Now a failed or cancelled child task wakes the orchestrator so it can propose a retry, a
replacement, dropping the task, or escalating to me. And silence gets a clock: if a task
sits in the same state for more than twenty-four hours, the runtime flags it automatically.
Neither job needs an LLM.

I want my phone to ping me when work finishes or when a decision actually needs me. I've
spent enough time opening a dashboard just to find out whether I needed to open the
dashboard.
