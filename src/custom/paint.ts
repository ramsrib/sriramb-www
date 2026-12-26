// Colour soaks into the drawings. Nothing moves: the picture in the old look lies
// over the new one and slowly fades, the top of the page a touch before the bottom.
// Called by the theme button (scripts/theme.ts).
//
// Only opacity is animated, on the pictures alone, so the browser never has to draw
// the page again while it runs. A brush or a mask across the whole page has to, and
// stutters on a big screen.

const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const EASE = "cubic-bezier(0.37, 0, 0.63, 1)";
// Not the copies this file lays over them.
const PICTURES =
  ':is(img[class^="ink-"], [data-ink], [data-coloured], .app-prose img[src$=".svg"]):not(.ink-cover *)';

let covers: HTMLElement[] = [];
let turn = 0;

/** Fetches the pictures about to be shown, so none is blank underneath. */
export async function warm(dark: boolean, colour: boolean) {
  const time = dark ? "night" : "day";
  const kind = colour ? "[data-coloured]" : "[data-ink]";
  const wanted = document.querySelectorAll<HTMLImageElement>(
    `.ink-${colour ? "colour-" : ""}${time}, ${kind}.${time}, ${kind}:not(.day, .night)`
  );
  const cat = new Image();
  cat.src = `/ink-art/${colour ? "colour/" : ""}cat-frames.png`;
  const near = [...wanted].filter(img => {
    const box = img.parentElement!.getBoundingClientRect();
    return box.bottom > -200 && box.top < innerHeight + 200;
  });
  await Promise.race([
    Promise.allSettled(
      [...near, cat].map(img => {
        img.loading = "eager";
        return img.decode();
      })
    ),
    new Promise(done => setTimeout(done, 1500)),
  ]);
}

/** Stops at once, leaving the page in the look it was heading for. */
export function settle() {
  turn++;
  for (const cover of covers) cover.remove();
  covers = [];
  root.removeAttribute("data-painting");
}

/** A copy of a picture as it looks now, to lie exactly over it. */
function cover(img: HTMLImageElement) {
  const now = getComputedStyle(img);
  const copy = new Image();
  copy.src = img.currentSrc || img.src;
  copy.alt = "";
  copy.style.cssText = `all: initial; display: block; width: 100%; height: 100%;
    object-fit: ${now.objectFit}; object-position: ${now.objectPosition};
    filter: ${now.filter}; mix-blend-mode: ${now.mixBlendMode}`;
  const box = document.createElement("span");
  box.className = "ink-cover";
  box.ariaHidden = "true";
  // Blended pictures need their paper under them, or the new one shows through.
  const paper = now.mixBlendMode === "normal" ? "none" : "var(--background)";
  box.style.cssText = `left: ${img.offsetLeft + img.clientLeft}px;
    top: ${img.offsetTop + img.clientTop}px;
    width: ${img.clientWidth}px; height: ${img.clientHeight}px; background: ${paper}`;
  box.append(copy);
  return {
    box,
    copy,
    parent: img.parentElement!,
    top: img.getBoundingClientRect().top,
  };
}

/**
 * Black paper to white, or back: the whole page changes in one soft fade.
 * False if another click cut it short.
 */
export async function dissolve(change: () => void) {
  settle();
  if (calm.matches || !document.startViewTransition) {
    change();
    return true;
  }
  const mine = ++turn;
  root.toggleAttribute("data-painting", true);
  const fade = document.startViewTransition(change);
  fade.ready.catch(() => {}); // cut short by another click
  await fade.finished;
  if (mine !== turn) return false;
  settle();
  return true;
}

const frame = () => new Promise(requestAnimationFrame);

/**
 * Changes the look: `paper` sets black or white, `pictures` sets ink or colour.
 * They go one after the other: the paper quickly, then the colour in its own time.
 */
export async function paint(
  paper: () => void,
  pictures: () => void,
  { arriving, flips }: { arriving: boolean; flips: boolean }
) {
  if (calm.matches) {
    settle();
    paper();
    pictures();
    return;
  }
  if (flips && !(await dissolve(paper))) return;
  const mine = ++turn;
  root.toggleAttribute("data-painting", true);

  const seen = [
    ...document.querySelectorAll<HTMLImageElement>(PICTURES),
  ].filter(img => {
    const box = img.getBoundingClientRect();
    return (
      img.clientWidth &&
      box.bottom > 0 &&
      box.top < innerHeight &&
      getComputedStyle(img).opacity !== "0"
    );
  });
  const next = seen.map(cover);
  await Promise.allSettled(next.map(({ copy }) => copy.decode()));
  if (mine !== turn) return;

  // Clicked halfway? Start from the mix of ink and colour on screen now.
  const from = next.map(({ parent }) => {
    const old = covers.find(c => c.parentElement === parent);
    return old ? 1 - Number(getComputedStyle(old).opacity) : 1;
  });
  const half = covers.length > 0;
  for (const { box, parent } of next)
    [...parent.children]
      .filter(c => c.matches("img"))
      .at(-1)!
      .after(box);
  if (!half) {
    // The copies look the same as what they cover: let them be drawn first.
    await frame();
    await frame();
    if (mine !== turn) {
      for (const { box } of next) box.remove();
      return;
    }
  }
  for (const old of covers) old.remove();
  covers = next.map(({ box }) => box);
  pictures();

  const [duration, spread] = arriving ? [1200, 200] : [850, 120];
  const fades = next.map(({ box, top }, n) => {
    const down = Math.min(1, Math.max(0, top / innerHeight));
    return box.animate(
      { opacity: [from[n], 0] },
      {
        duration,
        delay: spread * (arriving ? down : 1 - down),
        easing: EASE,
        fill: "both",
      }
    ).finished;
  });
  await Promise.allSettled([
    ...fades,
    new Promise(done => setTimeout(done, duration)), // the links' and cat's fade
  ]);
  if (mine === turn) settle();
}

document.addEventListener("astro:before-swap", settle);
