// The picture people see when a page is shared: a manga panel with the title on
// one side and the post's drawing on the other. Always ink on white, like the
// site by day (satori can't read CSS variables, so the colours are repeated).
import { existsSync } from "node:fs";
import { fontData, experimental_getFontFileURL } from "astro:assets";
import satori from "satori";
import sharp from "sharp";
import { getFontPathByWeight } from "@/utils/getFontPathByWeight";

const INK = "#111111";
const PAPER = "#ffffff";
const [WIDTH, HEIGHT] = [1200, 630];
const EDGE = 26; // white around the panel
const RULE = 6;
const ART = 640; // how much of the width the drawing gets
const SLANT = 56;

const box = (style: object, children?: unknown) => ({
  key: null,
  type: "div",
  props: { style: { display: "flex", ...style }, children },
});

/** `art` is a drawing in public/, shown whole unless it should `fill` its side. */
export async function previewCard(
  card: {
    title: string;
    text?: string;
    footer: string;
    art: string;
    fill?: boolean;
  },
  url: URL
) {
  const load = async (weight: number) => {
    const path = getFontPathByWeight(fontData["--font-og-image"], weight);
    if (!path) throw new Error(`No font for the preview pictures (${weight}).`);
    const file = await fetch(experimental_getFontFileURL(path, url));
    return file.arrayBuffer();
  };
  const [regular, bold] = await Promise.all([load(500), load(800)]);

  const { title } = card;
  // Long titles get smaller letters, and so do long words, which can't wrap.
  const longest = Math.max(...title.split(/\s/).map(word => word.length));
  const size = Math.min(title.length > 50 ? 50 : 62, 690 / longest);
  const letters = await satori(
    box(
      {
        width: WIDTH - ART - EDGE,
        height: HEIGHT,
        boxSizing: "border-box",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: `${EDGE + 44}px 0 ${EDGE + 36}px ${EDGE + 44}px`,
        color: INK,
        fontFamily: "hand",
        fontWeight: 500,
      },
      [
        box({ flexDirection: "column" }, [
          box(
            {
              fontSize: size,
              fontWeight: 800,
              lineHeight: 1.12,
              letterSpacing: "-0.02em",
            },
            title
          ),
          card.text
            ? box({ marginTop: 26, fontSize: 29, lineHeight: 1.4 }, card.text)
            : null,
        ]),
        box({ fontSize: 27 }, card.footer),
      ]
    ),
    {
      width: WIDTH - ART - EDGE,
      height: HEIGHT,
      fonts: [
        { name: "hand", data: regular, weight: 500, style: "normal" },
        { name: "hand", data: bold, weight: 800, style: "normal" },
      ],
    }
  );

  if (!existsSync(card.art)) throw new Error(`No drawing at ${card.art}`);
  const inside = HEIGHT - EDGE * 2;
  const flat = await sharp(card.art).flatten({ background: PAPER }).toBuffer();
  const { fill } = card;
  const room = fill ? 0 : 28;
  const cut = fill ? 0 : SLANT / 2;
  const art = await sharp(
    fill ? flat : await sharp(flat).trim({ threshold: 40 }).toBuffer()
  )
    .resize(ART - room * 2 - cut, inside - room * 2, {
      fit: fill ? "cover" : "contain",
      background: PAPER,
    })
    .toBuffer();

  // The title's side covers the drawing's edge with a slanted cut.
  const left = WIDTH - EDGE - ART;
  const frame = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
    <path d="M${EDGE} ${EDGE}H${left + SLANT}L${left} ${HEIGHT - EDGE}H${EDGE}Z" fill="${PAPER}"/>
    <path d="M${left + SLANT} ${EDGE}L${left} ${HEIGHT - EDGE}" stroke="${INK}" stroke-width="${RULE}"/>
    <rect x="${EDGE}" y="${EDGE}" width="${WIDTH - EDGE * 2}" height="${inside}" fill="none" stroke="${INK}" stroke-width="${RULE}"/>
  </svg>`;
  const png = await sharp({
    create: { width: WIDTH, height: HEIGHT, channels: 3, background: PAPER },
  })
    .composite([
      {
        input: art,
        left: left + room + cut,
        top: EDGE + room,
      },
      { input: Buffer.from(frame), left: 0, top: 0 },
      { input: Buffer.from(letters), left: 0, top: 0 },
    ])
    .png({ palette: true })
    .toBuffer();
  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png" },
  });
}
