---
title: "My vector index is a for loop"
description: "I wanted to search past Claude Code and Codex conversations from my terminal. I built recall in Go, looked at four vector databases, and settled on one SQLite file and a for loop."
pubDatetime: 2026-05-28T23:45:00-07:00
draft: false
tags: ["recall", "sqlite", "go", "search", "claude-code", "codex"]
---

<figure>
  <img src="/images/recall-origin/somewhere-in-here.webp" width="1500" height="1000" alt="Ink and watercolour drawing of a tired engineer in an orange hoodie at a small desk. One endless strip of paper pours out of the laptop and piles up in loops around the chair, and the engineer studies one short piece of it." />
  <figcaption>It&rsquo;s in here somewhere.</figcaption>
</figure>

I remember fixing a `pyexpat` linking bug a while back, and I wanted to remember how I
actually solved it.

Every Claude Code and Codex conversation I've had is sitting right there on my laptop as
JSONL files. The catch is that to `grep` for how I fixed a bug, I have to remember the
exact words I used when I described it. Same thing with a tradeoff I reasoned through
about turbopuffer.

So tonight I built [recall](https://github.com/ramsrib/recall-cli), a single Go binary
that searches both sets of conversations from the terminal, by keyword or by meaning. For
the vector search, I wrote a for loop.

## I went shopping for a vector database

Half of `recall` is keyword search and half is semantic search: transcripts get split into
chunks, chunks get turned into 1024-dimensional embeddings through local Ollama
(`bge-m3`), and a query finds the closest chunks.

My constraints were pretty simple: a lightweight CLI command I can drop anywhere as a
single binary, without dragging in a heavy runtime or `cgo` headaches. My coding agents
are going to call this tool mid-session, so startup time matters. Transcripts grow all
day, so re-indexing a single file has to be cheap. And I wanted my private coding
conversations staying on my Mac.

Before writing code, I looked at four vector stores, and every single one asked for a
tradeoff I didn't want:

- **LanceDB** has no first-class Go SDK, so embedding it meant maintaining my own Rust
  FFI for a scale advantage that doesn't matter at tens of thousands of vectors.
- **DuckDB** brings `cgo` and a heavy binary, and its full-text index is a snapshot you
  have to rebuild whenever data changes.
- **turbopuffer** is a cloud service. Shipping my private coding transcripts to someone
  else's servers to solve a million-vector problem I don't have felt backwards.
- **sqlite-vec** pulled `cgo` right back in.

One of the example queries in my design doc is literally *"what was that turbopuffer
tradeoff I reasoned through?"*

## One SQLite file and a for loop

So I used plain SQLite through `modernc.org/sqlite` (pure Go, zero `cgo`) in a single
`index.db` file.

Each chunk is a row with its embedding stored right next to the text as a blob of
float32s. When a transcript grows, `recall` replaces that file's rows in one transaction
and fills in the new vectors. Keyword search comes free from SQLite FTS5, kept in sync by
triggers.

For semantic search, `recall` applies project and date filters, reads the remaining
embeddings, and computes cosine similarity against the query in a plain Go for loop.
About fifteen lines of Reciprocal Rank Fusion combine the keyword and vector results.

I did the back-of-the-envelope math: even at 80,000 vectors of 1024 floats each, a brute-force
scan finishes well under 100 milliseconds. I had been shopping for a vector database just to
avoid running a loop that fast. I wrote a section in `DESIGN.md` called *"When these
choices would flip"* (if I ever hit millions of chunks, LanceDB wins), and moved on.

## Six minutes later

It took 10 commits in 32 minutes tonight to go from an empty folder to something I liked.
I also added a session-level intersection mode for the moments when I remember two words
coming up in the same conversation, possibly paragraphs apart.

I spent half of those 32 minutes on the output format. First I built a nice terminal table
with aligned columns and local timestamps so it looked clean for me. Six minutes later I
made the table optional.

Claude Code and Codex are going to be calling `recall` themselves, and what they actually
want is compact, single-line JSON with the full session ID and exact transcript path so
they can jump straight into the file. That's the default now. If I want my nice table, I
have to pass a flag for it.

<figure>
  <img src="/images/recall-origin/the-optional-table.webp" width="1500" height="1000" alt="Ink and watercolour drawing of the engineer in the orange hoodie carrying a small round wooden table away, looking back at a small orange robot that types happily on the laptop at the desk." />
  <figcaption>I still have my table.</figcaption>
</figure>

I still have no idea whether `bge-m3` is the right embedding model for this. So far my
entire evaluation method is running a few searches and squinting.
