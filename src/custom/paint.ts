// Colour arrives as cartoon paint: two thick coats, drawn like the rest of the site,
// pour down the page and leave it coloured behind them. Leaving colour pours black
// and white instead. Called by the theme button (scripts/theme.ts).
//
// Everything that moves is a flat, solid shape, so it is cheap to animate, and the
// line where the old page becomes the new one is always hidden under the paint.

const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const COLOURS = ["#f4963a", "#3f8f6a"]; // the cat's orange, then pine
const INKS = ["#111111", "#fcfcfc"];
let running: ViewTransition | undefined;

/** One coat: a slab with fat round drips along the bottom, outlined in ink. */
function coat(
  name: string,
  fill: string,
  outline: string,
  width: number,
  slab: number,
  longest: number
) {
  const between = (a: number, b: number) => a + Math.random() * (b - a);
  let edge = "";
  let glints = "";
  let x = -30;
  let wasLong = false;
  while (x < width + 30) {
    const gap = between(26, 58);
    const wide = between(34, 74);
    // Long and short take turns, or it looks like a comb.
    const long = wasLong ? between(0.05, 0.35) : between(0.5, 1);
    wasLong = !wasLong;
    const end = slab + long * longest;
    edge += `a${gap / 2} ${gap / 2} 0 0 1 ${gap} 0V${end}a${wide / 2} ${wide / 2} 0 0 0 ${wide} 0V${slab}`;
    x += gap;
    if (long > 0.5)
      glints += `M${x + wide * 0.24} ${end - 34}v26q0 ${wide * 0.16} ${wide * 0.14} ${wide * 0.2}`;
    x += wide;
  }
  // The top is a slow wave, seen once the paint has gone past.
  let wave = `M${x} 26`;
  for (let at = x; at > -30; at -= 180) wave += `q-45 -34 -90 0t-90 0`;
  const height = slab + longest + 60;
  const box = document.createElement("div");
  box.className = `paint ${name}`;
  box.style.height = `${height}px`;
  box.innerHTML = `<svg width="${width}" height="${height}" fill="none" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
    <path d="${wave}L-30 ${slab}${edge}Z" fill="${fill}" stroke="${outline}"/>
    <path d="${glints}" stroke="#fff" stroke-width="5" opacity="0.8"/></svg>`;
  return box;
}

/** Fetches the pictures about to be shown, so none is blank under the wash. */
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

/** Runs `change`, with paint pouring down between the old look and the new. */
export function paint(change: () => void, arriving: boolean) {
  running?.skipTransition();
  if (calm.matches || !document.startViewTransition) {
    change();
    return;
  }
  const page = innerHeight;
  const size = Math.min(1, page / 850);
  const [first, second] = arriving ? COLOURS : INKS;
  const before = getComputedStyle(root).getPropertyValue("--foreground");
  const slab = 150 * size;
  // The first coat starts under the second, so they pour as one.
  const under = 40 * size;
  const coats = [
    coat(
      "paint-first",
      first,
      before,
      innerWidth,
      slab + 50 * size,
      190 * size
    ),
    coat(
      "paint-second",
      second,
      "var(--foreground)",
      innerWidth,
      slab,
      90 * size
    ),
  ];
  const tall = under + slab + 50 * size + 190 * size * 1.25 + 60;
  document.body.append(...coats);
  root.toggleAttribute("data-painting", true);

  const move = (running = document.startViewTransition(change));
  move.ready
    .then(() => {
      const timing = {
        duration: arriving ? 2100 : 1500,
        easing: "cubic-bezier(0.45, 0.05, 0.55, 0.95)",
        fill: "both" as const,
      };
      const animate = (part: string, frames: PropertyIndexedKeyframes) =>
        root.animate(frames, {
          ...timing,
          pseudoElement: `::view-transition-${part}`,
        });
      const fall = (from: number) => ({
        transform: [
          `translateY(${from - tall}px)`,
          `translateY(${from + page + 20}px)`,
        ],
      });
      animate("group(paint-second)", fall(0));
      animate("group(paint-first)", fall(under));
      // The drips stretch as they run.
      animate("new(paint-first)", {
        transform: ["scaleY(0.7)", "scaleY(1.25)"],
      });
      // The new page ends halfway up the second coat.
      const line = slab * 0.55;
      const above = (y: number) =>
        `polygon(0 -9999px, 100% -9999px, 100% ${y}px, 0 ${y}px)`;
      animate("new(root)", {
        clipPath: [above(line - tall), above(line + page + 20)],
      });
    })
    .catch(() => {}); // skipped: the change itself has still been made
  move.finished.finally(() => {
    for (const c of coats) c.remove();
    if (running !== move) return;
    running = undefined;
    root.removeAttribute("data-painting");
  });
}
