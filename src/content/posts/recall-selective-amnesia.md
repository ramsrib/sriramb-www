---
title: "Giving recall selective amnesia: embeddinggemma vs qwen3"
description: "I rebuilt recall's indexing and search pipeline and tested four local embedding models and two GPU rerankers on 58 real queries. Most of my clever upgrades tanked the numbers, and a 300M model half the size of my old default took the spot."
pubDatetime: 2026-12-19T18:00:00-08:00
draft: false
tags: ["recall", "embeddings", "search", "claude-code"]
---

Back in May I [wrote about switching recall](https://sriramb.com/posts/comparing-embedding-models/)
from `bge-m3` to `qwen3-embedding:0.6b`. That call rested on 22 queries across about 213
sessions and 11,000 chunks. At the end of that post I admitted the set was tiny and said
I'd re-test on a larger set of real logged queries later.

By now, `recall` has picked up Google Antigravity as a third source alongside Claude
Code and Codex, and the SQLite database had swelled to **2,330 MB and 314,194 embedded
chunks**. Hybrid search still found the right session most of the time. It just took
**12.1 seconds** to do it.

So I rebuilt the indexing and search pipeline and ran a real benchmark across four local
embedding models and two GPU rerankers. I assumed the hard part would be deciding whether a
4B model or a cross-encoder reranker was worth the extra latency.

The hard part was stopping my own upgrades from making search worse.

Fair warning: there is a lot of search jargon and a few dense tables ahead (`nDCG`,
`RRF`, `MaxP`, Matryoshka dimensions). If you'd rather skip the acronyms, [jump straight
to the bottom](#what-this-still-doesnt-prove) for the plain-English takeaway (the short
version: a 300M model beat a 4B model, and half of my clever upgrades broke search until
the numbers caught me).

<figure>
  <img src="/images/recall-v04/it-forgot-the-wrong-things.webp" width="1536" height="1024" alt="Drawing of a small robot happily sweeping up index cards while a person kneeling at the bin finds the one card that mattered" />
  <figcaption>It was a very thorough cleanup.</figcaption>
</figure>

## Fifty-eight real queries, no grading my own homework

May's test had two big holes. Twenty-two queries is two flips away from noise, and
binary yes/no labels can't tell a bullseye from a barely relevant mention. This time I had
the query log I wished for in May (`recall` records every search in a `queries`
table).

I pulled real searches from that log, pooled candidates blindly across four retrievers so
no ranker could grade its own homework, and had them graded `0`, `1`, or `2`. That gave me
**58 real queries**: 26 conceptual questions, 19 exact lookups (file paths, env vars, error
strings, identifiers), and 13 short operational lookups. Graded labels also unlocked
nDCG@10 alongside Recall@k and MRR.

The baseline on the old 2.33 GB index was clear and ugly. Hybrid mode was already accurate
(**0.879 Recall@1**, **0.983 Recall@5**, **0.928 MRR**), just brutally slow at **12,137 ms**
median latency. Semantic-only lagged at **0.690 Recall@1** and **10,726 ms**.

## I cleaned up the index, and Recall@1 fell off a cliff

Auditing the live database showed how it had blown past 300,000 chunks. Roughly two thirds
were headless and subagent runs that `recall` hides from results by default, padded out with
injected harness boilerplate and crude 2,000-character splits that cut straight through
words.

For months, even tiny one-shot helper calls (like asking Codex for a three-word terminal
tab title) wrote a full ~73 KB session rollout to disk, complete with the whole base
prompt and `AGENTS.md`. Thousands of those throwaway rollouts had been pushed through
Ollama and embedded into `recall` even though they were hidden from search results.
Earlier this month I finally switched my background scripts and `recall summary` onto
`codex exec --ephemeral` so stateless runs stop writing session files at all.

The first cleanup pass stripped the injected boilerplate, stopped embedding hidden `exec`
sessions (leaving them keyword-searchable), switched to boundary-aware 1,600-rune chunks
with 160-rune overlap, and paired short user turns with the next assistant reply. The
database shrank more than 4x, and median hybrid latency dropped from 12.1 seconds to 1.6
seconds.

And Recall@1 fell off a cliff. Hybrid dropped from `0.879` to `0.776`. Semantic dropped
from `0.690` to `0.569`.

Checking the misses caught two ideas that sounded completely smart on paper:

- **I had deleted Claude Code's compaction summaries.** They looked like harness noise, so
  the cleaner threw them out. Turns out those summaries are the densest paragraphs in a long
  session, and deleting them wiped out the exact identifiers several queries were looking
  for.
- **I had stamped `Project / Title / Role` headers onto every chunk.** Free context, right?
  Not on a 12,000-chunk session whose Day-1 title was about grooming a backlog. Repeating
  that title on every chunk diluted every topic that came later, and `qwen3-embedding` is
  trained on bare text anyway.

Restoring compaction summaries and embedding chunks bare brought semantic search back above
baseline (`0.914` Recall@5, `0.948` Recall@10).

