import { dissolve, paint, settle, warm } from "@/custom/paint";

const THEME_KEY = "theme";
const CHOICES = ["system", "light", "dark", "colour"] as const;
type Choice = (typeof CHOICES)[number];

const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

// "system" is whatever the OS uses, and the default. "light" and "dark" stay
// put whatever the OS does. "colour" is "system" with the pictures in colour.
function savedChoice(): Choice {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    return CHOICES.find(c => c === stored) ?? "system";
  } catch {
    return "system";
  }
}

let choice = savedChoice();

function persist(): void {
  try {
    localStorage.setItem(THEME_KEY, choice);
  } catch {
    // Storage is blocked: the choice lasts until the page is reloaded.
  }
}

const isDark = (c = choice) =>
  c === "dark" || (c !== "light" && systemDark.matches);
const flips = () =>
  document.documentElement.classList.contains("dark") !== isDark();
/** Has the pictures of a choice ready, so none is blank when it comes. */
const ready = (c: Choice) => warm(isDark(c), c === "colour");

/** Black or white page. */
function reflectPaper(): void {
  const dark = isDark();
  const root = document.documentElement;
  root.setAttribute("data-theme", dark ? "dark" : "light");
  root.classList.toggle("dark", dark);

  // Fill <meta name="theme-color"> with the computed background colour so
  // Android's browser chrome matches the page background.
  const bg = window.getComputedStyle(document.body).backgroundColor;
  document
    .querySelector("meta[name='theme-color']")
    ?.setAttribute("content", bg);
}

/** Ink or colour, and the button's icon. */
function reflectChoice(): void {
  document.documentElement.setAttribute("data-theme-choice", choice);
  const button = document.querySelector("#theme-btn");
  button?.setAttribute("aria-label", `Theme: ${choice}`);
  button?.setAttribute("title", `Theme: ${choice}`);
}

/** False if another click, page or change of the OS came while it loaded. */
let latest = 0;
async function loaded(c: Choice): Promise<boolean> {
  const mine = ++latest;
  await ready(c);
  return mine === latest;
}

function reflectBoth(): void {
  reflectPaper();
  reflectChoice();
}

function reflect(): void {
  settle();
  reflectBoth();
}

function setup(): void {
  latest++;
  reflect();
  const button = document.querySelector("#theme-btn");
  button?.addEventListener("click", async () => {
    const before = choice;
    choice = next();
    persist();
    const now = choice;
    if (!(await loaded(now))) return;
    if (now === "colour" || before === "colour") {
      const arriving = now === "colour";
      paint(reflectPaper, reflectChoice, { arriving, flips: flips() });
    } else if (flips()) dissolve(reflectBoth);
    else reflect();
    ready(next());
  });
  button?.addEventListener("pointerenter", () => ready(next()));
}

function next(): Choice {
  return CHOICES[(CHOICES.indexOf(choice) + 1) % CHOICES.length];
}

setup();

// Re-run after View Transitions navigation.
document.addEventListener("astro:after-swap", setup);

// Carry the theme-color value across View Transitions to prevent the
// Android navigation bar from flashing during page transitions.
document.addEventListener("astro:before-swap", event => {
  const color = document
    .querySelector("meta[name='theme-color']")
    ?.getAttribute("content");
  if (color) {
    (event as { newDocument: Document }).newDocument
      .querySelector("meta[name='theme-color']")
      ?.setAttribute("content", color);
  }
});

// Follow the OS when it switches; reflect() ignores it on "light" and "dark".
systemDark.addEventListener("change", async () => {
  if (!flips() || !(await loaded(choice))) return;
  if (flips()) dissolve(reflectBoth);
  else reflect();
});
