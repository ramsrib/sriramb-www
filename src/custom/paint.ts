// Colour arrives like paint: it runs down the page in drips, throwing off small
// drops, and leaves the coloured page behind it. Leaving colour washes it off the
// same way. Called by the theme button (scripts/theme.ts).

const LAYERS = 3; // sheets of paint, each with its own drips and pace
const PAINT = [
  "#f4963a",
  "#e8622c",
  "#2f7a58",
  "#78b896",
  "#d9a45b",
  "#ffcd8c",
];
// Each step rubs away an equal share, so the paint thins out evenly.
const THINNING = Array.from({ length: 16 }, (_, i) => [
  30 + i * 9,
  1 / (16 - i),
]);
const WASH = { light: ["#111111", "#555555"], dark: ["#f0f0f0", "#a8a8a8"] };

const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
let running: ViewTransition | undefined;

/** How far down each sheet reaches at every pixel across: 0 to 1. */
function drips(width: number) {
  const edge = new Float32Array(width);
  const a = Math.random() * 9;
  const b = Math.random() * 9;
  for (let x = 0; x < width; x++)
    edge[x] = 0.13 + 0.06 * Math.sin(x / 97 + a) + 0.04 * Math.sin(x / 41 + b);
  for (let n = Math.ceil(width / 130); n > 0; n--) {
    const middle = Math.random() * width;
    const half = 9 + Math.random() ** 1.6 * 24;
    const long = 0.25 + Math.random() * 0.75;
    for (let x = Math.ceil(middle - half); x < middle + half; x++)
      if (x >= 0 && x < width) {
        const round = Math.sqrt(1 - ((x - middle) / half) ** 2);
        edge[x] = Math.max(edge[x], long - (1 - round) * (half / 200));
      }
  }
  return edge;
}

/** The sheet as a mask: solid paint with its dripping edge at the bottom. */
function sheet(edge: Float32Array, width: number, height: number, run: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height + run;
  const ink = canvas.getContext("2d")!;
  ink.filter = "blur(1px)";
  ink.beginPath();
  ink.moveTo(0, -9);
  for (let x = 0; x < width; x++) ink.lineTo(x, height + edge[x] * run);
  ink.lineTo(width, -9);
  ink.fill();
  return `url(${canvas.toDataURL()})`;
}

/** Fetches the pictures about to be shown, so none is blank under the paint. */
export async function warm(dark: boolean) {
  const time = dark ? "night" : "day";
  const wanted = [
    ...document.querySelectorAll<HTMLImageElement>(
      `.ink-colour-${time}, .scene [data-coloured].${time}, [data-coloured]:not(.day, .night)`
    ),
  ].filter(img => {
    const box = img.parentElement!.getBoundingClientRect();
    return box.bottom > -200 && box.top < innerHeight + 200;
  });
  const cat = new Image();
  cat.src = "/ink-art/colour/cat-frames.png";
  await Promise.race([
    Promise.allSettled(
      [...wanted, cat].map(img => {
        img.loading = "eager";
        return img.decode();
      })
    ),
    new Promise(done => setTimeout(done, 1500)),
  ]);
}

/** Runs `change`, with the new look painted over the old one. */
export function paint(change: () => void, arriving: boolean) {
  running?.skipTransition();
  if (calm.matches || !document.startViewTransition) {
    change();
    return;
  }
  const width = innerWidth;
  const height = innerHeight;
  const run = Math.round(Math.min(height * 0.5, 420));
  const time = arriving ? 2600 : 1500;
  const edges = Array.from({ length: LAYERS }, () => drips(width));
  // Each sheet starts a little later and catches up by the end.
  const pace = (layer: number, t: number) => {
    const late = layer * 0.07;
    const p = Math.min(1, Math.max(0, (t - late) / (1 - late)));
    return p * p * (1.9 - 0.9 * p);
  };
  const top = (layer: number, t: number) =>
    (height + run) * (pace(layer, t) - 1);

  const drops = document.createElement("canvas");
  drops.className = "paint-drops";
  drops.width = width;
  drops.height = height;
  document.body.append(drops);
  root.toggleAttribute("data-painting", true);

  const move = (running = document.startViewTransition(change));
  move.ready
    .then(() => {
      root.animate(
        Array.from({ length: 41 }, (_, i) => ({
          maskPosition: edges.map((_, l) => `0 ${top(l, i / 40)}px`).join(","),
        })),
        {
          duration: time,
          fill: "both",
          pseudoElement: "::view-transition-new(root)",
        }
      );
      const colours = arriving
        ? PAINT
        : WASH[root.dataset.theme === "dark" ? "dark" : "light"];
      splash(drops, colours, time, (x, t) =>
        Math.max(...edges.map((e, l) => top(l, t) + height + e[x] * run))
      );
    })
    .catch(() => {}); // skipped: the change itself has still been made
  root.style.setProperty(
    "--paint",
    edges.map(e => sheet(e, width, height, run)).join(",")
  );
  move.finished.finally(() => {
    drops.remove();
    if (running !== move) return;
    running = undefined;
    root.removeAttribute("data-painting");
    root.style.removeProperty("--paint");
  });
}