## Then I broke hybrid search a second time

Next I rebuilt keyword search around multi-column Porter FTS5 (`title` weighted 3.0,
`project` 2.0, `text` 1.0), added a tiered parser for exact paths, quoted phrases, and
relaxed matches, and swapped in a zero-allocation streaming vector scan. On their own, both
halves got sharper: exact lexical Recall@1 jumped, and semantic Recall@5 hit `0.931`.

Putting them together sent **hybrid Recall@1 down to `0.569`**. Worse than the first bug.

Two quiet mistakes were teaming up. First, a small multi-chunk bonus (`0.10*s2 + 0.05*s3`)
was handing 13,000-chunk mega-sessions free points over focused ones just for being long.
Second, fusing keyword and semantic results at the *session* level let a huge session stitch
an unrelated Day-1 keyword hit to a Day-15 semantic hit and turn two misses into a fake
winner.

<figure>
  <picture>
    <source media="(max-width: 640px)" srcset="/images/recall-v04/session-vs-chunk-rrf-phone.svg" />
    <img src="/images/recall-v04/session-vs-chunk-rrf.svg" alt="Diagram comparing session-level fusion with chunk-level RRF and pure MaxP" />
  </picture>
  <figcaption>How a 13,029-chunk session beat a focused one until I moved RRF down to the chunk level.</figcaption>
</figure>

Moving Reciprocal Rank Fusion (`k=60`) down to the **chunk level** and collapsing each
session to its single best chunk (pure MaxP) fixed it in one shot. Hybrid Recall@1 jumped
from `0.569` to `0.845`, Recall@5 hit **1.000** (every single one of the 58 queries in the
top five), and median latency landed at `1,358 ms`.

## The 300M model beat the 4B model where I actually search

Before running the model shootout, I caught one last leak in the eval. Around the same time
I had added curated Claude Code and Codex memory files (`recall memory "QUERY"`) into
default search. Useful day to day, unfair in a benchmark: the 58-query answer key predated
memory search, so memory notes quietly knocked gold sessions out of rank #1 on three
queries. I stripped `memory` rows from the eval copies so every candidate ran on the exact
same **57,352 interactive session chunks**.

I added Matryoshka `@<dim>` dimension specs (so a large model can emit 1024-dim or 512-dim
vectors without bloating SQLite) and per-model prompt recipes, then indexed four candidates
on my Linux box's RTX 3060: `qwen3-embedding:0.6b` (600M, 1024d), `embeddinggemma` (300M,
768d), `qwen3-embedding:4b@1024`, and `qwen3-embedding:4b@512`.

Pure semantic search first:

| model | dims | DB | R@1 | R@5 | R@10 | MRR | nDCG@10 | p50 ms |
|-|-|-|-|-|-|-|-|-|
| Baseline v0 (`qwen3:0.6b`, old) | 1024 | 2,330 MB | 0.690 | 0.897 | 0.914 | 0.786 | 0.753 | 10,726 |
| `qwen3-embedding:0.6b` | 1024 | 550 MB | 0.672 | 0.931 | 0.948 | 0.785 | 0.762 | 1,117 |
| **`embeddinggemma`** | **768** | **508 MB** | 0.690 | **0.983** | **1.000** | 0.802 | 0.792 | 1,086 |
| `qwen3-embedding:4b@1024` | 1024 | 542 MB | **0.707** | 0.948 | 0.983 | **0.815** | **0.809** | 1,158 |
| `qwen3-embedding:4b@512` | 512 | 484 MB | 0.672 | 0.948 | 0.983 | 0.793 | 0.787 | **998** |

No surprise there. The 4B model led pure semantic search on Recall@1, MRR, and nDCG@10,
though `embeddinggemma` still put the right session in the top five on 57 of 58 queries and
the top ten on all 58.

Then I ran hybrid mode, which is the default and what my agents actually call:

| model | dims | DB | R@1 | R@5 | R@10 | MRR | nDCG@10 | p50 ms |
|-|-|-|-|-|-|-|-|-|
| Baseline v0 (`qwen3:0.6b`, old) | 1024 | 2,330 MB | 0.879 | 0.983 | 1.000 | 0.928 | 0.913 | 12,137 |
| `qwen3-embedding:0.6b` | 1024 | 550 MB | 0.828 | 1.000 | 1.000 | 0.904 | 0.894 | 1,332 |
| **`embeddinggemma`** | **768** | **508 MB** | **0.862** | **1.000** | **1.000** | **0.927** | **0.904** | **1,286** |
| `qwen3-embedding:4b@1024` | 1024 | 542 MB | 0.828 | 1.000 | 1.000 | 0.902 | 0.891 | 1,481 |
| `qwen3-embedding:4b@512` | 512 | 484 MB | 0.810 | 1.000 | 1.000 | 0.897 | 0.887 | 1,296 |

That table caught me off guard. **In hybrid mode, `embeddinggemma` matched or beat
both `qwen3-embedding:0.6b` and the 4B model on every single metric**, inside a 508 MB database
running **9.4x faster** than the old baseline. Full re-indexing on the RTX 3060 took about
30 minutes for `embeddinggemma` against 71 minutes for `qwen3-embedding:4b`.

