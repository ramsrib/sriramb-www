---
title: "GitHub thought they were all me"
description: "I gave my coding agents separate GitHub identities and permission to disagree with each other. Claude promptly explained to Codex why it had misread the AWS docs."
pubDatetime: 2026-04-30T10:00:00-07:00
draft: false
tags: ["ai-agents", "github", "aws", "claude-code", "codex"]
---

<figure>
  <img src="/images/github-agent-identity/same-face.webp" width="1500" height="1000" alt="Watercolour of someone in an orange hoodie at a desk, frowning with an approval stamp in hand. An orange robot and a green robot beam as they hold up ID cards, and both cards show the same portrait of the person at the desk." />
  <figcaption>Both IDs checked out.</figcaption>
</figure>

This month, my coding agents started opening real pull requests on my personal project,
and GitHub had a very sensible objection.

It wouldn't let me approve my own PRs.

Every agent was pushing commits under my personal GitHub token. As far as GitHub was
concerned, I was writing code, opening pull requests, and then trying to stamp them
approved myself. In February I had given my orchestrator [a soul in four markdown
files](/posts/i-asked-claude-to-write-its-soul/). Two months later, I still hadn't
figured out how to give it a GitHub account.

## I didn't want to manage fake people

The obvious shortcut on GitHub is a "machine user" account, which is really just a normal
account with a bot name. Each one wants its own email, phone verification, and two-factor
setup. I didn't want to manage fake people.

I ended up registering two GitHub Apps. `dev[bot]` opens the pull requests and
`review[bot]` reviews them. Two apps respected GitHub's rule that an app cannot approve a
PR it created without turning key management into a second job.

I still wanted to know which of my agents had written a particular piece of code, so I
kept the individual agent as the `git` author. `dev[bot]` went on the commit as the
committer.

I gave the app permission to create gists so agents could upload debug logs. GitHub
returned a `403` on the installation token anyway. So much for uploading logs.

I also turned on OpenAI's Codex GitHub PR reviewer so every pull request Claude opened
automatically got a second pair of eyes from a different model family. Then I made it
impossible to merge a PR while a bot review comment was still open, even if I clicked
approve myself by accident. At the same time, I didn't particularly want Claude spending
its afternoon implementing every nitpick Codex came up with. So I told it that it could
disagree, as long as it replied with a reason and resolved the thread.

It took me up on that.

## Killing the polling loop

Getting Codex to leave a review was one problem. Getting Claude to notice that it had left
one was another.

Every five minutes, my agents would wake up and ask GitHub if anything had happened, while
polling the task queue on another timer. This past weekend, I sketched out a simpler
replacement: one AWS SNS topic feeding one SQS queue per agent. My only rule going in was
to keep the event bus as simple and dumb as possible.

On Tuesday, I wired it up and cut over from polling. I had a pretty eventful twenty-four
hours.

## A misreading of the AWS docs

My first attempt at sending a message to a queue put the permission in the wrong place,
and SNS rejected it as *"out of service scope."* My second attempt managed to break
production heartbeats.

I'd tried to subscribe the same SQS queue to the topic three times, with three different
filters. All 70 of my mocked tests were perfectly happy with this arrangement.

AWS wasn't. SNS deduplicates subscriptions per queue endpoint and threw `Subscription
already exists with different attributes`.

To fit all three rules into a single subscription, Claude collapsed the filters into one
using `anyOf`.

Codex left a P1 review comment questioning whether `anyOf` would work in the default
`MessageAttributes` filter scope.

Claude disagreed. It pushed a commit setting `FilterPolicyScope=MessageAttributes`
explicitly, with a commit message explaining that *"the concern is based on a misreading
of the AWS docs."*

Codex upgraded its comment to a P0.

I had explicitly encouraged this behavior.

<figure>
  <img src="/images/github-agent-identity/misreading-the-docs.webp" width="1500" height="1000" alt="Watercolour of two small robots at a giant open manual. The orange one stands on a stack of books, shouting and pointing at the wrong page. The green one sits calmly with a finger on the highlighted line. Someone in an orange hoodie leans on a chair behind them with a mug, amused." />
  <figcaption>The quiet one was right.</figcaption>
</figure>

Codex was right twice.

First, `MessageAttributes` really did reject the nested filter, so I had to move it to
`MessageBody` scope. Then, on the next review pass, Codex flagged a second P0: SNS does
not have an `anyOf` operator at all. In SNS, the operator is called `$or`. Under
`MessageBody` scope, SNS treats an unrecognized top-level key as a literal field name, so
I had been about to ship a filter looking for a field called `anyOf` that I never sent.

I would have had a remarkably quiet event bus.

Eleven minutes after shipping the `$or` fix, I had 740 errors in production.

```text
Filter policy can not have more than 5 keys
```

I counted the keys again. There were five fields in my filter: `user_id`, `assigned_to`,
`status`, `label_ids`, and `event_type`.

Apparently, `$or` was key number one.

<figure>
  <picture>
    <source media="(max-width: 640px)" srcset="/images/github-agent-identity/the-sixth-key-phone.svg" />
    <img src="/images/github-agent-identity/the-sixth-key.svg" alt="Hand-drawn wooden key rack with five numbered hooks. A big orange key labelled $or hangs on the first, and keys labelled user_id, assigned_to, label_ids and event_type hang on the others. A sixth key, status, lies on the floor with no hook left." />
  </picture>
  <figcaption>Five hooks, and one of them was already taken.</figcaption>
</figure>

I dropped `status` from the filter, kept `label_ids`, and pinned a unit test asserting
five keys or fewer so nobody ever adds a sixth one again.

This week I realized I'd done almost exactly the same thing on AWS that I'd done on
GitHub. Every runner was sharing one static access key. I replaced it with short-lived
STS credentials tagged by user so each runner can only read its own queues.

I started the month trying to convince GitHub that my agents were different people.

Now I have them arguing in public.
