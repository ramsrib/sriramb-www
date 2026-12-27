---
title: "Recalling is harder than I thought: qwen3 vs bge-m3"
description: "A drop-in embedding model showed up for recall. Finding out whether it actually beat bge-m3 meant writing my own answer key and catching my own benchmark rigging the test."
pubDatetime: 2026-05-31T09:00:00-07:00
modDatetime: 2026-12-25T11:50:00-08:00
draft: false
tags: ["recall", "embeddings", "claude-code"]
---

[recall](https://github.com/ramsrib/recall-cli) searches my old Claude Code and Codex
sessions locally. I type something half-remembered, like "that sqlite vs vector db
argument," and it pulls up the transcript even when none of those exact words appear in it.
Under the hood is a local embedding model: text goes in, a 1024-number vector comes out,
and chunks that *mean* the same thing land near each other whether or not they share any
words.

Three days after [building recall on one SQLite file and a for loop](/posts/my-vector-index-is-a-for-loop/),
I was running `bge-m3`. Then `qwen3-embedding:0.6b` showed up as a drop-in: same 1024
dimensions, newer architecture, 4x the context window, and about half the size on disk.
Because recall runs brute-force cosine math in Go over every stored vector, staying at
1024 dimensions is the whole game. Bigger Qwen variants would bloat the index and slow
every scan. `0.6b` meant a re-index and nothing else.

The only question was whether it actually searched better, and I figured checking would be
the easy part.

It was not the easy part.

## The obvious way to check is worthless

The obvious move is to run a handful of searches on each model and look at the results. I
did that. The new model looked fine. The old one also looked fine.

That's the problem with eyeballing search: I reach for queries I already remember, I see
what I expect to see, and the small ordering differences that separate two decent models
are too subtle to spot by eye. "Feels sharper" isn't a measurement.

What I needed was a number. Same corpus, same queries, same scoring, both models, and
either one wins or they tie.

## The answer key is the actual work

A retrieval benchmark needs three things: the documents (I had roughly 213 sessions, about
11,000 chunks), a set of queries, and an answer key saying which session is right for each
query. The third piece is all of the work. Without an answer key I can run searches all
afternoon and still have no way to score anything as right.

Nobody has published a benchmark of *my* private transcripts. So I wrote one: 22 queries,
each aimed at a real session I knew was in the index, deliberately paraphrased so exact
keywords wouldn't bail the model out. A query asks for "rust cargo metadata failure" when
the session is titled "Fix cargo metadata error in iOS build." If the words matched
cleanly, grep would pass, and then what would I even be measuring.

There's a shortcut here that is genuinely seductive. recall logs every search I run,
including which sessions came back. Why not use those logged results as the answer key?

Because that's the model grading its own homework. Whatever it returned is, by definition,
what it returned. Every model scores 100% on the test of "did it find what it found."
Labels have to come from *outside* the model being tested. That means either a human
judging results blind, or the version I haven't built yet: logging which result I actually
*open* after a search. That click is a real label, and it's how production search engines
do it without burning a weekend. Someday.

<figure>
  <img src="/images/recall-may/grades-own-homework.webp" width="1500" height="1000" alt="Drawing of a smug robot stamping 100% on its own homework while a person with folded arms looks unconvinced" />
  <figcaption>Every model scores 100% on its own answer key.</figcaption>
</figure>

## Only two numbers mattered here

Each query returns a ranked list of sessions, and I only cared about two ways to grade
where the right one landed.

**Recall@k** is the fraction of queries where the right session showed up in the top *k*.
Recall@1 asks if it was the first hit; Recall@5 asks if it made the shortlist. They match
two different ways I actually use recall. When an agent acts on the top hit, Recall@1 is
everything. When I'm scanning a list myself, Recall@5 is plenty.

**MRR** (mean reciprocal rank) turns the exact position into a score: 1 for first place,
1/2 for second, 1/3 for third, 0 for a miss, averaged across all 22 queries. The drop from
first to second is steep, so MRR climbs when the right answers move to the top. My labels
are plain yes/no, so fancier graded metrics like nDCG wouldn't tell me anything extra.

## My benchmark almost lied to me

Before I ran the eval, I caught a bug that would have quietly rigged the whole comparison.

Embedding models expect their input in a specific shape. `bge-m3` expects static prefixes:
`search_document:` on stored chunks and `search_query:` on queries. `qwen3-embedding:0.6b`
expects documents completely bare, with no prefix at all, and queries wrapped in an
instruction block (`Instruct: <task>\nQuery: ...`).

recall had the `bge-m3` prefixes hardcoded for every model. Left alone, the benchmark would
have fed `qwen3` the wrong format on every chunk and every query, quietly handicapping it
and "proving" with total confidence that the old model was better.

<figure>
  <picture>
    <source media="(max-width: 640px)" srcset="/images/recall-may/prompt-conditioning-trap-phone.svg" />
    <img src="/images/recall-may/prompt-conditioning-trap.svg" alt="Diagram showing hardcoded bge-m3 prefixes handicapping qwen3 before switching to model-aware conditioning" />
  </picture>
  <figcaption>A mismatched prompt prefix never throws an error; it just quietly drags down one model's scores.</figcaption>
</figure>

**A benchmark can be unfair long before anything throws an error.** Nothing breaks when a
prompt prefix is wrong; the vectors just get slightly worse. I updated recall to pick the
prompt recipe per model, re-indexed cleanly, and only then ran the comparison.

## Same shortlist, better first guess

Both models indexed the same sessions into separate databases, driven through the real
`recall` binary rather than a standalone script, so what I measured is what I'd actually
get day to day.

| model | mode | Recall@1 | Recall@5 | Recall@10 | MRR |
|-|-|-|-|-|-|
| `bge-m3` | semantic | 0.73 | 0.91 | 0.95 | 0.793 |
| **`qwen3-embedding:0.6b`** | semantic | **0.82** | 0.91 | 0.95 | **0.869** |
| `bge-m3` | hybrid | 0.73 | 0.91 | 0.95 | 0.808 |
| **`qwen3-embedding:0.6b`** | hybrid | **0.77** | 0.91 | 0.95 | **0.825** |

<figure>
  <picture>
    <source media="(max-width: 640px)" srcset="/images/recall-may/qwen3-vs-bge-m3-card-phone.svg" />
    <img src="/images/recall-may/qwen3-vs-bge-m3-card.svg" alt="Side-by-side chart of retrieval quality and local cost for bge-m3 vs qwen3-embedding:0.6b" />
  </picture>
  <figcaption>Same top-5 and top-10 shortlist; qwen3's edge is purely in ranking the right session first.</figcaption>
</figure>

Recall@5 and Recall@10 are identical across every row. Both models get the right session
onto the shortlist equally often. **qwen3 isn't finding more; it's ordering better.** In
semantic search it puts the right session at #1 82% of the time vs 73% for `bge-m3`, and
MRR rises from 0.793 to 0.869. Hybrid mode, which blends embeddings with BM25 keyword
search, narrows that edge because keywords carry part of the load either way.

Both models even shared the exact same miss: a query about broken Homebrew formula
upgrades didn't put the target session in the top 30 for either one. When two different
embedders whiff the same query, the ambiguity lives in the query or the corpus, not the
model.

The tradeoff is indexing speed. `qwen3-embedding:0.6b` runs at ~4.9 chunks/s on this Mac
vs ~9.7 chunks/s for `bge-m3`, about half the speed, which worked out to roughly 21
minutes for a full re-index. Since indexing is a one-time hit and incremental per file
after that, I can live with it. Query latency is a wash (~240 to 275 ms p50 vs ~250 to
300 ms) because both models emit 1024-dim vectors and run the same brute-force cosine
scan. And `qwen3` takes about half the disk space: 639 MB vs 1.2 GB.

I switched the default.

## What this is actually worth

Twenty-two queries is small. That 9-point Recall@1 lead in semantic search is two queries
flipping. Claude helped draft the queries from session content, so there's a real chance
the phrasing subtly favors one model over the other. I gave `qwen3` its recommended
instruction recipe and left `bge-m3` on the shipped prefixes, so I haven't proven `bge-m3`
couldn't do better on bare text. No significance test. And nobody else can reproduce these
numbers, because the answer key is session IDs from my private transcripts. Against anyone
else's index, every query scores zero.

Still, it changed how I think about swapping local models. Checking the plumbing took more
skepticism than reading the final table, and a small, imperfect benchmark on my own data
beat guessing by a mile. It pointed the same way as the public benchmarks with no latency
penalty, which is enough to switch now and re-test properly on a larger set of real logged
queries later.

The method is reusable even if my numbers aren't. If you run recall and want to try this
on your own sessions, the
[eval script and fixture format are in the repo](https://github.com/ramsrib/recall-cli/tree/main/eval),
and `--model bge-m3` is still one flag away.

*Update (December 2026): I later rebuilt the search pipeline and re-tested four local
models and two GPU rerankers on 58 real queries in
[Giving recall selective amnesia: embeddinggemma vs qwen3](https://sriramb.com/posts/recall-selective-amnesia/).*
