import { paint, settle, warm } from "@/custom/paint";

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

const isDark = () =>
  choice === "dark" || (choice !== "light" && systemDark.matches);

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

function reflect(): void {
  settle();
  reflectPaper();
  reflectChoice();
}

function setup(): void {
  reflect();
  const button = document.querySelector("#theme-btn");
  button?.addEventListener("click", async () => {
    const before = choice;
    choice = next();
    persist();
    if (choice !== "colour" && before !== "colour") {
      reflect();
      return;
    }
    const now = choice;
    const arriving = now === "colour";
    await warm(systemDark.matches, arriving);
    if (now !== choice) return; // clicked again while it was loading
    const flips =
      document.documentElement.classList.contains("dark") !== isDark();
    paint(reflectPaper, reflectChoice, { arriving, flips });
  });
  // Colour is one click away: have its pictures ready.
  button?.addEventListener("pointerenter", () => {
    if (next() === "colour") warm(systemDark.matches, true);
  });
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
systemDark.addEventListener("change", reflect);
