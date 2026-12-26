import {
  defineConfig,
  envField,
  fontProviders,
  svgoOptimizer,
} from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import { unified } from "@astrojs/markdown-remark";
import rehypeCallouts from "rehype-callouts";
import {
  transformerNotationDiff,
  transformerNotationHighlight,
  transformerNotationWordHighlight,
} from "@shikijs/transformers";
import { transformerFileName } from "./src/utils/transformers/fileName";
import { rehypeTableWrapper } from "./src/utils/rehypeTableWrapper";
import { inkPictures, rehypeInk } from "./src/custom/ink";
import config from "./astro-paper.config";

export default defineConfig({
  site: config.site.url,
  integrations: [
    inkPictures(),
    mdx(),
    sitemap({
      filter: page =>
        config.features?.showArchives !== false || !/\/archives\/?$/.test(page),
    }),
  ],
  i18n: {
    locales: ["en"],
    defaultLocale: "en",
    routing: {
      prefixDefaultLocale: false,
    },
  },
  markdown: {
    processor: unified({
      rehypePlugins: [rehypeInk, rehypeCallouts, rehypeTableWrapper],
    }),
    shikiConfig: {
      themes: { light: "vitesse-light", dark: "vitesse-dark" },
      defaultColor: false,
      wrap: false,
      transformers: [
        transformerFileName({ style: "v2", hideDot: false }),
        transformerNotationHighlight(),
        transformerNotationWordHighlight(),
        transformerNotationDiff({ matchAlgorithm: "v3" }),
      ],
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
  fonts: [
    {
      name: "Google Sans Code",
      cssVariable: "--font-google-sans-code",
      provider: fontProviders.google(),
      fallbacks: ["monospace"],
      weights: [300, 400, 500, 600, 700],
      styles: ["normal", "italic"],
      formats: ["woff2"],
    },
    // Paragraphs. To try another reading font, change the name (e.g. "Literata").
    {
      name: "Klee One",
      cssVariable: "--font-read",
      provider: fontProviders.google(),
      fallbacks: ["sans-serif"],
      weights: [400, 600],
      styles: ["normal"],
      formats: ["woff2"],
    },
    // Lettering: titles, headings and menus.
    {
      name: "Shantell Sans",
      cssVariable: "--font-hand",
      provider: fontProviders.google(),
      fallbacks: ["sans-serif"],
      weights: [500, 800],
      styles: ["normal"],
      formats: ["woff2"],
    },
    // Only for drawing the social preview images, which can't read woff2.
    // Kept apart so browsers never download these larger files.
    {
      name: "Google Sans Code",
      cssVariable: "--font-og-image",
      provider: fontProviders.google(),
      weights: [400, 700],
      styles: ["normal"],
      formats: ["woff", "ttf"],
    },
  ],
  env: {
    schema: {
      PUBLIC_GOOGLE_SITE_VERIFICATION: envField.string({
        access: "public",
        context: "client",
        optional: true,
      }),
    },
  },
  experimental: {
    svgOptimizer: svgoOptimizer(),
  },
});
