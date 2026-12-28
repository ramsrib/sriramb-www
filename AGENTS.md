# sriramb-www — agent guide

Sriram's personal site (`sriramb.com`): Astro 5 + the AstroPaper theme, deployed on Vercel.
`CLAUDE.md` symlinks here.

**This repo owns *shipping* a post. It does not own *writing* one.** Voice, structure, the
queue of what to write next, and the adaptation method live in the `personal-ops` repo at
`online/publishing/posts/`. Read those before drafting prose; read this for the mechanics.

## Publish, then iterate

**A finished post ships; don't park it in `draft: true` waiting for approval.** Sriram reviews
posts live and iterates after (decided 2026-09-12). Publishing here is cheaply reversible: edit
and push is live in about a minute, and `draft: true` + push removes the post entirely. Use
`draft: true` while a post is still being written, then flip it and push.

What still isn't an agent's call: deleting a post other people may have linked, changing the
site's identity (`astro-paper.config.ts`, the About page), and anything touching money or
sending. When in doubt, the test is whether one push undoes it.

Prose quality is the real risk, not publishing speed. The site carries his name and voice, so
an adapted post must pass the voice and structure rules in
`personal-ops/online/publishing/posts/` before it goes out.

## Content collections

Three, all under `src/content/`, schemas in `src/content.config.ts`:

| collection | path | what it is |
|---|---|---|
| `posts` | `src/content/posts/` | blog posts. Renders at `/posts/<slug>/`, feeds RSS + search |
| `pages` | `src/content/pages/` | standalone pages (`about.md` → `/about/`) |
| `projects` | `src/content/projects/` | the projects list, ordered by `order` |

### Post frontmatter

```yaml
---
title: "How we compared two embedding models"
description: "One sentence for the card, the RSS entry, and the meta description."
pubDatetime: 2026-09-12T10:00:00-07:00
draft: true
tags: ["embeddings", "search", "evaluation"]
---
```

| field | required | notes |
|---|---|---|
| `title` | **yes** | string |
| `description` | **yes** | one sentence. Used for OG/meta, the post card, and RSS. Concrete, no marketing adjectives |
| `pubDatetime` | **yes** | a real date, parsed as `z.date()`. Include the offset (`-07:00` / `-08:00`) or set `timezone` |
| `draft` | — | `true` while writing; flip to `false` to publish. Not an approval gate, see above |
| `tags` | — | defaults to `["others"]`. Reuse existing tags before coining one; each tag generates a page |
| `modDatetime` | — | set when editing an already-published post; drives "Updated on" |
| `featured` | — | pins to the featured section on the home page |
| `ogImage` | — | image or string. Falls back to the site default if unset |
| `canonicalURL` | — | only when the post was published elsewhere first |
| `author` | — | defaults to the configured site author. Don't set it |
| `hideEditPost` | — | hides the "Edit page" link |

Site timezone is `America/Los_Angeles` (`astro-paper.config.ts`), so a bare offset of `-07:00`
(PDT) or `-08:00` (PST) matches it. A `pubDatetime` in the **future** makes the post *scheduled*:
it stays hidden until the start of that day in the site timezone (at the next build). Don't
post-date a draft by accident and then wonder why it isn't rendering.

Filename becomes the slug: `src/content/posts/evaluating-embeddings.md` → `/posts/evaluating-embeddings/`.
Lowercase, hyphenated, no dates in the filename. A leading `_` excludes a file from the build
entirely (the glob is `**/[^_]*.{md,mdx}`), which is a useful way to park a work-in-progress.

### Quoting an X post

No embeds or their scripts. Paste this in the `.md`, with the words exactly as posted (leave out
the @names a reply starts with):

```html
<figure class="quote sri">
<blockquote>The words, exactly as posted.</blockquote>
<figcaption><a href="https://x.com/ramsrib/status/…">@ramsrib on X</a>, Dec 23, 2026</figcaption>
</figure>
```

It becomes a speech bubble, and `sri` draws him saying it. For anyone else's words leave `sri` out
and name them in the caption. One in a post is plenty: use it for the line the post turns on, and
an ordinary link for the rest. The look is `.quote` in `src/custom/manga.css`.

## Local preview

```sh
pnpm install       # pnpm, not npm — there's a pnpm-workspace.yaml and a pnpm-lock.yaml
pnpm dev           # http://localhost:4321
pnpm build         # also type-checks; catches frontmatter schema errors
```

