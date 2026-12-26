import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { getPostSlug } from "@/utils/getPostPaths";
import { postFilter } from "@/utils/postFilter";
import { coverOf, inkFile } from "@/custom/ink";
import { previewCard } from "@/custom/previewCard";
import config from "@/config";

export async function getStaticPaths() {
  if (!config.features.dynamicOgImage) {
    return [];
  }

  const posts = await getCollection("posts").then(p =>
    p.filter(post => postFilter(post) && !post.data.ogImage)
  );

  return posts.map(post => ({
    params: { slug: getPostSlug(post.id, post.filePath) },
    props: post,
  }));
}

export const GET: APIRoute = async ({ props, url }) => {
  if (!config.features.dynamicOgImage) {
    return new Response(null, { status: 404, statusText: "Not found" });
  }

  const cover = coverOf(props.body);
  return previewCard(
    {
      title: props.data.title,
      footer: new URL(config.site.url).hostname,
      art: cover ? inkFile(cover) : "public/ink-art/cat-looking.png",
    },
    url
  );
};
