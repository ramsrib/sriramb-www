import type { APIRoute } from "astro";
import { previewCard } from "@/custom/previewCard";
import config from "@/config";

export const GET: APIRoute = ({ url }) =>
  previewCard(
    {
      title: config.site.title,
      text: config.site.description,
      footer: new URL(config.site.url).hostname,
      art: "public/ink-art/desk-day.png",
      fill: true,
    },
    url
  );