**`pnpm build` is the frontmatter test.** A bad `pubDatetime` or a missing `description` fails
the build rather than shipping broken. Run it before committing a post.

### Previewing

`pnpm dev`, then read it at `http://localhost:4321/posts/<slug>/`. Hot reload is on, so
markdown edits show up immediately. **This is the iteration loop; don't wait on a Vercel
deploy to look at prose.** A published post needs no flag juggling at all.

**But `draft: true` posts 404 in `pnpm dev` too, not just in production.** `src/utils/postFilter.ts`
excludes drafts unconditionally; `import.meta.env.DEV` only relaxes the *scheduled-post* check
(a future `pubDatetime`). So there is no read-only way to see a draft rendered.

To look at one, flip the flag locally, view it, and **flip it straight back before committing**:

```sh
sed -i '' 's/^draft: true$/draft: false/' src/content/posts/<slug>.md
# view http://localhost:4321/posts/<slug>/
sed -i '' 's/^draft: false$/draft: true/' src/content/posts/<slug>.md
git diff --stat   # confirm the flag is back to true before you commit
```

Don't reach for a future `pubDatetime` to hide a post instead: dev bypasses the schedule
check, and a pushed `draft: false` post would publish *itself* when that date arrives.

Search (`pagefind`) indexes at build time, so a new post won't appear in site search until
after a build.

## Deploy

**No new pull requests here** (Sriram, 2026-12-25). Do larger changes on a local branch, get
them reviewed locally, then merge to `main` and push.

Vercel, on push to `main`. There is no staging environment, so **run `pnpm build` locally
before pushing**; a failed Vercel build just leaves the last good deploy up, but you won't
know the post was broken. Don't poll the live URL waiting for the deploy to land: hand over
the link. To take a post back down, set `draft: true` and push.

## Design

A black and white manga (Sriram, 2026-12-26): ink on white by day, white on black by night,
hand lettering, ruled panels. Everything of ours is in `src/custom/`; colours are in
`src/styles/theme.css`, the look in `src/custom/manga.css`, fonts in `astro.config.ts`.

- **Post pictures are drawn as ink by the build** (`src/custom/ink.ts`). Add the painting to
  `public/images/` as usual, with dark outlines on plain cream paper. The first picture in a post
  is also its panel in lists and its link preview, so every post needs one.
- **Projects are panels too, and tags are books on a shelf.** Each project's drawing is
  `public/images/projects/<file name>.webp` (lower case, both of them): the little orange robot doing one job. Without one the
  panel shows burst lines. The shelf (`src/custom/TagShelf.astro`) needs nothing for a new tag.
- **The theme button has four choices:** system (the default), light, dark, and colour, which is
  system with the original paintings. Only the pictures get coloured: lettering stays ink, and orange
  marks links. `src/custom/paint.ts` fades between them.
- **Calm is the bar.** Sriram turned down drips, brush strokes and anything else that crosses the
  page. Animate opacity or transform on small things only: a mask or repaint over the whole page
  stutters on his screen, which Chrome draws at 6016 x 3384.
- **Nothing moves or sits over the text while someone is reading a post**; `src/custom/Reading.astro`
  handles that, so new extras should respect `[data-reading]`.
- The weather is the real one near each visitor: `api/weather.ts` (a Vercel function, the only
  server code here) asks Open-Meteo about their rough area, and `src/custom/Weather.astro` draws it.
  Under `pnpm dev` there is no function, so it shows the season; try `?weather=rain`, `snow`,
  `leaves`, `petals` or `wind` (a dry day). Open-Meteo attribution stays tucked in the umbrella
  button tooltip and `sr-only` link in `Footer.astro` (never visible text in the footer bar).
- No blue anywhere.

## Conventions

- **Prose style is not this repo's call.** `personal-ops/online/publishing/posts/voice-longform.md`
  is the authority, including the hard no-em-dash rule. Some existing `pages/` and `projects/`
  content predates that rule and still contains em-dashes; don't copy that as precedent, and
  don't mass-edit it either without asking.
- Markdown, not MDX, unless a post genuinely needs a component.
- Theme config is `astro-paper.config.ts` and `src/config.ts`; don't edit the theme to solve a
  content problem.
- `dist/`, `.astro/`, and `.vercel/` are build output. Never commit edits to them.
