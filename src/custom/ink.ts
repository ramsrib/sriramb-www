// Turns every painting and photo in public/images into manga ink: black, white
// and dots. Each gets a day version and a night one, where the paper goes black
// and the characters stay lit. The same is done in colour, for looking up close:
// the painting on white paper instead of its cream one. New pictures are picked up by
// themselves.
import { existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import sharp, { type Sharp } from "sharp";

const WIDTH = 1472; // twice the text column, for sharp screens
const CELL = 10; // size of a dot, in the same pixels
const PICTURE = /\/images\/[^"')\s]+?\.(?:webp|png|jpe?g)/;

export const inked = (src: string, time: "day" | "night") =>
  src.replace("/images/", "/ink/").replace(/\.\w+$/, `.${time}.png`);

const coloured = (src: string) =>
  src.replace("/images/", "/ink/").replace(/\.\w+$/, ".colour.webp");

/** The first picture in a post, which becomes its panel. */
export const coverOf = (body = "") => body.match(PICTURE)?.[0];

async function gray(img: Sharp) {
  const { data, info } = await img
    .toColourspace("b-w")
    .raw()
    .toBuffer({ resolveWithObject: true });
  if (info.channels === 1) return { data, w: info.width, h: info.height };
  const one = Buffer.alloc(info.width * info.height);
  for (let i = 0; i < one.length; i++) one[i] = data[i * info.channels];
  return { data: one, w: info.width, h: info.height };
}

/** How far each spot is from the paper's own colour, ignoring light and dark. */
async function tinted(from: string, w: number, h: number) {
  const { data: c } = await sharp(from)
    .resize({ width: WIDTH })
    .flatten({ background: "#fff" })
    .toColourspace("srgb")
    .blur(3)
    .raw()
    .toBuffer({ resolveWithObject: true });
  // The middle colour of the light spots around the edge.
  const edge: number[] = [];
  for (let x = 0; x < w; x++) edge.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) edge.push(y * w, y * w + w - 1);
  const light = edge.filter(i => c[i * 3 + 1] > 215);
  const tint = [0, 1, 2].map(n => {
    const all = light.map(i => c[i * 3 + n]).sort((a, b) => a - b);
    return all[all.length >> 1] || 255;
  });
  const far = Buffer.alloc(w * h);
  for (let i = 0; i < far.length; i++) {
    const v = tint.map((t, n) => c[i * 3 + n] / t);
    far[i] = Math.min(255, (Math.max(...v) - Math.min(...v)) * 255);
  }
  return far;
}

async function draw(
  from: string,
  to: (t: "day" | "night") => string,
  colour: string
) {
  const {
    data: g,
    w,
    h,
  } = await gray(
    sharp(from)
      .resize({ width: WIDTH })
      .flatten({ background: "#fff" })
      .greyscale()
      .normalise({ lower: 2, upper: 90 })
      .sharpen({ sigma: 1.2 })
  );
  const raw = { raw: { width: w, height: h, channels: 1 as const } };
  const save = async (d: Buffer, time: "day" | "night") => {
    mkdirSync(dirname(to(time)), { recursive: true });
    await sharp(d, raw).png({ palette: true, colours: 4 }).toFile(to(time));
  };

  // Day: dark parts turn solid, light parts stay paper, the rest is dots.
  const day = Buffer.alloc(w * h);
  const k = (Math.PI * Math.SQRT2) / CELL;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const v = g[y * w + x] / 255;
      const dot = (Math.cos((x + y) * k) + Math.cos((x - y) * k)) / 4 + 0.5;
      const ink =
        v < 0.3
          ? 0
          : v > 0.84
            ? 1
            : ((v - 0.3) / 0.54 - dot * 0.8 - 0.02) * 4 + 0.5;
      day[y * w + x] = Math.round(Math.min(1, Math.max(0, ink)) * 255);
    }
  await save(day, "day");

  // Night: the paper around the drawing, found by filling in from the edges.
  // The blur closes small gaps in the lines, and pale skin, which looks like
  // paper in grey, is told apart by its colour. Both keep the dark out of faces.
  const { data: soft } = await gray(sharp(g, raw).blur(2.4));
  const skin = await tinted(from, w, h);
  const paper = Buffer.alloc(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;
  const visit = (i: number) => {
    if (paper[i] || soft[i] < 226 || skin[i] > 22) return;
    paper[i] = 255;
    queue[tail++] = i;
  };
  for (let x = 0; x < w; x++) {
    visit(x);
    visit((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    visit(y * w);
    visit(y * w + w - 1);
  }
  while (head < tail) {
    const i = queue[head++];
    if (i % w > 0) visit(i - 1);
    if (i % w < w - 1) visit(i + 1);
    if (i >= w) visit(i - w);
    if (i < w * (h - 1)) visit(i + w);
  }
  // Loose marks that are solid ink, such as lettering, turn white as a whole.
  const seen = new Uint8Array(w * h);
  for (let start = 0; start < seen.length; start++) {
    if (seen[start] || paper[start]) continue;
    head = tail = 0;
    let solid = 0;
    seen[start] = 1;
    queue[tail++] = start;
    const step = (i: number) => {
      if (seen[i] || paper[i]) return;
      seen[i] = 1;
      queue[tail++] = i;
    };
    while (head < tail) {
      const i = queue[head++];
      if (g[i] < 110) solid++;
      if (i % w > 0) step(i - 1);
      if (i % w < w - 1) step(i + 1);
      if (i >= w) step(i - w);
      if (i < w * (h - 1)) step(i + w);
    }
    // The blur leaves a pale rim on every mark, so half is already solid.
    if (solid / tail > 0.45 && tail < w * h * 0.03)
      for (let i = 0; i < tail; i++) paper[queue[i]] = 255;
  }

  // Reach a little past the edge, so outlines turn white on the black.
  const { data: reach } = await gray(sharp(paper, raw).blur(4.5));
  const night = Buffer.alloc(w * h);
  for (let i = 0; i < night.length; i++) {
    const t = Math.min(1, (reach[i] / 255) * 9);
    night[i] = Math.round(day[i] * (1 - t) + (255 - day[i]) * t);
  }
  await save(night, "night");
  await repaper(from, colour, paper);
}

const WHITE = 252; // --background in theme.css

/** The painting in colour, with its cream paper swapped for white. */
async function repaper(from: string, to: string, paper: Buffer) {
  const { data: c, info } = await sharp(from)
    .resize({ width: WIDTH })
    .flatten({ background: "#fff" })
    .toColourspace("srgb")
    .raw()
    .toBuffer({ resolveWithObject: true });

  // The paper's own colour: the middle value of every bare spot.
  const counts = [0, 1, 2].map(() => new Uint32Array(256));
  let bare = 0;
  for (let i = 0; i < paper.length; i++) {
    if (!paper[i]) continue;
    bare++;
    for (let n = 0; n < 3; n++) counts[n][c[i * 3 + n]]++;
  }
  const tint = counts.map(count => {
    let sum = 0;
    return count.findIndex(v => (sum += v) >= bare / 2);
  });
  // A painting that fills its frame has no paper to swap. Otherwise the lightest
  // few percent is only the paper's grain, so that goes too.
  if (bare > paper.length * 0.08)
    for (let i = 0; i < c.length; i++)
      c[i] = Math.round(Math.min(1, c[i] / tint[i % 3] / 0.965) * WHITE);
  await sharp(c, { raw: info }).webp({ quality: 86 }).toFile(to);
}

/** Astro integration: draws whatever is missing before dev or a build. */
export const inkPictures = () => ({
  name: "ink-pictures",
  hooks: {
    "astro:config:setup": async () => {
      const files = readdirSync("public/images", { recursive: true })
        .map(String)
        .filter(f => /\.(webp|png|jpe?g)$/.test(extname(f)));
      await Promise.all(
        files.map(async f => {
          const from = join("public/images", f);
          const to = (t: "day" | "night") =>
            join("public", inked(`/images/${f}`, t));
          const last = join("public", coloured(`/images/${f}`));
          if (
            existsSync(last) &&
            statSync(last).mtimeMs > statSync(from).mtimeMs
          )
            return;
          await draw(from, to, last);
        })
      );
    },
  },
});

type Node = { type: string; value?: string; children?: Node[] };

/**
 * Swaps pictures in posts for their two ink versions; CSS shows the right one.
 * Clicking one opens it in colour (data-colour, in the post page).
 */
export const rehypeInk = () => (tree: Node) => {
  const swap = (html: string) =>
    html.replace(/<img\b[^>]*>/g, tag => {
      const src = tag.match(PICTURE)?.[0];
      if (!src) return tag;
      return (["day", "night"] as const)
        .map(t =>
          tag
            .replace(src, inked(src, t))
            .replace(
              "<img",
              `<img class="ink-${t}" loading="lazy" data-colour="${coloured(src)}"`
            )
        )
        .join("");
    });
  const walk = (n: Node) => {
    if (n.type === "raw" && n.value) n.value = swap(n.value);
    n.children?.forEach(walk);
  };
  walk(tree);
};
