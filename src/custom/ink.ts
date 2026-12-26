// Turns every painting and photo in public/images into manga ink: black, white
// and dots. Each gets a day version and a night one, where the paper goes black
// and the characters stay lit. Each also gets a colour pair for the colour theme:
// the painting itself, on the page's white or black instead of cream. New pictures are picked up by themselves.
import { existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import sharp, { type Sharp } from "sharp";

const WIDTH = 1472; // twice the text column, for sharp screens
const CELL = 10; // size of a dot, in the same pixels
const PICTURE = /\/images\/[^"')\s]+?\.(?:webp|png|jpe?g)/;

type Time = "day" | "night";
const LOOKS = ["day", "night", "colour-day", "colour-night"] as const;
type Look = (typeof LOOKS)[number];

const inked = (src: string, look: Look) =>
  src
    .replace("/images/", "/ink/")
    .replace(
      /\.\w+$/,
      `.${look}.${look.startsWith("colour") ? "webp" : "png"}`
    );

/** Every version of a picture. CSS shows the one for the theme in use. */
export const looks = (src: string) =>
  LOOKS.map(look => ({ class: `ink-${look}`, src: inked(src, look) }));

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

async function draw(from: string, to: (look: Look) => string) {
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
  const save = async (d: Buffer, time: Time) => {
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
  const dark = await colour(from, to, paper);
  const { data: reach } = await gray(sharp(dark, raw).blur(4.5));
  const night = Buffer.alloc(w * h);
  for (let i = 0; i < night.length; i++) {
    const t = Math.min(1, (reach[i] / 255) * 9);
    night[i] = Math.round(day[i] * (1 - t) + (255 - day[i]) * t);
  }
  await save(night, "night");
}

const WHITE = 252; // --background in theme.css, by day
const BLACK = 14; // and by night

/**
 * The painting itself, with its cream paper swapped for the page's. Gives back
 * everything that goes dark at night, so the ink version matches.
 */
async function colour(
  from: string,
  to: (look: Look) => string,
  paper: Buffer
): Promise<Buffer> {
  const { data: c, info } = await sharp(from)
    .resize({ width: WIDTH })
    .flatten({ background: "#fff" })
    .toColourspace("srgb")
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const save = (d: Buffer, look: Look) =>
    sharp(d, { raw: info }).webp({ quality: 86 }).toFile(to(look));

  // The paper's own colour: the middle value of every bare spot.
  const counts = [0, 1, 2].map(() => new Uint32Array(256));
  let bare = 0;
  for (let i = 0; i < w * h; i++) {
    if (!paper[i]) continue;
    bare++;
    for (let n = 0; n < 3; n++) counts[n][c[i * 3 + n]]++;
  }
  // A painting that fills its frame has no paper to swap.
  if (bare < w * h * 0.08) {
    await Promise.all([save(c, "colour-day"), save(c, "colour-night")]);
    return paper;
  }
  const tint = counts.map(count => {
    let sum = 0;
    return count.findIndex(v => (sum += v) >= bare / 2);
  });
  // The lightest few percent is only the paper's grain, so that goes too.
  const day = Buffer.alloc(c.length);
  for (let i = 0; i < c.length; i++)
    day[i] = Math.round(Math.min(1, c[i] / tint[i % 3] / 0.965) * WHITE);
  await save(day, "colour-day");

  // Bare paper closed in by the drawing, as under a table, goes dark as well.
  // Bubbles and pages stay white: past their outline is more bare paper, or they
  // are full of letters, with the same white on both sides of every line.
  const dark = Buffer.from(paper);
  const seen = new Uint8Array(w * h);
  const white = (i: number) =>
    !paper[i] && Math.min(day[i * 3], day[i * 3 + 1], day[i * 3 + 2]) > 247;
  const queue = new Int32Array(w * h);
  for (let start = 0; start < seen.length; start++) {
    if (seen[start] || !white(start)) continue;
    let tail = 0;
    let outside = 0;
    let edge = 0;
    let inner = 0;
    seen[start] = 1;
    queue[tail++] = start;
    for (let head = 0; head < tail; head++) {
      const i = queue[head];
      const x = i % w;
      const y = (i / w) | 0;
      for (const [dx, dy] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ]) {
        if (x + dx < 0 || x + dx >= w || y + dy < 0 || y + dy >= h) continue;
        const j = i + dx + dy * w;
        if (white(j)) {
          if (!seen[j]) {
            seen[j] = 1;
            queue[tail++] = j;
          }
          continue;
        }
        const farX = x + dx * 22;
        const farY = y + dy * 22;
        if (farX < 0 || farX >= w || farY < 0 || farY >= h) continue;
        edge++;
        if (paper[farX + farY * w]) outside++;
        if (white(farX + farY * w)) inner++;
      }
    }
    if (
      tail > w * h * 0.004 &&
      inner < edge * 0.3 &&
      outside < (edge - inner) * 0.3
    )
      for (let k = 0; k < tail; k++) dark[queue[k]] = 255;
  }

  const { data: reach } = await gray(
    sharp(dark, { raw: { width: w, height: h, channels: 1 } }).blur(4.5)
  );
  const night = Buffer.alloc(c.length);
  for (let i = 0; i < w * h; i++) {
    const v = [0, 1, 2].map(n => day[i * 3 + n] / WHITE);
    const t = Math.min(1, (reach[i] / 255) * 9);
    // On black, washes keep their colour and dark lines turn light.
    const cover = 1 - Math.min(...v);
    const paint = v.map(x => (cover ? (x - 1 + cover) / cover : 0));
    const top = Math.max(...paint);
    for (let n = 0; n < 3; n++) {
      const lit = (paint[n] * top + 0.94 * (1 - top)) * 255;
      const onBlack = lit * cover + BLACK * (1 - cover);
      night[i * 3 + n] = Math.round(day[i * 3 + n] * (1 - t) + onBlack * t);
    }
  }
  await save(night, "colour-night");
  return dark;
}

/** Where a picture's ink version is on disk. */
export const inkFile = (src: string) => join("public", inked(src, "day"));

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
          const to = (look: Look) =>
            join("public", inked(`/images/${f}`, look));
          const done = (look: Look) =>
            existsSync(to(look)) &&
            statSync(to(look)).mtimeMs > statSync(from).mtimeMs;
          if (LOOKS.every(done)) return;
          await draw(from, to);
        })
      );
    },
  },
});

type Node = { type: string; value?: string; children?: Node[] };

/**
 * Swaps pictures in posts for their ink and colour versions; CSS shows the right one.
 */
export const rehypeInk = () => (tree: Node) => {
  const swap = (html: string) =>
    html.replace(/<img\b[^>]*>/g, tag => {
      const src = tag.match(PICTURE)?.[0];
      if (!src) return tag;
      if (!existsSync(inkFile(src)))
        throw new Error(
          `No ink drawing of ${src}. Check the path and that the ending is in small letters; if the picture is new, restart the dev server.`
        );
      return looks(src)
        .map(look =>
          tag
            .replace(src, look.src)
            .replace("<img", `<img class="${look.class}" loading="lazy"`)
        )
        .join("");
    });
  const walk = (n: Node) => {
    if (n.type === "raw" && n.value) n.value = swap(n.value);
    n.children?.forEach(walk);
  };
  walk(tree);
};