type Drop = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  colour: string;
};

/** The wet edge and the drops it throws off, drawn above the page. */
function splash(
  canvas: HTMLCanvasElement,
  colours: string[],
  time: number,
  front: (x: number, t: number) => number
) {
  const { width, height } = canvas;
  const ink = canvas.getContext("2d")!;
  const drops: Drop[] = [];
  const any = () => colours[Math.floor(Math.random() * colours.length)];
  // Broad bands of colour across the wet edge, melting into each other.
  const wet = ink.createLinearGradient(0, 0, width, 0);
  const bands = Math.max(4, Math.round(width / 170));
  for (let i = 0; i <= bands; i++)
    wet.addColorStop(i / bands, colours[i % colours.length]);
  const pour = (behind: number) => {
    ink.beginPath();
    ink.moveTo(0, -9);
    for (let x = 0; x <= width; x += 2)
      ink.lineTo(x, front(Math.min(x, width - 1), progress) - behind);
    ink.lineTo(width, -9);
    ink.fill();
  };
  let progress = 0;
  // Where the drips end, for the glints.
  const tips: number[] = [];
  for (let x = 12; x < width - 12; x += 2) {
    const y = front(x, 1);
    if (
      y > front(x - 12, 1) &&
      y > front(x + 12, 1) &&
      x - (tips.at(-1) ?? -99) > 26
    )
      tips.push(x);
  }
  const start = performance.now();
  let last = start;
  const draw = (now: number) => {
    if (!canvas.isConnected) return;
    const t = (progress = Math.min(1, Math.max(0, (now - start) / time)));
    const step = Math.min(0.05, (now - last) / 1000);
    last = now;
    ink.clearRect(0, 0, width, height);
    // Thick at the front, then rubbed away in steps to thin into the page.
    ink.fillStyle = wet;
    pour(0);
    ink.globalCompositeOperation = "destination-out";
    ink.fillStyle = "#000";
    for (const [behind, alpha] of THINNING) {
      ink.globalAlpha = alpha;
      pour(behind);
    }
    ink.globalCompositeOperation = "source-over";
    ink.globalAlpha = 1;
    // A glint on the wet front.
    ink.strokeStyle = "rgb(255 255 255 / 0.55)";
    ink.lineWidth = 2.5;
    ink.lineCap = ink.lineJoin = "round";
    for (const x of tips) {
      const y = front(x, t) - 13;
      ink.beginPath();
      ink.moveTo(x - 5, y - 9);
      ink.quadraticCurveTo(x - 5, y, x, y + 3);
      ink.stroke();
    }
    for (let n = t < 0.9 ? width / 260 : 0; n > Math.random(); n--) {
      const x = Math.floor(Math.random() * width);
      drops.push({
        x,
        y: front(x, t),
        vx: (Math.random() - 0.5) * 110,
        vy: 60 + Math.random() * 260,
        size: 1.5 + Math.random() ** 3 * 8,
        colour: any(),
      });
    }
    for (const d of drops) {
      d.vy += 700 * step;
      d.x += d.vx * step;
      d.y += d.vy * step;
      d.size -= 3.2 * step;
      if (d.size <= 0.4 || d.y > height + 20) continue;
      // Long while falling fast, like a real drop.
      ink.fillStyle = d.colour;
      ink.beginPath();
      ink.ellipse(d.x, d.y, d.size, d.size * (1 + d.vy / 900), 0, 0, 7);
      ink.fill();
    }
    if (t < 1) requestAnimationFrame(draw);
    else ink.clearRect(0, 0, width, height);
  };
  requestAnimationFrame(draw);
}
