// Colour is painted on: a wide dry brush sweeps over the page, back and forth from
// top to bottom. The tip of each stroke is wet paint, and the coloured page appears
// in the bristle marks behind it. Leaving colour does the same with ink. Called by
// the theme button (scripts/theme.ts).
//
// The strokes are scans of real ones (public/ink-art/strokes). Each picture is a
// long full tail with the dry, ragged tip at its front; "-back" goes right to left.

const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const STROKES = ["1", "2-back", "3", "1-back", "2"].map(
  n => `/ink-art/strokes/${n}.webp`
);
const PAINT = ["#f0913a", "#4f9a75", "#e9b45f", "#e8743a", "#7fb08a"];
// Sizes of a stroke, in page widths and in rows
const LONG = 1.85;
const TIP = 0.8;
const THICK = 2.5;
const SLOPE = 60 / 320; // how far it runs downhill, in its own heights
let running: ViewTransition | undefined;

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
  const extra = ["/ink-art/colour/cat-frames.png", ...STROKES].map(src => {
    const img = new Image();
    img.src = src;
    return img;
  });
  await Promise.race([
    Promise.allSettled(
      [...wanted, ...extra].map(img => {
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
  const row = innerHeight / STROKES.length;
  const tall = row * THICK;
  const long = width * LONG;
  const time = arriving ? 2500 : 1800;

  const strokes = STROKES.map((src, n) => ({
    src,
    back: src.includes("back"),
    top: row * (n + 0.5) - tall / 2 + (Math.random() - 0.5) * row * 0.25,
    // Each begins while the one before is still finishing.
    from: n * 0.155,
    to: n * 0.155 + 0.38,
  }));
  /** Where a stroke is at a moment from 0 to 1. */
  const place = (
    { back, top, from, to }: (typeof strokes)[number],
    t: number
  ) => {
    const p = Math.min(1, Math.max(0, (t - from) / (to - from)));
    const gone = p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2;
    // From just outside the page until its full tail covers the page.
    const slid = gone * long;
    const x = back ? width - slid : slid - long;
    return { x, y: top + (slid / long - 0.75) * SLOPE * tall };
  };
  const moments = Array.from({ length: 76 }, (_, i) => i / 75);

  // The wet tips. Added while the page is frozen, and see-through on the page
  // itself, so they are only ever seen inside the transition.
  const tips = document.createElement("div");
  tips.className = "wet-paint";
  const addTips = () => {
    const ink = getComputedStyle(root).getPropertyValue("--foreground");
    for (const [n, { src, back }] of strokes.entries()) {
      const tip = document.createElement("i");
      tip.style.cssText = `
        view-transition-name: tip-${n};
        width: ${width * TIP}px;
        height: ${tall}px;
        background: linear-gradient(to ${back ? "left" : "right"}, transparent, ${arriving ? PAINT[n] : ink} 45%);
        mask: url(${src}) ${back ? "0" : "100%"} 0 / ${long}px 100%`;
      tips.append(tip);
    }
    document.body.append(tips);
  };

  root.toggleAttribute("data-painting", true);
  const move = (running = document.startViewTransition(() => {
    change();
    addTips();
  }));
  move.ready
    .then(async () => {
      const moving: Animation[] = [];
      const animate = (part: string, frames: PropertyIndexedKeyframes) => {
        const animation = root.animate(frames, {
          duration: time,
          fill: "both",
          pseudoElement: `::view-transition-${part}`,
        });
        animation.pause();
        moving.push(animation);
      };
      const px = (s: (typeof strokes)[number], t: number) => {
        const { x, y } = place(s, t);
        return `${x}px ${y}px`;
      };
      animate("new(root)", {
        maskPosition: moments.map(t => strokes.map(s => px(s, t)).join(",")),
      });
      for (const [n, s] of strokes.entries())
        animate(`group(tip-${n})`, {
          transform: moments.map(t => {
            const { x, y } = place(s, t);
            const shift = s.back ? 0 : long - width * TIP;
            return `translate(${x + shift}px, ${y}px)`;
          }),
        });
      // Let the browser get its pictures ready first, or the clock runs without
      // it and the first stroke turns up halfway across.
      for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
      for (const animation of moving) animation.play();
    })
    .catch(() => {}); // skipped: the change itself has still been made
  root.style.setProperty(
    "--strokes",
    strokes.map(s => `url(${s.src})`).join(",")
  );
  root.style.setProperty("--stroke-size", `${long}px ${tall}px`);
  move.finished.finally(() => {
    tips.remove();
    if (running !== move) return;
    running = undefined;
    root.removeAttribute("data-painting");
    root.style.removeProperty("--strokes");
    root.style.removeProperty("--stroke-size");
  });
}