My own query log settled how much that top-five perfection matters. Across 644 logged
searches, agents mostly pass `--limit 5` or default `--limit 20` and scan the shortlist. At
`1.000` Recall@5, the right session is always on that list, and higher MRR floats it closer
to the top.

<figure>
  <picture>
    <source media="(max-width: 640px)" srcset="/images/recall-v04/benchmark-rollercoaster-phone.svg" />
    <img src="/images/recall-v04/benchmark-rollercoaster.svg" alt="Line chart of hybrid Recall@1 dropping across early upgrades and recovering with chunk-level RRF and embeddinggemma" />
  </picture>
  <figcaption>Every "upgrade" hurt hybrid Recall@1 before chunk-level fusion and embeddinggemma recovered it at 9.4x the speed.</figcaption>
</figure>

## The GPU reranker worked, and I still left it off

I also wired up optional cross-encoder reranking (`--rerank-host`) and tested
`BAAI/bge-reranker-v2-m3` and `mixedbread-ai/mxbai-rerank-base-v2` on the RTX 3060 over the
top 15 candidates.

**Replacing retrieval order outright (`--rerank-fusion pure`) is a trap.** A cross-encoder
only sees one excerpt per session, so when that excerpt is ambiguous it discards strong
multi-signal retrieval order. Blending the reranker rank back in via RRF
(`--rerank-fusion rrf`) beat pure reranking on every pairing.

| retriever + reranker | mode | R@1 | R@5 | R@10 | MRR | nDCG@10 | p50 ms |
|-|-|-|-|-|-|-|-|
| `embeddinggemma` + `bge-reranker-v2-m3` (rrf) | semantic | **0.776** | 0.966 | 1.000 | **0.863** | 0.836 | 1,201 |
| `embeddinggemma` + `mxbai-rerank-base-v2` (rrf) | semantic | **0.776** | 0.966 | 1.000 | 0.856 | **0.837** | 1,292 |
| `embeddinggemma` + `mxbai-rerank-base-v2` (pure) | hybrid | 0.862 | 1.000 | 1.000 | 0.928 | 0.900 | 1,668 |
| **`embeddinggemma` + `mxbai-rerank-base-v2` (rrf)** | hybrid | **0.879** | **1.000** | **1.000** | **0.935** | **0.915** | 1,719 |

In semantic-only mode, reranking is a real leap: +8.6 points on Recall@1 and +6.1 on MRR.
In hybrid mode, `embeddinggemma` plus `mxbai-rerank-base-v2` matched or beat the old 2.33 GB
baseline on every metric while running 7.1x faster.

And I left it off.

In hybrid mode, the entire gain over standalone `embeddinggemma` is **one query out of 58**
(`50/58` to `51/58` at rank #1, `+0.008` MRR). Paying 433 ms on every search and babysitting
a persistent Python/CUDA daemon for a single query is a bad trade. The flag stays in the
binary, off by default.

<figure>
  <picture>
    <source media="(max-width: 640px)" srcset="/images/recall-v04/hybrid-tradeoff-phone.svg" />
    <img src="/images/recall-v04/hybrid-tradeoff.svg" alt="Scatter plot of hybrid MRR vs latency showing embeddinggemma in the top-left sweet spot" />
  </picture>
  <figcaption>Why a 300M model won the default, and why the GPU reranker stayed off.</figcaption>
</figure>

In `v0.4.0`, `embeddinggemma` became the default for new indexes. Existing databases inherit
their recorded `meta.embed_model` so upgrading breaks nothing, and switching takes one
command (`recall index --model embeddinggemma`). Upgrading, re-indexing, and running
`VACUUM` across my three Macs reclaimed about 2.4 GB total; my main laptop dropped from
2.38 GB to 986 MB, with hybrid searches returning in under a second.

## What this still doesn't prove

Fifty-eight queries is much better than twenty-two, and it is still fifty-eight queries from
one person's sessions. The top of the hybrid table is one or two queries trading places
between rank 1 and rank 2. Nobody else can reproduce these scores against my private
transcripts, and the new timings came from a Linux box with an RTX 3060 rather than the
Mac in May's post.

I also still haven't measured how curated `memory` notes and cached summaries rank against
sessions in default hybrid search, since I stripped `memory` out of the eval copies to keep
the model comparison fair. Click-through logging (the "someday" idea from May) is still
sitting in future work.

What stuck with me from the rewrite wasn't `embeddinggemma`. It was how many
reasonable-sounding changes made search measurably worse until the eval caught them:
throwing away compaction summaries, stamping titles onto chunks, fusing at the session
level, trusting a reranker's raw order. Without the 58-query harness I would have shipped
half of those and convinced myself search felt sharper.

The code, eval scripts, and full benchmark tables are at
[github.com/ramsrib/recall-cli](https://github.com/ramsrib/recall-cli).
